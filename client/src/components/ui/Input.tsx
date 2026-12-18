import { useId } from "react";
import type { InputHTMLAttributes } from "react";

type InputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "size"
> & {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
};

export function Input(props: InputProps) {
  const generatedId = useId();
  const {
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    className = "",
    error,
    hint,
    id,
    label,
    required,
    ...inputProps
  } = props;
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-medium text-text-primary" htmlFor={inputId}>
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-error">
            *
          </span>
        )}
      </label>
      <input
        {...inputProps}
        aria-describedby={describedBy}
        aria-invalid={error ? true : ariaInvalid}
        className={[
          "min-h-[42px] w-full rounded-control border bg-surface px-3 text-sm text-text-primary outline-none transition placeholder:text-text-muted disabled:cursor-not-allowed disabled:bg-secondary disabled:text-text-muted",
          error
            ? "border-error focus:border-error focus:ring-3 focus:ring-error/15"
            : "border-input focus:border-primary focus:ring-3 focus:ring-primary/15",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        id={inputId}
        required={required}
      />
      {hint && (
        <p className="text-sm text-text-muted" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="text-sm font-medium text-error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
