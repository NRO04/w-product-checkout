import type { NewProductRow } from "../schema";

/** The photos live in the web app, in `public/products`. */
const photos = (name: string) => [1, 2, 3].map((number) => `/products/${name}-${number}.webp`);

export const products: NewProductRow[] = [
  {
    sku: "SHOE-ROAD",
    name: "Road Running Shoes",
    description: "Lightweight road shoes with a breathable knit upper and a cushioned coral sole.",
    imageUrls: photos("shoe-road"),
    priceInCents: 18_990_000,
    stock: 12,
  },
  {
    sku: "SHOE-TRAIL",
    name: "Trail Running Shoes",
    description: "Tough trail shoes with a reinforced toe and deep lugs that grip loose ground.",
    imageUrls: photos("shoe-trail"),
    priceInCents: 21_990_000,
    stock: 8,
  },
  {
    sku: "TEE-RUN",
    name: "Breathable Running Tee",
    description: "Sky blue t-shirt in a light mesh that dries fast and keeps you cool.",
    imageUrls: photos("tee-run"),
    priceInCents: 3_990_000,
    stock: 40,
  },
  {
    sku: "SHORTS-RUN",
    name: "Reflective Running Shorts",
    description: "Black shorts with an elastic waistband and reflective piping for low light.",
    imageUrls: photos("shorts-run"),
    priceInCents: 4_490_000,
    stock: 25,
  },
  {
    sku: "JACKET-WIND",
    name: "Hooded Windbreaker",
    description: "Light mustard windbreaker with a full zip, a hood and two side pockets.",
    imageUrls: photos("jacket-wind"),
    priceInCents: 9_990_000,
    stock: 1,
  },
  {
    sku: "LEGGINGS-RUN",
    name: "High-Waisted Running Leggings",
    description: "Navy leggings with a stretchy fabric and a side pocket that fits a phone.",
    imageUrls: photos("leggings-run"),
    priceInCents: 6_490_000,
    stock: 20,
  },
  {
    sku: "CAP-RUN",
    name: "Perforated Running Cap",
    description: "White cap with perforated side panels that let the heat out.",
    imageUrls: photos("cap-run"),
    priceInCents: 2_990_000,
    stock: 0,
  },
  {
    sku: "VEST-HYDRATION",
    name: "Hydration Vest",
    description: "Breathable mesh vest that carries two soft flasks for long runs.",
    imageUrls: photos("vest-hydration"),
    priceInCents: 11_990_000,
    stock: 10,
  },
];
