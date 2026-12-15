// Web addresses of the customer pages. No server-only code: client components use these too.
// Link through these, never write the address by hand.

export const categoryPath = (slug: string) => `/shop/${slug}`;
export const productPath = (slug: string) => `/products/${slug}`;
