import { useId } from "react";
import type { ReactNode, SelectHTMLAttributes } from "react";
import { FiChevronDown } from "react-icons/fi";

type SelectOption = {
  value: string;
  label: string;
};

type SelectProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "id" | "size" | "children"
> & {
  id?: string;
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  options: readonly SelectOption[];
  icon?: ReactNode;
};

export function Select(props: SelectProps) {
  const generatedId = useId();
  const {
    "aria-describedby": ariaDescribedBy,
    "aria-invalid": ariaInvalid,
    className = "",
    error,
    hint,
    icon,
    id,
    label,
    options,
    placeholder,
    required,
    ...selectProps
  } = props;
  const selectId = id ?? generatedId;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy =
    [ariaDescribedBy, hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="grid gap-1.5">
      <label
        className="text-sm font-medium text-text-primary"
        htmlFor={selectId}
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-error">
            *
          </span>
        )}
      </label>
      <div className="relative">
        {icon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 z-10 -translate-y-1/2 text-text-muted [&>svg]:size-4"
          >
            {icon}
          </span>
        )}
        <select
          {...selectProps}
          aria-describedby={describedBy}
          aria-invalid={error ? true : ariaInvalid}
          className={[
            "min-h-[42px] w-full appearance-none rounded-control border bg-surface text-sm text-text-primary outline-none transition disabled:cursor-not-allowed disabled:bg-secondary disabled:text-text-muted",
            icon ? "pl-10" : "px-3",
            "pr-10",
            error
              ? "border-error focus:border-error focus:ring-3 focus:ring-error/15"
              : "border-input focus:border-primary focus:ring-3 focus:ring-primary/15",
            className,
          ]
            .filter(Boolean)
            .join(" ")}
          id={selectId}
          required={required}
        >
          {placeholder !== undefined && (
            <option value="">{placeholder}</option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <FiChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-muted"
        />
      </div>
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
