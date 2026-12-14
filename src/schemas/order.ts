import { z } from "zod";
import { addressSchema, deliveryAddressSchema } from "@/schemas/address";
import { checkoutReviewInputSchema } from "@/schemas/checkout";
import { coordinatesSchema } from "@/schemas/location";
import { priceRangeSchema } from "@/schemas/price-range";
import {
    CancellationReason,
    FulfillmentType,
    OrderStatus,
    PaymentStatus,
} from "@/generated/prisma/enums";

export const createOrderInputSchema = checkoutReviewInputSchema.extend({
    contextId: z.uuid({ error: "Contexto inválido." }),

    checkoutRequestId: z.uuid({ error: "Identificador da tentativa de checkout inválido." }),
});

export const MAX_ORDERS_TO_LINK = 50;

export const linkDemoOrdersInputSchema = z.object({
    contextId: z.uuid(),
    userId: z.uuid(),
    orders: z
        .array(z.object({ id: z.uuid(), expectedVersion: z.int32().nonnegative() }))
        .min(1, { error: "Selecione pelo menos um pedido." })
        .max(MAX_ORDERS_TO_LINK)
        .refine((orders) => new Set(orders.map((order) => order.id)).size === orders.length, {
            error: "A seleção contém pedidos repetidos.",
        }),
});

export type LinkDemoOrdersInput = z.infer<typeof linkDemoOrdersInputSchema>;

export const orderStoreLocationSnapshotSchema = addressSchema.extend({
    complement: z.string().nullish(),
    formattedAddress: z.string().trim().min(1),
    ...coordinatesSchema.shape,
});

export const orderDeliveryAddressSnapshotSchema = z.object({
    address: deliveryAddressSchema,
    formattedAddress: z.string().trim().min(1),
    coordinates: coordinatesSchema,
});

export const orderTrackingStateSchema = z.object({
    id: z.uuid(),
    status: z.enum(OrderStatus),
    paymentStatus: z.enum(PaymentStatus),
    version: z.number().int().nonnegative(),
    updatedAt: z.iso.datetime(),
});

export const ordersListStateSchema = z.object({
    contextId: z.uuid(),
    orders: z.array(orderTrackingStateSchema),
});

export const activeOrdersQuerySchema = z.object({
    contextId: z.uuid(),
    userId: z.uuid().optional(),
});

const orderFilterDateSchema = z.iso
    .date({ error: "Informe uma data válida no formato AAAA-MM-DD." })
    .refine((date) => !date.startsWith("0000-"), { error: "Informe um ano entre 0001 e 9999." });

export const MAX_ORDER_SEARCH_LENGTH = 100;

export const orderFiltersSchema = priceRangeSchema
    .safeExtend({
        search: z
            .string()
            .trim()
            .max(MAX_ORDER_SEARCH_LENGTH, { error: "A busca deve ter no máximo 100 caracteres." })
            .optional(),
        status: z.enum(OrderStatus, { error: "Selecione um status de pedido válido." }).optional(),
        fulfillmentType: z
            .enum(FulfillmentType, { error: "Selecione uma forma de recebimento válida." })
            .optional(),
        dateFrom: orderFilterDateSchema.optional(),
        dateTo: orderFilterDateSchema.optional(),
    })
    .refine(
        (filters) => !filters.dateFrom || !filters.dateTo || filters.dateFrom <= filters.dateTo,
        {
            path: ["dateTo"],
            error: "A data final deve ser igual ou posterior à data inicial.",
        },
    );

export type OrderFilterValues = z.infer<typeof orderFiltersSchema>;

export const advanceOrderInputSchema = z.object({
    contextId: z.uuid({ error: "Contexto inválido." }),

    orderId: z.uuid({ error: "Pedido inválido." }),

    expectedVersion: z
        .int32({ error: "Versão do pedido inválida." })
        .nonnegative({ error: "A versão do pedido não pode ser negativa." }),
});

export const advanceStoreOrderInputSchema = advanceOrderInputSchema.omit({ contextId: true });

export const cancelUnpaidDemoOrderInputSchema = advanceOrderInputSchema.pick({
    contextId: true,
    orderId: true,
    expectedVersion: true,
});

export const MAX_CANCELLATION_COMMENT_LENGTH = 500;

const cancellationCommentSchema = z.string().trim().max(MAX_CANCELLATION_COMMENT_LENGTH, {
    error: "O comentário deve ter no máximo 500 caracteres.",
});

export const cancellationRequestDetailsSchema = z
    .object({
        reason: z.enum(CancellationReason, { error: "Selecione um motivo." }),
        customerComment: cancellationCommentSchema.optional(),
    })
    .refine(({ reason, customerComment }) => reason !== "OTHER" || Boolean(customerComment), {
        path: ["customerComment"],
        error: "Descreva o que aconteceu ao selecionar Outro.",
    });

export const requestPaidDemoOrderCancellationInputSchema =
    cancellationRequestDetailsSchema.safeExtend(advanceOrderInputSchema.shape);

export const decideDemoOrderCancellationInputSchema = advanceOrderInputSchema.extend({
    cancellationRequestId: z.uuid({
        error: "Solicitação de cancelamento inválida.",
    }),
    decisionComment: cancellationCommentSchema.optional(),
});

export const rejectDemoOrderCancellationInputSchema = decideDemoOrderCancellationInputSchema.extend(
    {
        decisionComment: cancellationCommentSchema.min(1, { error: "Informe o motivo da recusa." }),
    },
);

export type RejectDemoOrderCancellationInput = z.infer<
    typeof rejectDemoOrderCancellationInputSchema
>;

export type DecideDemoOrderCancellationInput = z.infer<
    typeof decideDemoOrderCancellationInputSchema
>;
export type RequestPaidDemoOrderCancellationInput = z.infer<
    typeof requestPaidDemoOrderCancellationInputSchema
>;
export type CancelUnpaidDemoOrderInput = z.infer<typeof cancelUnpaidDemoOrderInputSchema>;
export type OrdersListState = z.infer<typeof ordersListStateSchema>;
export type AdvanceOrderInput = z.infer<typeof advanceOrderInputSchema>;
export type AdvanceStoreOrderInput = z.infer<typeof advanceStoreOrderInputSchema>;
export type OrderTrackingState = z.infer<typeof orderTrackingStateSchema>;
export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;
