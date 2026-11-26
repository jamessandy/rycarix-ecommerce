export interface Product {
  id: string;
  name: string;
  title?: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  category: string;
  images: string[];
  featured?: boolean;
  isLive?: boolean;
  isComingSoon?: boolean;
  isPreorder?: boolean;
  preorderNote?: string;
  rating?: number;
  reviewsCount?: number;
  sku?: string;
  createdAt?: string;
}

export interface ProductAttributeMap {
  // Haircare attributes
  hairType?: string[];
  porosity?: string[];
  siliconeFree?: boolean;
  sulfateFree?: boolean;
  volumeMl?: number;
  ritualTime?: string;
  
  // Perfume attributes
  olfactoryFamily?: string;
  concentration?: string;
  topNotes?: string[];
  heartNotes?: string[];
  baseNotes?: string[];
  flaconOrigin?: string;
  bottleOrigin?: string;

  // Generic dynamic attributes for future categories
  [key: string]: any;
}

export interface ProductVariantItem {
  id: string;
  sku: string;
  title: string;
  price: number;
  compareAtPrice?: number;
  inventory: number;
  attributes?: Record<string, string>;
}

export interface ProductImageItem {
  id: string;
  url: string;
  alt: string;
  isHero?: boolean;
  isTexture?: boolean; // For sensory hover swap
}

export interface ProductItem {
  id: string;
  title: string;
  slug: string;
  subtitle: string;
  summary: string;
  description: string;
  category: string;
  basePrice: number;
  compareAtPrice?: number;
  rating: number;
  reviewCount: number;
  isHidden?: boolean; // Admin can hide a product from the storefront
  isComingSoon?: boolean; // Product is marked Coming Soon
  isPreorder?: boolean; // Product can be preordered by users
  preorderNote?: string; // Optional release / dispatch estimate
  
  // Accordion details
  ingredients: string;
  howToUse: string;
  sourcingEthics: string;
  
  attributes: ProductAttributeMap;
  images: ProductImageItem[];
  variants: ProductVariantItem[];
}

export interface CartItem {
  id: string; // Composite unique key: `${productId}-${variantId}`
  productId: string;
  variantId: string;
  title: string;
  variantTitle: string;
  sku: string;
  price: number;
  quantity: number;
  image: string;
  maxStock?: number;
  isPreorder?: boolean;
  preorderNote?: string;
}

export interface KlarnaInstallmentPlan {
  total: number;
  numberOfPayments: 3;
  installmentAmount: number;
  frequency: "Monthly (30 days)";
  apr: "0% APR";
}

export interface ClearpayInstallmentPlan {
  total: number;
  numberOfPayments: 4;
  installmentAmount: number;
  frequency: "Bi-weekly";
  apr: "0% APR";
}

export interface KlarnaInstallmentItem {
  installmentNumber: number;
  amount: number;
  dueDate: string;
  status: "PAID" | "PENDING" | "SCHEDULED";
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  date: string;
  status: "PAID" | "PROCESSING" | "SHIPPED" | "DELIVERED";
  fulfillmentStatus: "FULFILLED" | "IN_TRANSIT" | "PROCESSING";
  total: number;
  currency: string;
  items: {
    title: string;
    variantTitle: string;
    quantity: number;
    price: number;
    image: string;
  }[];
  payment: {
    provider: string;
    isKlarna: boolean;
    planType?: string;
    installmentCount?: number;
    installmentsPaid?: number;
    installmentSchedule?: KlarnaInstallmentItem[];
  };
  trackingNumber?: string;
  carrier?: string;
}
