import { Button } from "@ibrandz/ui/button";

// M0 placeholder. P1 replaces it with the login page and role-based home pages (FR-ADM-001, FR-ADM-005/006).
export default function AdminPlaceholderPage() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-gutter py-12">
      <p className="text-[18px] font-bold uppercase tracking-logo">I-BRANDZ</p>
      <h1 className="text-title font-medium">Admin</h1>
      <p className="text-body">The admin app runs separately from the customer site. Login comes in P1.</p>
      <Button data-testid="primary-button">Primary button</Button>
    </main>
  );
}
