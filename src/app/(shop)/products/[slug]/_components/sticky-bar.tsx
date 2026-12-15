import { formatLKR } from "@/core/money";
import { Button } from "@/ui/button";

// DES-052: on a phone, once the main Add to cart button scrolls out of view, a slim white bar fixed to the bottom
// shows the price and a black button ("Choose a size" when none is chosen: it scrolls back up to the sizes).
// Not shown from 1024 px up, where the right column stays in view (DES-051).
export function StickyBar({
  visible,
  price,
  label,
  onClick,
}: {
  visible: boolean;
  price: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <div
      data-testid="sticky-bar"
      hidden={!visible}
      className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 border-t border-line bg-white px-gutter py-2 lg:hidden [&[hidden]]:hidden"
    >
      <p className="text-body">{formatLKR(price)}</p>
      <Button onClick={onClick} className="h-btn-sm flex-1 px-4">
        {label}
      </Button>
    </div>
  );
}
