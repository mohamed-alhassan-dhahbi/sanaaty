import Link from "next/link";
import { buildQuery } from "@/lib/api";
import type { FilterValues } from "@/lib/search-params";

interface PaginationProps {
  page: number;
  totalPages: number;
  basePath: string;
  params: FilterValues;
}

const LINK_CLASSES =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-brand-primary px-4 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary";

export function Pagination({
  page,
  totalPages,
  basePath,
  params,
}: PaginationProps) {
  if (totalPages <= 1) {
    return null;
  }

  const hasPrevious = page > 0;
  const hasNext = page + 1 < totalPages;
  const previousHref = `${basePath}${buildQuery({ ...params, page: Math.max(0, page - 1) })}`;
  const nextHref = `${basePath}${buildQuery({ ...params, page: page + 1 })}`;

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-wrap items-center justify-between gap-3"
    >
      {hasPrevious ? (
        <Link href={previousHref} className={LINK_CLASSES} rel="prev">
          ← Page précédente
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}

      <p className="text-secondary-body text-neutral-700">
        Page {page + 1} sur {totalPages}
      </p>

      {hasNext ? (
        <Link href={nextHref} className={LINK_CLASSES} rel="next">
          Page suivante →
        </Link>
      ) : (
        <span aria-hidden="true" />
      )}
    </nav>
  );
}
