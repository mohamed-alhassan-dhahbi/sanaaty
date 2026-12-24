import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { SELLER_TYPE_LABELS, formatDistanceKm } from "@/lib/labels";
import type { ShopPublic } from "@/lib/types";

export function ShopCard({ shop }: { shop: ShopPublic }) {
  return (
    <article className="flex h-full flex-col gap-3 rounded-xl border border-neutral-200 bg-brand-white p-5 transition-colors hover:border-brand-primary">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="inStock">{SELLER_TYPE_LABELS[shop.sellerType]}</Badge>
        {shop.verified && <Badge variant="verified">Vérifié</Badge>}
      </div>

      <h3 className="text-h3 text-brand-primary">
        <Link
          href={`/boutiques/${shop.id}`}
          className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          {shop.tradeName}
        </Link>
      </h3>

      {shop.description && (
        <p className="text-secondary-body text-neutral-700 line-clamp-3">
          {shop.description}
        </p>
      )}

      <div className="mt-auto space-y-1 text-secondary-body text-neutral-700">
        {shop.city && <p>Ville : {shop.city}</p>}
        {shop.distanceKm !== null && (
          <p>À {formatDistanceKm(shop.distanceKm)}</p>
        )}
      </div>

      <Link
        href={`/boutiques/${shop.id}`}
        className="text-sm font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
      >
        Voir la boutique →
      </Link>
    </article>
  );
}
