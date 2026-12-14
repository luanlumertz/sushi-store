import "server-only";

import { auth } from "@/auth";
import type { Prisma } from "@/generated/prisma/client";
import { getCurrentDemoSession } from "@/lib/auth/demo-session-cookie";
import { runSerializableTransaction } from "@/lib/prisma-transaction";
import { deliveryAddressSchema, type DeliveryAddress } from "@/schemas/address";
import { checkDeliveryPin, DeliveryPinError } from "@/services/delivery/geocoding";
import {
    customerAddressMutationSchema,
    MAX_CUSTOMER_ADDRESSES,
    type CustomerAddress,
} from "@/schemas/customer-address";

const addressSelect = {
    id: true,
    label: true,
    street: true,
    number: true,
    complement: true,
    district: true,
    city: true,
    state: true,
    postalCode: true,
    reference: true,
    latitude: true,
    longitude: true,
    isPrimary: true,
} satisfies Prisma.CustomerAddressSelect;

type AddressRow = Prisma.CustomerAddressGetPayload<{ select: typeof addressSelect }>;
type AddressOwner = { contextId: string; userId: string };
type AddressChangeResult =
    { ok: true; addresses: CustomerAddress[] } | { ok: false; message: string };

const accountChangedMessage =
    "A conta ou a demonstração mudou. Atualize a página antes de continuar.";
export const savedAddressMissingMessage =
    "Esse endereço salvo não está mais disponível. Escolha outro.";

async function getActiveOwnerWhere({ contextId, userId }: AddressOwner) {
    const [account, demo] = await Promise.all([auth(), getCurrentDemoSession()]);
    if (
        !demo ||
        demo.contextId !== contextId ||
        account?.user.id !== userId ||
        account.user.contextId !== contextId ||
        account.user.role !== "CUSTOMER"
    ) {
        return null;
    }

    return {
        id: userId,
        contextId,
        role: "CUSTOMER",
        context: {
            type: "DEMO",
            demoSession: { is: { id: demo.id, expiresAt: { gt: new Date() } } },
        },
    } satisfies Prisma.UserWhereUniqueInput;
}

function toAddress(row: AddressRow): CustomerAddress {
    return {
        ...deliveryAddressSchema.parse({
            ...row,
            complement: row.complement ?? undefined,
            postalCode: row.postalCode ?? undefined,
            ...(row.number === null
                ? {
                      withoutNumber: true,
                      reference: row.reference,
                      pin: { latitude: row.latitude, longitude: row.longitude },
                  }
                : {}),
        }),
        id: row.id,
        label: row.label ?? undefined,
        isPrimary: row.isPrimary,
    };
}

async function listAddresses(
    db: Prisma.TransactionClient,
    where: Prisma.CustomerAddressWhereInput,
) {
    const rows = await db.customerAddress.findMany({
        where,
        select: addressSelect,
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }, { id: "asc" }],
    });
    return rows.map(toAddress);
}

export async function getDemoCustomerAddresses(owner: AddressOwner): Promise<CustomerAddress[]> {
    const user = await getActiveOwnerWhere(owner);
    if (!user) return [];
    const { prisma } = await import("@/lib/prisma");
    return listAddresses(prisma, { ...owner, user });
}

export async function getDemoCustomerAddress(owner: AddressOwner, id: string) {
    const user = await getActiveOwnerWhere(owner);
    if (!user) return null;
    const { prisma } = await import("@/lib/prisma");
    const row = await prisma.customerAddress.findFirst({
        where: { ...owner, id, user },
        select: addressSelect,
    });
    return row ? toAddress(row) : null;
}

function addressKey(address: DeliveryAddress) {
    return JSON.stringify(
        [
            address.street,
            address.withoutNumber
                ? `pin:${address.pin.latitude.toFixed(5)},${address.pin.longitude.toFixed(5)}`
                : address.number,
            address.complement,
            address.district,
            address.city,
            address.state,
        ].map((part) => (part ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR")),
    );
}

export async function changeDemoCustomerAddresses(
    owner: AddressOwner,
    input: unknown,
    reuseExisting = false,
): Promise<AddressChangeResult> {
    const parsed = customerAddressMutationSchema.safeParse(input);
    if (!parsed.success)
        return { ok: false, message: "Confira os dados do endereço e tente novamente." };

    const user = await getActiveOwnerWhere(owner);
    if (!user) return { ok: false, message: accountChangedMessage };
    const mutation = parsed.data;

    if ("address" in mutation && mutation.address.withoutNumber) {
        try {
            await checkDeliveryPin(mutation.address.pin, mutation.address);
        } catch (error) {
            return {
                ok: false,
                message:
                    error instanceof DeliveryPinError
                        ? error.message
                        : "Não foi possível conferir o ponto no mapa. Tente novamente.",
            };
        }
    }

    return runSerializableTransaction(async (tx) => {
        const account = await tx.user.findUnique({ where: user, select: { id: true } });
        if (!account) return { ok: false, message: accountChangedMessage };
        const addresses = await listAddresses(tx, owner);
        const current = "id" in mutation ? addresses.find(({ id }) => id === mutation.id) : null;
        if ("id" in mutation && !current) return { ok: false, message: savedAddressMissingMessage };

        if (mutation.action === "create" || mutation.action === "edit") {
            const key = addressKey(mutation.address);
            const exists = addresses.some(
                (address) => address.id !== current?.id && addressKey(address) === key,
            );
            if (exists) {
                return reuseExisting
                    ? { ok: true, addresses }
                    : { ok: false, message: "Esse endereço já está salvo na sua conta." };
            }

            const address = mutation.address;
            const data = {
                street: address.street,
                district: address.district,
                city: address.city,
                state: address.state,
                number: address.withoutNumber ? null : address.number,
                reference: address.withoutNumber ? address.reference : null,
                latitude: address.withoutNumber ? address.pin.latitude : null,
                longitude: address.withoutNumber ? address.pin.longitude : null,
                label: address.label || null,
                complement: address.complement || null,
                postalCode: address.postalCode ?? null,
            };

            if (mutation.action === "edit") {
                await tx.customerAddress.update({ where: { ...owner, id: mutation.id }, data });
            } else {
                if (addresses.length >= MAX_CUSTOMER_ADDRESSES) {
                    return {
                        ok: false,
                        message: "Você já tem 5 endereços salvos. Remova um para adicionar outro.",
                    };
                }
                await tx.customerAddress.create({
                    data: { ...owner, ...data, isPrimary: addresses.length === 0 },
                });
            }
        } else if (mutation.action === "setPrimary") {
            if (current?.isPrimary) return { ok: true, addresses };
            await tx.customerAddress.updateMany({
                where: { ...owner, isPrimary: true },
                data: { isPrimary: false },
            });
            await tx.customerAddress.update({
                where: { ...owner, id: mutation.id },
                data: { isPrimary: true },
            });
        } else {
            await tx.customerAddress.delete({ where: { ...owner, id: mutation.id } });
            const next = current?.isPrimary && addresses.find(({ id }) => id !== mutation.id);
            if (next) {
                await tx.customerAddress.update({
                    where: { ...owner, id: next.id },
                    data: { isPrimary: true },
                });
            }
        }

        return { ok: true, addresses: await listAddresses(tx, owner) };
    });
}
