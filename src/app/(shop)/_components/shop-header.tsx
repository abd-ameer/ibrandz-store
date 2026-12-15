import { cookies } from "next/headers";
import { AnnouncementBar } from "./announcement-bar";
import { ANNOUNCEMENT_CLOSED_COOKIE } from "./announcement-cookie";
import { navigationCategories } from "./categories";
import { Header } from "./header";
import { ANNOUNCEMENT } from "./shop-content";

/** Announcement bar and header with this request's data. */
export async function ShopHeader() {
  const categories = await navigationCategories();
  const closed = (await cookies()).has(ANNOUNCEMENT_CLOSED_COOKIE);
  return (
    <>
      {!closed && <AnnouncementBar text={ANNOUNCEMENT} />}
      <Header categories={categories} />
    </>
  );
}
