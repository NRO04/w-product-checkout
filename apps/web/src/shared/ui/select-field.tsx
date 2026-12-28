import { type ComponentProps, useId } from "react";

interface SelectFieldProps extends ComponentProps<"select"> {
  label: string;
  error?: string;
}

/** The options go inside, as in a `<select>`. */
export function SelectField({ label, error, ...selectProps }: SelectFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-12 w-full cursor-pointer rounded-lg border border-field bg-white px-2.5 aria-invalid:border-2 aria-invalid:border-error"
        {...selectProps}
      />
      {error && (
        <p id={errorId} className="text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
