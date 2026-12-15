import Link from "next/link";
import type { ShopCategory } from "@/core/shop/categories";
import { categoryPath } from "@/core/shop/paths";
import { ContactLinks } from "./contact-links";
import { FooterColumn } from "./footer-column";
import { EXCHANGES_PATH, POLICY_LINKS, SHOP_ADDRESS, SOCIAL_LINKS, TRACK_PATH } from "./shop-content";

// DES-070. The Cookie settings link arrives with the cookie bar (P9, CR-011).
const link = "flex min-h-tap items-center hover:underline";

export function Footer({ categories }: Readonly<{ categories: ShopCategory[] }>) {
  return (
    <footer className="bg-white px-gutter pt-12 pb-6 text-ui text-black">
      <div className="grid gap-x-8 gap-y-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="pb-6">
          <h2 className="text-section font-medium">Get early access to new collections</h2>
          {/* p3a-02: the sign-up form goes here (FR-MKT-007). */}
          <div data-testid="newsletter-slot" />
        </div>

        <FooterColumn title="Shop">
          <ul>
            {categories.map((category) => (
              <li key={category.id}>
                <Link href={categoryPath(category.slug)} className={`${link} break-words`}>
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </FooterColumn>

        <FooterColumn title="Help">
          <Link href={TRACK_PATH} className={link}>
            Track my order
          </Link>
          <Link href={EXCHANGES_PATH} className={link}>
            Exchanges and returns
          </Link>
          <p className="pt-3 text-grey-text">Contact us</p>
          <ContactLinks />
        </FooterColumn>

        <FooterColumn title="Follow">
          <ul>
            {SOCIAL_LINKS.map((social) => (
              <li key={social.name}>
                <a href={social.href} target="_blank" rel="noopener" className={link}>
                  {social.name}
                </a>
              </li>
            ))}
          </ul>
        </FooterColumn>
      </div>

      <div className="mt-8 border-t border-line pt-4">
        <p className="uppercase">© I-BRANDZ · {SHOP_ADDRESS}</p>
        <ul className="flex flex-col text-announce text-grey-text lg:flex-row lg:gap-6">
          {POLICY_LINKS.map((policy) => (
            <li key={policy.href}>
              <Link href={policy.href} className={link}>
                {policy.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
