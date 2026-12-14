// DEC-181: one note per colour that has no photo, on the product list and the edit page.
export function NoPhotoNotes({ colours }: { colours: string[] }) {
  return colours.map((colour) => (
    <p key={colour} className="break-words text-label font-medium">
      No photos: {colour}
    </p>
  ));
}
