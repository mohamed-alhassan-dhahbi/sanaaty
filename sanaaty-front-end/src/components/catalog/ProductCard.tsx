import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { ProductImage } from "@/components/catalog/ProductImage";
import {
  AVAILABILITY_LABELS,
  CONDITION_LABELS,
  formatDistanceKm,
  formatPrice,
} from "@/lib/labels";
import type {
  ProductAvailabilityStatus,
  ProductSummary,
} from "@/lib/types";

type AvailabilityBadgeVariant =
  | "inStock"
  | "lowStock"
  | "onOrder"
  | "outOfStock";

function availabilityVariant(
  status: ProductAvailabilityStatus,
): AvailabilityBadgeVariant {
  switch (status) {
    case "IN_STOCK":
      return "inStock";
    case "LOW_STOCK":
      return "lowStock";
    case "ON_ORDER":
      return "onOrder";
    case "OUT_OF_STOCK":
      return "outOfStock";
  }
}

export function ProductCard({ product }: { product: ProductSummary }) {
  const image = product.images[0];
  const sold = product.publicationStatus === "SOLD";
  const href = `/produits/${product.id}`;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-neutral-200 bg-brand-white transition-colors hover:border-brand-primary">
      <Link
        href={href}
        tabIndex={-1}
        aria-hidden="true"
        className="block focus-visible:outline-none"
      >
        <ProductImage path={image?.url} alt={product.name} className="h-44 w-full" />
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex flex-wrap gap-1.5">
          {product.sponsored && <Badge variant="sponsored">Sponsorisé</Badge>}
          {sold ? (
            <Badge variant="sold">Vendu</Badge>
          ) : (
            <Badge variant={availabilityVariant(product.availabilityStatus)}>
              {AVAILABILITY_LABELS[product.availabilityStatus]}
            </Badge>
          )}
          <Badge
            variant={
              product.condition === "NEUF" ? "conditionNew" : "conditionUsed"
            }
          >
            {CONDITION_LABELS[product.condition]}
          </Badge>
          {product.sellerVerified && (
            <Badge variant="verified">Vendeur vérifié</Badge>
          )}
        </div>

        <h3 className="text-h4 text-brand-black">
          <Link
            href={href}
            className="hover:text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            {product.name}
          </Link>
        </h3>

        <p className="text-base font-semibold text-brand-primary">
          {formatPrice(product.price)}
        </p>

        <div className="mt-auto space-y-1 text-secondary-body text-neutral-700">
          {product.brand && <p>Marque : {product.brand}</p>}
          <p>
            {product.sellerName}
            {product.city ? ` · ${product.city}` : ""}
            {product.distanceKm !== null
              ? ` · ${formatDistanceKm(product.distanceKm)}`
              : ""}
          </p>
        </div>
      </div>
    </article>
  );
}
