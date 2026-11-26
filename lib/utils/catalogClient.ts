import { Product } from '@/lib/types/ecommerce';

interface CatalogResponse {
  products: Product[];
  categoryCounts?: Record<string, number>;
}

let cachedData: CatalogResponse | null = null;
let cachedAt = 0;
let inFlightPromise: Promise<CatalogResponse | null> | null = null;

const CACHE_TTL_MS = 15_000;

export function invalidateClientCatalogCache() {
  cachedData = null;
  cachedAt = 0;
}

/**
 * Deduplicates simultaneous storefront `/api/products?includeDrafts=false` calls
 * across Header, CategoryGrid, and ProductCatalog so initial page load only sends 1 request.
 */
export async function fetchStorefrontCatalog(forceRefresh = false): Promise<CatalogResponse | null> {
  const now = Date.now();
  if (!forceRefresh && cachedData && now - cachedAt < CACHE_TTL_MS) {
    return cachedData;
  }

  if (!forceRefresh && inFlightPromise) {
    return inFlightPromise;
  }

  const url = forceRefresh
    ? `/api/products?includeDrafts=false&_t=${now}`
    : '/api/products?includeDrafts=false';

  inFlightPromise = fetch(url, forceRefresh ? { cache: 'no-store' } : undefined)
    .then(async (res) => {
      if (!res.ok) return null;
      const data = await res.json();
      if (data && Array.isArray(data.products)) {
        cachedData = {
          products: data.products,
          categoryCounts: data.categoryCounts,
        };
        cachedAt = Date.now();
        return cachedData;
      }
      return null;
    })
    .catch(() => null)
    .finally(() => {
      inFlightPromise = null;
    });

  return inFlightPromise;
}
