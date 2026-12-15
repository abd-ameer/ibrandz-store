import { navigationCategories } from "./categories";
import { Footer } from "./footer";

export async function ShopFooter() {
  return <Footer categories={await navigationCategories()} />;
}
