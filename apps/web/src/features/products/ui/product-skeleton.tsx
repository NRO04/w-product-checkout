export function ProductSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading product"
      className="motion-safe:animate-pulse md:grid md:grid-cols-[minmax(0,1fr)_20rem] md:gap-8 md:px-8 md:pt-2 lg:grid-cols-[minmax(0,1fr)_21.25rem] lg:gap-14 xl:px-12"
    >
      <div className="aspect-square bg-surface md:rounded-2xl" />
      <div className="flex flex-col gap-4 px-5 pt-6 md:px-0 md:pt-4">
        <div className="h-8 w-4/5 rounded-md bg-line" />
        <div className="h-6 w-2/5 rounded-md bg-line" />
        <div className="h-4 rounded-md bg-surface" />
        <div className="h-4 w-3/5 rounded-md bg-surface" />
      </div>
    </div>
  );
}
