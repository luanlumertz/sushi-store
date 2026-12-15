import z from "zod";
import {
    addressSchema,
    deliveryAddressWithNumberSchema,
    deliveryAddressWithoutNumberSchema,
} from "@/schemas/address";

export const MAX_CUSTOMER_ADDRESSES = 5;

const savedAddressFields = {
    label: z.string().trim().max(32).optional(),
    street: addressSchema.shape.street.max(150),
    complement: z.string().trim().max(100).optional(),
    district: addressSchema.shape.district.max(100),
    city: addressSchema.shape.city.max(100),
};

const savedAddressInputSchema = z.union([
    deliveryAddressWithNumberSchema.extend({
        ...savedAddressFields,
        number: addressSchema.shape.number.max(20),
    }),
    deliveryAddressWithoutNumberSchema.extend(savedAddressFields),
]);

export const customerAddressMutationSchema = z.discriminatedUnion("action", [
    z.object({ action: z.literal("create"), address: savedAddressInputSchema }),
    z.object({ action: z.literal("edit"), id: z.uuid(), address: savedAddressInputSchema }),
    z.object({ action: z.literal("setPrimary"), id: z.uuid() }),
    z.object({ action: z.literal("remove"), id: z.uuid() }),
]);

export type CustomerAddressMutation = z.infer<typeof customerAddressMutationSchema>;
export type CustomerAddress = z.infer<typeof savedAddressInputSchema> & {
    id: string;
    isPrimary: boolean;
};
