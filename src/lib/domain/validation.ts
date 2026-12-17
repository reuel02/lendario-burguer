import { z } from "zod";
import { normalizeBrPhone } from "@/lib/format";

export const orderItemInputSchema = z
  .object({
    productId: z.string().trim().min(1, "Produto inválido.").max(120),
    quantity: z
      .number()
      .int("Quantidade deve ser inteira.")
      .min(1, "Quantidade mínima é 1.")
      .max(50, "Quantidade máxima por item é 50."),
    selectedOptionIds: z
      .array(z.string().trim().min(1).max(120))
      .max(50, "Limite de complementos excedido."),
  })
  .strict();

const dineInOrderSchema = z
  .object({
    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Chave de idempotência inválida.")
      .max(128, "Chave de idempotência muito longa."),
    orderType: z.literal("DINE_IN"),
    customerName: z
      .string()
      .trim()
      .min(2, "Informe seu nome (mínimo 2 caracteres).")
      .max(100, "Nome muito longo."),
    tableNumber: z
      .string()
      .trim()
      .min(1, "Informe o número da mesa.")
      .max(20, "Número da mesa muito longo."),
    items: z
      .array(orderItemInputSchema)
      .min(1, "Adicione pelo menos 1 item ao pedido.")
      .max(50, "Limite máximo de 50 linhas por pedido."),
  })
  .strict();

const deliveryOrderSchema = z
  .object({
    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Chave de idempotência inválida.")
      .max(128, "Chave de idempotência muito longa."),
    orderType: z.literal("DELIVERY"),
    customerName: z
      .string()
      .trim()
      .min(2, "Informe seu nome (mínimo 2 caracteres).")
      .max(100, "Nome muito longo."),
    customerPhone: z
      .string()
      .trim()
      .refine(
        (value) => {
          const digits = normalizeBrPhone(value);
          return digits.length === 10 || digits.length === 11;
        },
        { message: "Informe um telefone válido com DDD (10 ou 11 dígitos)." },
      ),
    deliveryAddress: z
      .string()
      .trim()
      .min(5, "Informe o endereço completo para entrega.")
      .max(300, "Endereço muito longo."),
    paymentMethod: z.enum(["PIX", "CASH", "CARD_ON_DELIVERY"], {
      message: "Selecione uma forma de pagamento válida.",
    }),
    items: z
      .array(orderItemInputSchema)
      .min(1, "Adicione pelo menos 1 item ao pedido.")
      .max(50, "Limite máximo de 50 linhas por pedido."),
  })
  .strict();

export const createOrderSchema = z.discriminatedUnion("orderType", [
  dineInOrderSchema,
  deliveryOrderSchema,
]);

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type OrderItemInput = z.infer<typeof orderItemInputSchema>;

export const updateOrderStatusSchema = z
  .object({
    status: z.enum(["NEW", "PREPARING", "FINISHED"], {
      message: "Status do pedido inválido.",
    }),
  })
  .strict();

export const staffLoginSchema = z
  .object({
    email: z.string().trim().email("Informe um e-mail válido."),
    password: z.string().min(1, "Informe a senha.").max(200),
  })
  .strict();
