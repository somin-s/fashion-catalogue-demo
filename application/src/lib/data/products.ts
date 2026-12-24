import productsData from "@/data/products.json";
import categoriesData from "@/data/categories.json";
import type { CategoryDefinition, Product } from "@/lib/utils/types";

// Data accessor stubs — kept JSON-backed for M2; swap to Supabase later
// without touching call sites (see PROJECT_SPEC ER-2).

const PRODUCTS = productsData as Product[];
const CATEGORIES = categoriesData as CategoryDefinition[];

export async function getProducts(): Promise<Product[]> {
  return PRODUCTS;
}

export async function getProduct(slug: string): Promise<Product | undefined> {
  return PRODUCTS.find((p) => p.slug === slug);
}

export async function getProductsByCategory(category: string): Promise<Product[]> {
  return PRODUCTS.filter((p) => p.category === category);
}

export async function getCategories(): Promise<CategoryDefinition[]> {
  return CATEGORIES;
}
