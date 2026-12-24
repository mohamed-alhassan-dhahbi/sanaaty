import Link from "next/link";
import type { ReactNode } from "react";
import { ErrorNotice } from "@/components/catalog/CatalogStates";
import { SECONDARY_LINK_CLASSES } from "@/components/ui/linkStyles";

interface EspacePageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function EspacePageHeader({
  title,
  description,
  actions,
}: EspacePageHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-2">
        <h1 className="text-h1 text-brand-primary">{title}</h1>
        {description && (
          <p className="max-w-3xl text-body text-neutral-700">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function EspaceLoadError({ message }: { message: string }) {
  return (
    <div className="space-y-4">
      <ErrorNotice message={message} />
      <Link href="/" className={SECONDARY_LINK_CLASSES}>
        ← Retour à l’accueil
      </Link>
    </div>
  );
}

export function EspaceSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-2xl border border-neutral-200 bg-brand-white p-5 shadow-sm sm:p-6">
      <div className="space-y-1">
        <h2 className="text-h2 text-brand-primary">{title}</h2>
        {description && (
          <p className="text-secondary-body text-neutral-700">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}
