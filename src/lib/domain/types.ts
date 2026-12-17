export type OrderType = "DINE_IN" | "DELIVERY";

export type OrderStatus = "NEW" | "PREPARING" | "FINISHED";

export type PaymentMethod = "PIX" | "CASH" | "CARD_ON_DELIVERY";

export type SelectionType = "SINGLE" | "MULTIPLE";

export interface OptionItemDTO {
  id: string;
  slug: string;
  name: string;
  priceCents: number;
  sortOrder: number;
}

export interface OptionGroupDTO {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  selectionType: SelectionType;
  minSelections: number;
  maxSelections: number;
  sortOrder: number;
  items: OptionItemDTO[];
}

export interface ProductDTO {
  id: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  name: string;
  description: string | null;
  priceCents: number;
  imageUrl: string | null;
  sortOrder: number;
  optionGroups: OptionGroupDTO[];
}

export interface CategoryDTO {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  sortOrder: number;
}

export interface MenuCatalogDTO {
  categories: CategoryDTO[];
  products: ProductDTO[];
}

export interface OrderItemOptionSnapshot {
  id: string;
  optionItemId: string | null;
  optionGroupNameSnapshot: string;
  optionItemNameSnapshot: string;
  optionPriceCentsSnapshot: number;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string | null;
  productNameSnapshot: string;
  unitPriceCentsSnapshot: number;
  quantity: number;
  lineTotalCents: number;
  options: OrderItemOptionSnapshot[];
}

export interface OrderDTO {
  id: string;
  orderNumber: number;
  idempotencyKey: string;
  source: string;
  orderType: OrderType;
  status: OrderStatus;
  customerName: string;
  tableNumber: string | null;
  customerPhone: string | null;
  deliveryAddress: string | null;
  paymentMethod: PaymentMethod | null;
  subtotalCents: number;
  totalCents: number;
  createdAt: string;
  updatedAt: string;
  preparingAt: string | null;
  finishedAt: string | null;
  items: OrderItemSnapshot[];
}

export interface PublicOrderConfirmationDTO {
  id: string;
  orderNumber: number;
  orderType: OrderType;
  status: OrderStatus;
  source: string;
  customerName: string;
  tableNumber: string | null;
  paymentMethod: PaymentMethod | null;
  subtotalCents: number;
  totalCents: number;
  createdAt: string;
  items: OrderItemSnapshot[];
}

export interface StaffSession {
  email: string;
  fullName: string;
  role: "STAFF" | "ADMIN";
  userId?: string;
}

export type OrderRealtimeEvent =
  | { type: "order_created"; order: OrderDTO }
  | { type: "order_updated"; order: OrderDTO };
