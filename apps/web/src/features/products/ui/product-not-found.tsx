import { Link } from "@tanstack/react-router";
import { primaryButton } from "#/shared/ui/primary-button";
import { SiteHeader } from "#/shared/ui/site-header";

export function ProductNotFound() {
  return (
    <>
      <SiteHeader />

      <main className="page-gutter flex min-h-[calc(100dvh-3.5rem)] flex-col justify-center gap-5 bg-surface text-ink md:min-h-[calc(100dvh-4.5rem)] md:items-center md:text-center">
        <h1 className="max-w-120 text-title">We can't find this product</h1>
        <p className="max-w-105 text-body">It may not be available anymore.</p>
        <Link to="/" className={primaryButton}>
          See all gear
        </Link>
      </main>
    </>
  );
}
