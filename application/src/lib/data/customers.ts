import customersData from "@/data/customers.json";
import type { Customer } from "@/lib/utils/types";

const CUSTOMERS = customersData as Customer[];

export async function getCustomers(): Promise<Customer[]> {
  return CUSTOMERS;
}

export async function getCustomer(id: string): Promise<Customer | undefined> {
  return CUSTOMERS.find((c) => c.id === id);
}
