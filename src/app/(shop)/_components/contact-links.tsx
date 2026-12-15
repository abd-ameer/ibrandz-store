import { CONTACT } from "./shop-content";

/** Phone, WhatsApp and email for exchanges (DEC-136). Used by the footer and the phone menu. */
export function ContactLinks() {
  const link = "flex min-h-tap items-center break-all hover:underline";
  return (
    <ul>
      <li>
        <a className={link} href={`tel:${CONTACT.phone.replaceAll(" ", "")}`}>
          {CONTACT.phone}
        </a>
      </li>
      <li>
        <a className={link} href={`https://wa.me/${CONTACT.whatsApp}`} target="_blank" rel="noopener">
          WhatsApp
        </a>
      </li>
      <li>
        <a className={link} href={`mailto:${CONTACT.email}`}>
          {CONTACT.email}
        </a>
      </li>
    </ul>
  );
}
