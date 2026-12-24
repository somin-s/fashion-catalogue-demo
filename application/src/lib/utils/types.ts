// Core types — mirrored from PROJECT_SPEC ER-4.11.

export type Category =
  | "dresses"
  | "tops"
  | "bottoms"
  | "knitwear"
  | "outerwear"
  | "shoes"
  | "accessories";

export type Occasion =
  | "wedding-guest"
  | "cocktail"
  | "work"
  | "weekend"
  | "beach"
  | "holiday"
  | "evening"
  | "day-to-night";

export type Season =
  | "spring"
  | "summer"
  | "autumn"
  | "winter"
  | "transitional";

export type Silhouette =
  | "a-line"
  | "bias-cut"
  | "oversized"
  | "tailored"
  | "cropped"
  | "fitted"
  | "wide-leg"
  | "prairie";

export type Mood =
  | "romantic"
  | "minimal"
  | "editorial"
  | "classic"
  | "statement";

export interface ProductSize {
  name: string;
  inStock: boolean;
}

export interface ProductColour {
  name: string;
  hex: string;
  inStock: boolean;
}

export interface ProductFabric {
  composition: string;
  careNotes: string[];
  fit: "true-to-size" | "runs-small" | "runs-large" | "varies";
  stretch: boolean;
}

export interface ProductReviewSummary {
  rating: number;
  count: number;
  praised: string[];
  criticised: string[];
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  category: Category;
  subcategory?: string;
  priceEur: number;
  priceDisplay: string;
  inStock: boolean;
  sizes: ProductSize[];
  colours: ProductColour[];
  fabric: ProductFabric;
  modelInfo?: {
    height: string;
    sizeWorn: string;
  };
  occasions: Occasion[];
  seasons: Season[];
  silhouette: Silhouette;
  mood: Mood[];
  softTags: string[];
  pairsWith: string[];
  images: string[];
  description: string;
  features: string[];
  reviewSummary?: ProductReviewSummary;
}

export interface CategoryDefinition {
  slug: Category;
  label: string;
  blurb: string;
}

export type JourneyStage =
  | "browsing"
  | "considering"
  | "outfit-building"
  | "sizing"
  | "deciding"
  | "buying"
  | "post-purchase";

export interface CustomerHistory {
  viewed: string[];
  saved: string[];
  purchased: string[];
  sizeReferenceBrand?: string;
  sizeReferenceSize?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  history?: CustomerHistory;
}

export interface OrderItem {
  sku: string;
  size: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  id: string;
  customerId: string;
  items: OrderItem[];
  total: number;
  status: "placed" | "shipped" | "delivered" | "returned";
  date: string;
  shippedDate?: string;
  deliveredDate?: string;
}

export interface Look {
  id: string;
  slug: string;
  title: string;
  season: Season;
  mood: Mood;
  hero: string;
  pieces: string[];
  caption?: string;
}

export interface CartItem {
  sku: string;
  size: string;
  colour?: string;
  qty: number;
}
