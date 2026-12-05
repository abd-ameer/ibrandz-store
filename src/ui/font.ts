import localFont from "next/font/local";

// DES-002, DEC-141: Geist, self-hosted variable file, Latin only, weights 400 to 700.
// Licence: ./fonts/OFL.txt. The root layout puts `geist.variable` on <html>; tokens.css reads --font-sans.
export const geist = localFont({
  src: "./fonts/Geist-Variable-latin.woff2",
  variable: "--font-sans",
  weight: "400 700",
  display: "swap",
});
