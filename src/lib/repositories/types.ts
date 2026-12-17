import type { MenuCatalogDTO, OrderDTO, OrderStatus } from "@/lib/domain/types";
import type { ValidatedOrderInsert } from "@/lib/domain/order-pricing";

export interface CreateOrderResult {
  order: OrderDTO;
  deduplicated: boolean;
}

export interface DataRepository {
  getActiveCatalog(): Promise<MenuCatalogDTO>;
  createOrder(input: ValidatedOrderInsert): Promise<CreateOrderResult>;
  listOrders(): Promise<OrderDTO[]>;
  getOrderById(id: string): Promise<OrderDTO | null>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<OrderDTO | null>;
}
