import type { ButtonHTMLAttributes } from "react";

// 11 §6.1. Primary: black, white 12/500 uppercase, 52 px, square corners, hover #333,
// 2 px black focus ring. Never champagne (DES-102).
const base =
  "inline-flex h-btn items-center justify-center rounded-none px-6 text-ui font-medium uppercase tracking-normal " +
  "transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black " +
  "disabled:cursor-not-allowed disabled:opacity-30";

const variants = {
  primary: "bg-black text-white hover:bg-black-hover",
  secondary: "border border-black bg-white text-black hover:bg-black hover:text-white",
} as const;

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  fullWidth?: boolean;
};

export function Button({
  variant = "primary",
  fullWidth,
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`${base} ${variants[variant]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...rest}
    />
  );
}
