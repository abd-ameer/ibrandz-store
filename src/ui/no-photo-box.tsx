// FR-CAT-008 (DEC-181): the plain box where a colour has no photo, in the normal 4:5 photo space. For the
// product gallery, the colour thumbnail and the listing card.
export function NoPhotoBox({ className = "" }: { className?: string }) {
  return <div data-testid="no-photo-box" className={`aspect-[4/5] w-full bg-surface ${className}`} />;
}
