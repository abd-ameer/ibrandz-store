import { Suspense } from "react";
import { AnnouncementBar } from "./_components/announcement-bar";
import { Footer } from "./_components/footer";
import { HeaderView } from "./_components/header-view";
import { ANNOUNCEMENT } from "./_components/shop-content";
import { ShopFooter } from "./_components/shop-footer";
import { ShopHeader } from "./_components/shop-header";

// Every customer page: announcement bar, header, page, footer. Pages render their own <main>.
// The category links are read per request, so the fallbacks are the same shell without them.
// A page's [data-hero] element is pulled up under the header, which is transparent over it (DES-011).
export default function ShopLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col [&_[data-hero]]:-mt-(--header-h)">
      <Suspense
        fallback={
          <>
            <AnnouncementBar text={ANNOUNCEMENT} />
            <HeaderView categories={[]} />
          </>
        }
      >
        <ShopHeader />
      </Suspense>
      <div className="flex-1">{children}</div>
      <Suspense fallback={<Footer categories={[]} />}>
        <ShopFooter />
      </Suspense>
    </div>
  );
}
