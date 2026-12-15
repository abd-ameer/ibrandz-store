import { describe, expect, it } from "vitest";
import { activeFilterCount, parseShopQuery, shopQueryString } from "./query";

describe("parseShopQuery", () => {
  it("FR-CAT-014 reads sort, sizes, fits, price range and In stock only from the URL and writes them back", () => {
    const query = parseShopQuery(
      new URLSearchParams("sort=price-asc&size=M&size=L&fit=abc&min=2000&max=3000&stock=1"),
    );
    expect(query).toEqual({
      sort: "price-asc",
      filters: { sizes: ["M", "L"], fitIds: ["abc"], minPrice: 2000, maxPrice: 3000, inStockOnly: true },
    });
    expect(parseShopQuery(new URLSearchParams(shopQueryString(query)))).toEqual(query);
    expect(activeFilterCount(query.filters)).toBe(4);
  });

  it("FR-CAT-014 ignores an empty or invalid price box and an unknown sort, FR-CAT-015 defaults to Newest", () => {
    const query = parseShopQuery({
      sort: "cheapest",
      min: "",
      max: "12.5",
      size: ["", "M", "M"],
      stock: "yes",
    });
    expect(query).toEqual({
      sort: "newest",
      filters: { sizes: ["M"], fitIds: [], minPrice: undefined, maxPrice: undefined, inStockOnly: false },
    });
    expect(shopQueryString(query)).toBe("size=M");
    expect(parseShopQuery({ min: "-5", max: "1e3" }).filters).toMatchObject({
      minPrice: undefined,
      maxPrice: undefined,
    });
  });
});
