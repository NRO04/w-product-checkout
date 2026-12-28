import { primaryButton } from "#/shared/ui/primary-button";

interface CatalogErrorProps {
  isRetrying: boolean;
  onRetry: () => void;
}

export function CatalogError({ isRetrying, onRetry }: CatalogErrorProps) {
  return (
    <section
      role="alert"
      className="page-gutter flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center gap-5 bg-surface text-ink md:min-h-[calc(100dvh-4.5rem)] md:items-center md:text-center"
    >
      <h1 className="max-w-120 text-title">We can't load the store right now</h1>
      <p className="max-w-105 text-body">Check your connection, or try again in a moment.</p>
      <button
        type="button"
        disabled={isRetrying}
        onClick={onRetry}
        className={`${primaryButton} disabled:cursor-default disabled:opacity-60 md:min-w-55`}
      >
        {isRetrying ? "Trying again…" : "Try again"}
      </button>
    </section>
  );
}
