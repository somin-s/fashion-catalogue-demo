import ordersData from "@/data/orders.json";
import type { Order } from "@/lib/utils/types";

const ORDERS = ordersData as Order[];

export async function getOrders(): Promise<Order[]> {
  return ORDERS;
}

export async function getOrder(id: string): Promise<Order | undefined> {
  return ORDERS.find((o) => o.id === id);
}

export async function getOrdersForCustomer(customerId: string): Promise<Order[]> {
  return ORDERS.filter((o) => o.customerId === customerId);
}
