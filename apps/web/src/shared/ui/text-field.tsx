import { type ComponentProps, useId } from "react";

interface TextFieldProps extends ComponentProps<"input"> {
  label: string;
  error?: string;
  /** Goes inside the input, on the left. */
  startAdornment?: React.ReactNode;
  /** Goes inside the input, on the right. */
  endAdornment?: React.ReactNode;
}

export function TextField({
  label,
  error,
  startAdornment,
  endAdornment,
  ...inputProps
}: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        {startAdornment && (
          <div className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center">
            {startAdornment}
          </div>
        )}
        <input
          id={id}
          aria-invalid={error !== undefined}
          aria-describedby={error ? errorId : undefined}
          className={`h-12 w-full rounded-lg border border-field aria-invalid:border-2 aria-invalid:border-error ${
            startAdornment ? "pl-13" : "pl-3.5"
          } ${endAdornment ? "pr-16" : "pr-3.5"}`}
          {...inputProps}
        />
        {endAdornment && (
          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
            {endAdornment}
          </div>
        )}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
