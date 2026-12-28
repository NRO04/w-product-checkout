import type { ReactNode } from "react";
import { useGetAcceptanceQuery } from "../../api/checkout.api";

export interface Accepted {
  terms: boolean;
  personalData: boolean;
}

interface AcceptanceFieldsProps {
  value: Accepted;
  error: string | undefined;
  onChange: (value: Accepted) => void;
}

/** The documents of the payment gateway that the user has to accept. */
export function AcceptanceFields({ value, error, onChange }: AcceptanceFieldsProps) {
  const { data, isError, isFetching, refetch } = useGetAcceptanceQuery();

  if (isError && !isFetching) {
    return (
      <div role="alert" className="flex items-center justify-between gap-3">
        <p className="text-error">We can't load the terms of the payment gateway.</p>
        <button
          type="button"
          onClick={refetch}
          className="h-11 shrink-0 cursor-pointer font-semibold underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <p role="status" className="py-3 text-muted">
        Loading the terms of the payment gateway…
      </p>
    );
  }

  return (
    <>
      <AcceptanceCheckbox checked={value.terms} onChange={(terms) => onChange({ ...value, terms })}>
        I accept the payment gateway's{" "}
        <DocumentLink url={data.termsUrl}>terms and privacy policy</DocumentLink>
      </AcceptanceCheckbox>
      <AcceptanceCheckbox
        checked={value.personalData}
        onChange={(personalData) => onChange({ ...value, personalData })}
      >
        I authorize the{" "}
        <DocumentLink url={data.personalDataUrl}>use of my personal data</DocumentLink>
      </AcceptanceCheckbox>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </>
  );
}

interface AcceptanceCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}

function AcceptanceCheckbox({ checked, onChange, children }: AcceptanceCheckboxProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        className="size-5.5 shrink-0 accent-ink"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}

function DocumentLink({ url, children }: { url: string; children: ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="font-semibold underline">
      {children}
    </a>
  );
}
