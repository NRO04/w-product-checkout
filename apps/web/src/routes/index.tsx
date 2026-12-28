import { createFileRoute } from "@tanstack/react-router";
import { CatalogPage } from "#/features/products/ui/pages/catalog-page";

export const Route = createFileRoute("/")({ component: CatalogPage });
