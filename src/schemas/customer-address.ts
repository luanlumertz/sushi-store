import z from "zod";
import { deliveryAddressSchema } from "@/schemas/address";

export const MAX_CUSTOMER_ADDRESSES = 5;

const savedAddressInputSchema = deliveryAddressSchema.extend({
    label: z.string().trim().max(32).optional(),
    street: deliveryAddressSchema.shape.street.max(150),
    number: deliveryAddressSchema.shape.number.max(20),
    complement: z.string().trim().max(100).optional(),
    district: deliveryAddressSchema.shape.district.max(100),
    city: deliveryAddressSchema.shape.city.max(100),
});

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
