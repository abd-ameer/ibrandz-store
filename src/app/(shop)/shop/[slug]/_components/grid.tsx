// 11 §5.3: full-bleed grid, 2 across on a phone and 4 on a laptop. Skeleton cards while loading (§5.3.2),
// no spinners. No server-only code.

export function Grid({ children }: { children: React.ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-x-(--grid-gap-x) gap-y-(--grid-gap-y) lg:grid-cols-4">{children}</ul>
  );
}

export function SkeletonCards({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={`skeleton-${i}`} data-testid="skeleton-card" aria-hidden className="min-w-0">
      <div className="aspect-[3/4] bg-surface" />
      <div className="flex flex-col gap-2 px-(--card-text-pad) pt-(--card-text-pad)">
        <div className="h-3 w-3/4 bg-surface" />
        <div className="h-3 w-1/3 bg-surface" />
      </div>
    </li>
  ));
}
