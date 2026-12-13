import "server-only";

import type { Prisma } from "@/generated/prisma/client";

const storeLocationSelect = {
    street: true,
    number: true,
    complement: true,
    district: true,
    city: true,
    state: true,
    postalCode: true,
    formattedAddress: true,
    latitude: true,
    longitude: true,
} satisfies Prisma.StoreLocationSelect;

export const storeSettingsSelect = {
    name: true,
    isOpen: true,
    deliveryBaseFeeInCents: true,
    deliveryIncludedDistanceInMeters: true,
    deliveryExtraFeePerKmInCents: true,
    deliveryMaxDistanceInMeters: true,
    deliveryMinimumSubtotalInCents: true,
    location: { select: storeLocationSelect },
} satisfies Prisma.StoreSettingsSelect;
