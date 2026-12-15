// The category page's sort and filters, as they travel in the URL (FR-CAT-014, FR-CAT-015, DES-032).
// No server-only code: the drawer (browser) and the listing (server) both use it. The query comes from the
// browser, so parseShopQuery() accepts anything and keeps only what is valid.
//
//   ?sort=price-asc|price-desc|best-selling  (no sort = Newest)
//   &size=M&size=L  &fit=<fit id>  &min=2000  &max=3000  &stock=1

export const SORTS = ["newest", "price-asc", "price-desc", "best-selling"] as const;
export type ShopSort = (typeof SORTS)[number];

/** Shown in the drawer, in this order (FR-CAT-015). */
export const SORT_LABELS: Record<ShopSort, string> = {
  newest: "Newest",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  "best-selling": "Best selling",
};

export type ShopFilters = {
  /** Size labels, OR between them. */
  sizes: string[];
  /** Fit ids, OR between them. */
  fitIds: string[];
  /** Whole LKR. undefined = no limit (an empty box). */
  minPrice?: number;
  maxPrice?: number;
  inStockOnly: boolean;
};

export type ShopQuery = { sort: ShopSort; filters: ShopFilters };

export const NO_FILTERS: ShopFilters = { sizes: [], fitIds: [], inStockOnly: false };

const MAX_VALUES = 20;
const MAX_PRICE = 10_000_000;

type Params = URLSearchParams | Record<string, string | string[] | undefined>;

function all(params: Params, key: string): string[] {
  if (params instanceof URLSearchParams) return params.getAll(key);
  const value = params[key];
  return value === undefined ? [] : Array.isArray(value) ? value : [value];
}

function words(params: Params, key: string, maxLength: number): string[] {
  const values = all(params, key)
    .map((v) => v.trim())
    .filter((v) => v.length > 0 && v.length <= maxLength);
  return [...new Set(values)].slice(0, MAX_VALUES);
}

/** A whole number of LKR, or undefined for an empty or invalid box. */
function wholeLKR(params: Params, key: string): number | undefined {
  const text = all(params, key)[0]?.trim();
  if (!text || !/^\d{1,8}$/.test(text)) return undefined;
  const value = Number(text);
  return value <= MAX_PRICE ? value : undefined;
}

export function parseShopQuery(params: Params): ShopQuery {
  const sort = all(params, "sort")[0];
  return {
    sort: SORTS.find((s) => s === sort) ?? "newest",
    filters: {
      sizes: words(params, "size", 10),
      fitIds: words(params, "fit", 40),
      minPrice: wholeLKR(params, "min"),
      maxPrice: wholeLKR(params, "max"),
      inStockOnly: all(params, "stock")[0] === "1",
    },
  };
}

/** The query string (no "?") for a sort and filters: only what differs from the defaults. */
export function shopQueryString({ sort, filters }: ShopQuery): string {
  const params = new URLSearchParams();
  if (sort !== "newest") params.set("sort", sort);
  if (filters.inStockOnly) params.set("stock", "1");
  filters.sizes.forEach((s) => params.append("size", s));
  filters.fitIds.forEach((f) => params.append("fit", f));
  if (filters.minPrice !== undefined) params.set("min", String(filters.minPrice));
  if (filters.maxPrice !== undefined) params.set("max", String(filters.maxPrice));
  return params.toString();
}

/** How many filters are on, for "Filter & Sort (2)" (DES-032): In stock, Size, Fit and Price range count one each. */
export function activeFilterCount(filters: ShopFilters): number {
  return (
    Number(filters.inStockOnly) +
    Number(filters.sizes.length > 0) +
    Number(filters.fitIds.length > 0) +
    Number(filters.minPrice !== undefined || filters.maxPrice !== undefined)
  );
}
