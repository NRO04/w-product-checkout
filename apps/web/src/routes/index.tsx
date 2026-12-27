import { createFileRoute, Link } from "@tanstack/react-router";
import { formatCop } from "#/shared/lib/money";

export const Route = createFileRoute("/")({ component: Home });

const products = [
  {
    sku: "SHOE-ROAD",
    name: "Road Running Shoes",
    imageUrl: "/products/shoe-road-1.webp",
    priceInCents: 18_990_000,
    stock: 12,
  },
  {
    sku: "SHOE-TRAIL",
    name: "Trail Running Shoes",
    imageUrl: "/products/shoe-trail-1.webp",
    priceInCents: 21_990_000,
    stock: 8,
  },
  {
    sku: "TEE-RUN",
    name: "Breathable Running Tee",
    imageUrl: "/products/tee-run-1.webp",
    priceInCents: 3_990_000,
    stock: 40,
  },
  {
    sku: "SHORTS-RUN",
    name: "Reflective Running Shorts",
    imageUrl: "/products/shorts-run-1.webp",
    priceInCents: 4_490_000,
    stock: 25,
  },
  {
    sku: "JACKET-WIND",
    name: "Hooded Windbreaker",
    imageUrl: "/products/jacket-wind-1.webp",
    priceInCents: 9_990_000,
    stock: 1,
  },
  {
    sku: "LEGGINGS-RUN",
    name: "High-Waisted Running Leggings",
    imageUrl: "/products/leggings-run-1.webp",
    priceInCents: 6_490_000,
    stock: 20,
  },
  {
    sku: "CAP-RUN",
    name: "Perforated Running Cap",
    imageUrl: "/products/cap-run-1.webp",
    priceInCents: 2_990_000,
    stock: 0,
  },
  {
    sku: "VEST-HYDRATION",
    name: "Hydration Vest",
    imageUrl: "/products/vest-hydration-1.webp",
    priceInCents: 11_990_000,
    stock: 0,
  },
];

function getStockLabel(stock: number): string {
  if (stock === 0) return "Sold out";
  if (stock === 1) return "Last one";

  return `${stock} left`;
}

function Home() {
  return (
    <>
      <header className="page-gutter flex h-14 items-center justify-between md:h-18">
        <Link to="/" className="flex h-11 items-center">
          <img
            src="/brand/logo.svg"
            alt="Ritmo"
            width={94}
            height={37}
            className="h-auto w-19 md:w-24"
          />
        </Link>

        <p className="text-sm text-muted">Prices in COP</p>
      </header>

      <main>
        <section
          aria-labelledby="hero-title"
          className="flex flex-col bg-surface text-ink md:grid md:grid-cols-2 md:items-center"
        >
          {/* On mobile the wrapper disappears, so the photo can go between the title and the price. */}
          <div className="page-gutter contents md:flex md:flex-col md:items-start md:gap-7 md:py-12">
            <h1
              id="hero-title"
              className="relative z-10 px-5 pt-7 text-display text-balance md:max-w-120 md:p-0"
            >
              Run to your own ritmo
            </h1>

            <p className="hidden max-w-100 text-body md:block">
              Lightweight road shoes with a breathable knit upper and a cushioned coral sole.
            </p>

            <div className="relative z-10 order-last -mt-12 flex items-center justify-between gap-3 px-5 pb-5 md:order-none md:mt-0 md:flex-row-reverse md:gap-5 md:p-0">
              <div className="text-sm md:text-base">
                <p className="font-semibold md:hidden">Road Running Shoes</p>
                <p className="md:font-semibold">$189.900</p>
              </div>

              <button
                type="button"
                className="h-12 shrink-0 cursor-pointer rounded-full bg-coral px-6 font-bold md:h-13 md:px-7"
              >
                Shop <span className="lg:hidden">now</span>
                <span className="hidden lg:inline">Road Running Shoes</span>
              </button>
            </div>
          </div>

          <img
            src="/products/shoe-road-2.webp"
            alt="Grey knit running shoe with a coral sole"
            width={800}
            height={800}
            fetchPriority="high"
            className="mx-auto -mt-10 w-full max-w-md md:mt-0 md:h-120 md:max-w-160 md:object-contain lg:object-cover"
          />
        </section>

        <section
          aria-labelledby="catalog-title"
          className="page-gutter pt-8 pb-18 text-ink md:pt-14"
        >
          <div className="mb-4 flex items-baseline justify-between md:mb-6">
            <h2 id="catalog-title" className="text-title">
              All gear
            </h2>
            <p className="text-sm text-muted md:text-base">{products.length} products</p>
          </div>

          <ul className="grid grid-cols-2 gap-x-3 gap-y-5 md:grid-cols-[repeat(auto-fill,minmax(250px,1fr))] md:gap-x-5 md:gap-y-9">
            {products.map(({ sku, name, imageUrl, priceInCents, stock }) => (
              <li key={sku} className="flex flex-col gap-2.5 md:gap-3.5">
                <div className="aspect-square overflow-hidden rounded-xl bg-surface">
                  <img
                    src={imageUrl}
                    alt=""
                    width={800}
                    height={800}
                    loading="lazy"
                    className={`size-full object-cover ${stock === 0 ? "opacity-45" : ""}`}
                  />
                </div>

                <div className="flex flex-col gap-0.5 text-sm md:gap-1 md:text-base">
                  {/* Two lines on mobile, so the prices of a row stay aligned. */}
                  <h3 className="min-h-10 font-semibold md:min-h-0">{name}</h3>
                  <div className="flex items-baseline justify-between gap-1.5">
                    <p>{formatCop(priceInCents)}</p>
                    <p className={`text-sm ${stock === 1 ? "text-error" : "text-muted"}`}>
                      {getStockLabel(stock)}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
