const CARDS = [1, 2, 3, 4];

/** Has the size of the real page, so nothing moves when the products arrive. */
export function CatalogSkeleton() {
  return (
    <div role="status" aria-label="Loading products" className="motion-safe:animate-pulse">
      <div className="page-gutter flex h-117 flex-col gap-3 bg-surface pt-7 md:h-120 md:justify-center md:pt-0">
        <div className="h-9 w-4/5 max-w-100 rounded-md bg-line md:h-12" />
        <div className="h-9 w-3/5 max-w-75 rounded-md bg-line md:h-12" />
      </div>

      <div className="page-gutter pt-8 pb-18 md:pt-14">
        <div className="mb-4 h-7 w-30 rounded-md bg-line md:mb-6 md:h-9" />
        <div className="product-grid">
          {CARDS.map((card) => (
            <div key={card} className="flex flex-col gap-2.5 md:gap-3.5">
              <div className="aspect-square rounded-xl bg-surface" />
              <div className="h-4 w-4/5 rounded-md bg-surface" />
              <div className="h-4 w-2/5 rounded-md bg-surface" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
