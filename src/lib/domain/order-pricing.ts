import type {
  MenuCatalogDTO,
  OptionGroupDTO,
  OptionItemDTO,
  OrderDTO,
  OrderType,
  PaymentMethod,
  ProductDTO,
  PublicOrderConfirmationDTO,
} from "@/lib/domain/types";
import type { CreateOrderInput } from "@/lib/domain/validation";
import { normalizeBrPhone } from "@/lib/format";

export class OrderValidationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number = 400) {
    super(message);
    this.name = "OrderValidationError";
    this.statusCode = statusCode;
  }
}

export interface ValidatedOrderOptionInsert {
  optionItemId: string;
  optionGroupNameSnapshot: string;
  optionItemNameSnapshot: string;
  optionPriceCentsSnapshot: number;
}

export interface ValidatedOrderItemInsert {
  productId: string;
  productNameSnapshot: string;
  unitPriceCentsSnapshot: number;
  quantity: number;
  lineTotalCents: number;
  options: ValidatedOrderOptionInsert[];
}

export interface ValidatedOrderInsert {
  idempotencyKey: string;
  source: string;
  orderType: OrderType;
  customerName: string;
  tableNumber: string | null;
  customerPhone: string | null;
  deliveryAddress: string | null;
  paymentMethod: PaymentMethod | null;
  subtotalCents: number;
  totalCents: number;
  items: ValidatedOrderItemInsert[];
}

export function buildValidatedOrderPayload(
  input: CreateOrderInput,
  catalog: MenuCatalogDTO,
): ValidatedOrderInsert {
  const productsById = new Map<string, ProductDTO>(
    catalog.products.map((p) => [p.id, p]),
  );

  const validatedItems: ValidatedOrderItemInsert[] = [];
  let subtotalCents = 0;

  for (const itemInput of input.items) {
    const product = productsById.get(itemInput.productId);
    if (!product) {
      throw new OrderValidationError(
        `Produto não encontrado ou indisponível no cardápio (${itemInput.productId}).`,
      );
    }

    const uniqueSelectedIds = new Set(itemInput.selectedOptionIds);
    if (uniqueSelectedIds.size !== itemInput.selectedOptionIds.length) {
      throw new OrderValidationError(
        `Complementos duplicados enviados para ${product.name}.`,
      );
    }

    const optionLookup = new Map<
      string,
      { group: OptionGroupDTO; option: OptionItemDTO }
    >();
    const countsByGroupId = new Map<string, number>();

    for (const group of product.optionGroups) {
      countsByGroupId.set(group.id, 0);
      for (const opt of group.items) {
        optionLookup.set(opt.id, { group, option: opt });
      }
    }

    const selectedOptions: ValidatedOrderOptionInsert[] = [];
    let optionsTotalCents = 0;

    for (const optionId of itemInput.selectedOptionIds) {
      const found = optionLookup.get(optionId);
      if (!found) {
        throw new OrderValidationError(
          `Complemento não permitido para o produto ${product.name}.`,
        );
      }
      countsByGroupId.set(
        found.group.id,
        (countsByGroupId.get(found.group.id) ?? 0) + 1,
      );
      optionsTotalCents += found.option.priceCents;
      selectedOptions.push({
        optionItemId: found.option.id,
        optionGroupNameSnapshot: found.group.name,
        optionItemNameSnapshot: found.option.name,
        optionPriceCentsSnapshot: found.option.priceCents,
      });
    }

    for (const group of product.optionGroups) {
      const selectedCount = countsByGroupId.get(group.id) ?? 0;
      if (selectedCount < group.minSelections) {
        throw new OrderValidationError(
          `Em "${product.name}", selecione pelo menos ${group.minSelections} opção(ões) em "${group.name}".`,
        );
      }
      if (selectedCount > group.maxSelections) {
        throw new OrderValidationError(
          `Em "${product.name}", selecione no máximo ${group.maxSelections} opção(ões) em "${group.name}".`,
        );
      }
    }

    const unitWithOptionsCents = product.priceCents + optionsTotalCents;
    const lineTotalCents = unitWithOptionsCents * itemInput.quantity;
    subtotalCents += lineTotalCents;

    validatedItems.push({
      productId: product.id,
      productNameSnapshot: product.name,
      unitPriceCentsSnapshot: product.priceCents,
      quantity: itemInput.quantity,
      lineTotalCents,
      options: selectedOptions,
    });
  }

  if (input.orderType === "DINE_IN") {
    return {
      idempotencyKey: input.idempotencyKey,
      source: "Cardápio próprio",
      orderType: "DINE_IN",
      customerName: input.customerName.trim(),
      tableNumber: input.tableNumber.trim(),
      customerPhone: null,
      deliveryAddress: null,
      paymentMethod: null,
      subtotalCents,
      totalCents: subtotalCents,
      items: validatedItems,
    };
  }

  return {
    idempotencyKey: input.idempotencyKey,
    source: "Cardápio próprio",
    orderType: "DELIVERY",
    customerName: input.customerName.trim(),
    tableNumber: null,
    customerPhone: normalizeBrPhone(input.customerPhone),
    deliveryAddress: input.deliveryAddress.trim(),
    paymentMethod: input.paymentMethod,
    subtotalCents,
    totalCents: subtotalCents,
    items: validatedItems,
  };
}

export function toPublicOrderConfirmation(
  order: OrderDTO,
): PublicOrderConfirmationDTO {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    orderType: order.orderType,
    status: order.status,
    source: order.source,
    customerName: order.customerName,
    tableNumber: order.tableNumber,
    paymentMethod: order.paymentMethod,
    subtotalCents: order.subtotalCents,
    totalCents: order.totalCents,
    createdAt: order.createdAt,
    items: order.items,
  };
}
