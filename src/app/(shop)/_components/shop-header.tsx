import { headers } from "next/headers";
import { AnnouncementBar } from "./announcement-bar";
import { ANNOUNCEMENT_CLOSED_COOKIE } from "./announcement-cookie";
import { navigationCategories } from "./categories";
import { Header } from "./header";
import { ANNOUNCEMENT } from "./shop-content";

// The cookie is read from the request header, not with cookies(): after a form post with JavaScript off
// (the footer sign-up, FR-MKT-007) cookies() throws a Next.js "underlying cookies object" error in dev.
async function announcementClosed(): Promise<boolean> {
  const header = (await headers()).get("cookie") ?? "";
  return header.split(";").some((part) => part.trim().split("=")[0] === ANNOUNCEMENT_CLOSED_COOKIE);
}

/** Announcement bar and header with this request's data. */
export async function ShopHeader() {
  const categories = await navigationCategories();
  const closed = await announcementClosed();
  return (
    <>
      {!closed && <AnnouncementBar text={ANNOUNCEMENT} />}
      <Header categories={categories} />
    </>
  );
}
