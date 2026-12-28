import type { ReactNode } from "react";
import { formatCop } from "#/shared/lib/money";
import type { SavedCard } from "../../application/checkout.slice";
import type { CardBrand } from "../../domain/card";
import type { DeliveryForm } from "../../domain/delivery";
import type { Purchase } from "../../domain/purchase";

const BRAND_NAMES: Record<CardBrand, string> = { visa: "Visa", mastercard: "Mastercard" };

interface OrderReviewProps {
  purchase: Purchase;
  card: SavedCard;
  delivery: DeliveryForm;
}

export function OrderReview({ purchase, card, delivery }: OrderReviewProps) {
  const { productName, imageUrl, unitPriceInCents, quantity } = purchase;

  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-[2fr_1fr_1fr] md:gap-x-10">
      <div className="col-span-2 flex items-center gap-4 md:col-span-1">
        <img
          src={imageUrl}
          alt=""
          width={800}
          height={800}
          className="size-16 rounded-xl object-cover md:size-18"
        />
        <div className="min-w-0">
          <p className="font-semibold">{productName}</p>
          <p className="text-white/75">
            {quantity} × {formatCop(unitPriceInCents)}
          </p>
        </div>
      </div>
      <Detail label="Card">
        <p>
          {BRAND_NAMES[card.brand]} ending {card.lastFour}
        </p>
        <p>{card.installments === 1 ? "1 payment" : `${card.installments} payments`}</p>
      </Detail>
      <Detail label="Deliver to">
        <p>{delivery.recipientName ?? delivery.fullName}</p>
        <p>
          {delivery.addressLine1}, {delivery.city}
        </p>
      </Detail>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 text-sm break-words md:text-base">
      <p className="text-sm text-white/75">{label}</p>
      {children}
    </div>
  );
}
