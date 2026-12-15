// Wording and contacts of the customer pages, in one place until the client sends the real ones.

/** DES-012. An empty string leaves the announcement bar out. It must never promise a discount. */
export const ANNOUNCEMENT = "Island-wide delivery in Sri Lanka"; // PLACEHOLDER (OQ-055/OQ-058)

export const CONTACT = {
  phone: "+94 00 000 0000", // PLACEHOLDER (OQ-055/OQ-058)
  whatsApp: "94000000000", // PLACEHOLDER (OQ-055/OQ-058): digits only, for wa.me
  email: "exchanges@example.com", // PLACEHOLDER (OQ-055/OQ-058)
};

export const SOCIAL_LINKS = [
  { name: "Instagram", href: "https://www.instagram.com/" }, // PLACEHOLDER (OQ-055/OQ-058)
  { name: "Facebook", href: "https://www.facebook.com/" }, // PLACEHOLDER (OQ-055/OQ-058)
  { name: "TikTok", href: "https://www.tiktok.com/" }, // PLACEHOLDER (OQ-055/OQ-058)
];

export const SHOP_ADDRESS = "No 74 Stace Road, Colombo 14"; // 11 §5.7

// Pages that arrive later: /track (P5), the policies (P7).
export const TRACK_PATH = "/track";
export const POLICY_LINKS = [
  { name: "Refund Policy", href: "/refund-policy" },
  { name: "Privacy Policy", href: "/privacy-policy" },
  { name: "Terms and Conditions", href: "/terms" },
];
export const EXCHANGES_PATH = "/refund-policy";
