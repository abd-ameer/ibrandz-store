import type { TextareaHTMLAttributes } from "react";

// Multi-line field with the same rules as TextField (11 §5.9, DES-091): label above, #F7F7F7, 16 px text
// (DES-003), black outline on focus, error outline and message under the field.
export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  error?: string;
};

export function Textarea({ id, label, error, className = "", rows = 5, ...rest }: TextareaProps) {
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <label htmlFor={id} className="text-label font-medium">
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={errorId}
        className={
          "w-full rounded-sm bg-surface p-3 text-input text-ink outline-1 outline-transparent " +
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
