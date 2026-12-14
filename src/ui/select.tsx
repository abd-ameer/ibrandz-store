import type { SelectHTMLAttributes } from "react";

// Select field, styled like TextField (11 §5.9, DES-091): label above, 48 px, #F7F7F7, 16 px text
// (DES-003), black outline on focus, error outline and message under the field.
export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  id: string;
  label: string;
  error?: string;
};

export function Select({ id, label, error, className = "", children, ...rest }: SelectProps) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-label font-medium">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={
          "h-12 w-full rounded-sm bg-surface px-3 text-input text-ink outline-1 outline-transparent " +
          "focus:outline-black " +
          (error ? "outline-error" : "")
        }
        {...rest}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-label text-error">
          {error}
        </p>
      )}
    </div>
  );
}
