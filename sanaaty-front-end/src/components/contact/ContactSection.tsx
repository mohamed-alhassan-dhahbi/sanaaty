import Link from "next/link";
import { ErrorNotice } from "@/components/catalog/CatalogStates";
import {
  PRIMARY_LINK_CLASSES,
  SECONDARY_LINK_CLASSES,
} from "@/components/ui/linkStyles";
import { apiGet, ApiError } from "@/lib/api";
import { readSession } from "@/lib/session";
import type { ContactResponse } from "@/lib/types";

interface ContactSectionProps {
  contactPath: string;
  nextPath: string;
  ctaLabel: string;
  caption: string;
}

export function ContactLoginPrompt({
  loginHref,
  ctaLabel,
  caption,
}: {
  loginHref: string;
  ctaLabel: string;
  caption: string;
}) {
  return (
    <div className="space-y-2">
      <Link href={loginHref} className={PRIMARY_LINK_CLASSES}>
        {ctaLabel}
      </Link>
      <p className="text-caption text-neutral-600">{caption}</p>
    </div>
  );
}

export async function ContactSection({
  contactPath,
  nextPath,
  ctaLabel,
  caption,
}: ContactSectionProps) {
  const session = await readSession();
  const loginHref = `/connexion?next=${encodeURIComponent(nextPath)}`;

  if (!session) {
    return (
      <ContactLoginPrompt
        loginHref={loginHref}
        ctaLabel={ctaLabel}
        caption={caption}
      />
    );
  }

  let contact: ContactResponse;
  try {
    contact = await apiGet<ContactResponse>(contactPath, {}, session.token);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return (
        <div
          role="alert"
          className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-secondary-body text-amber-950"
        >
          <p>
            Votre session a expiré. Reconnectez-vous pour afficher les
            coordonnées privées.
          </p>
          <Link href={loginHref} className={SECONDARY_LINK_CLASSES}>
            Se reconnecter
          </Link>
        </div>
      );
    }
    if (error instanceof ApiError && error.status === 403) {
      return (
        <p className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-secondary-body text-neutral-800">
          Les coordonnées privées sont réservées aux comptes client et artisan.
        </p>
      );
    }
    if (error instanceof ApiError && error.status === 404) {
      return (
        <p className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-secondary-body text-neutral-800">
          Les coordonnées privées de ce professionnel ne sont pas disponibles.
        </p>
      );
    }
    return (
      <ErrorNotice message="Impossible de charger les coordonnées privées pour le moment." />
    );
  }

  const phoneHref = contact.phone
    ? contact.phone.replace(/[^\d+]/g, "")
    : null;

  return (
    <section
      aria-label="Coordonnées privées"
      className="space-y-3 rounded-xl border border-brand-cyan bg-[#66BFD4]/10 p-4"
    >
      <p className="text-h4 text-brand-primary">Coordonnées privées</p>
      {contact.phone ? (
        <p className="text-body text-brand-black">
          Téléphone :{" "}
          <a
            href={`tel:${phoneHref}`}
            className="font-medium text-brand-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            {contact.phone}
          </a>
        </p>
      ) : (
        <p className="text-secondary-body text-neutral-700">
          Aucun numéro de téléphone n’est renseigné.
        </p>
      )}
      {contact.whatsappUrl && (
        <a
          href={contact.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={PRIMARY_LINK_CLASSES}
        >
          Ouvrir WhatsApp
        </a>
      )}
      <p className="text-caption text-neutral-600">
        Ces coordonnées sont fournies par le professionnel et ne doivent pas
        être diffusées publiquement.
      </p>
    </section>
  );
}
