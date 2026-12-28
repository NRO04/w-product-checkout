import { Link } from "@tanstack/react-router";
import { formatCop } from "#/shared/lib/money";
import { primaryButton } from "#/shared/ui/primary-button";
import type { Product } from "../../api/product.schema";

interface ProductHeroProps {
  product: Product;
}

export function ProductHero({ product }: ProductHeroProps) {
  const { id, name, description, imageUrls, priceInCents } = product;

  return (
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

        <p className="hidden max-w-100 text-body md:block">{description}</p>

        <div className="relative z-10 order-last -mt-12 flex items-center justify-between gap-3 px-5 pb-5 md:order-none md:mt-0 md:flex-row-reverse md:gap-5 md:p-0">
          <div className="text-sm md:text-base">
            <p className="font-semibold md:hidden">{name}</p>
            <p className="md:font-semibold">{formatCop(priceInCents)}</p>
          </div>

          <Link to="/products/$productId" params={{ productId: id }} className={primaryButton}>
            <span className="lg:hidden">Shop now</span>
            <span className="hidden lg:inline">Shop {name}</span>
          </Link>
        </div>
      </div>

      <img
        src={imageUrls[1] ?? imageUrls[0]}
        alt={name}
        width={800}
        height={800}
        fetchPriority="high"
        className="mx-auto -mt-10 w-full max-w-md md:mt-0 md:h-120 md:max-w-160 md:object-contain lg:object-cover"
      />
    </section>
  );
}
