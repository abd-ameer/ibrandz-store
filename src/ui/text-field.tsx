import type { InputHTMLAttributes } from "react";

// Form field, 11 §5.9 (DES-091) and §6.7: label above (12/500), field 48 px tall, #F7F7F7, no border,
// 2 px radius, 16 px text (DES-003), 12 px padding, 1 px black outline on focus, error outline and
// message under the field (11 §6.11).
export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
};

export function TextField({ id, label, error, className = "", ...rest }: TextFieldProps) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-label font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={
          "h-12 w-full rounded-sm bg-surface px-3 text-input text-ink outline-1 outline-transparent " +
          "focus:outline-black " +
          (error ? "outline-error" : "")
        }
        {...rest}
      />
      {error && (
        <p id={errorId} className="text-label text-error">
          {error}
        </p>
      )}
    </div>
  );
}
