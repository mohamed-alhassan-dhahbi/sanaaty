import Link from "next/link";
import { Badge } from "@/components/ui/Badge";

const QUICK_CATEGORIES = [
  {
    href: "/services",
    title: "Services",
    description: "Plomberie, électricité, menuiserie, réparation et installation.",
    accent: "bg-brand-primary text-brand-white",
    cta: "Explorer les services",
  },
  {
    href: "/artisans",
    title: "Artisans",
    description: "Professionnels proches de chez vous, avec statut vérifié clair.",
    accent: "bg-brand-cyan text-brand-black",
    cta: "Trouver un artisan",
  },
  {
    href: "/marketplace",
    title: "Marketplace",
    description: "Produits neufs et d'occasion publiés par des vendeurs locaux.",
    accent: "bg-brand-primary text-brand-white",
    cta: "Voir le catalogue",
  },
  {
    href: "/boutiques",
    title: "Boutiques",
    description: "Découvrez les pages boutique et catalogues de proximité.",
    accent: "bg-brand-violet text-brand-white",
    cta: "Parcourir les boutiques",
  },
];

export default function HomePage() {
  return (
    <div className="bg-brand-white text-brand-black">
      {/* Hero */}
      <section className="bg-brand-primary text-brand-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <Badge variant="sponsored">Sana3ty V1 • Tunisie</Badge>
            <h1 className="text-h1 sm:text-[40px] sm:leading-tight text-brand-white">
              Trouvez un artisan qualifié, un service ou un produit près de chez
              vous.
            </h1>
            <p className="text-body text-white/85">
              Consultez librement les fiches publiques. Connectez-vous uniquement
              pour contacter un professionnel, enregistrer vos favoris ou
              publier une annonce.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/marketplace"
                className="inline-flex min-h-12 items-center justify-center rounded-lg bg-brand-cyan px-6 text-base font-medium text-brand-black transition-colors hover:bg-[#53aec4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Explorer le Marketplace
              </Link>
              <Link
                href="/assistant"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-brand-violet px-6 text-base font-medium text-brand-white transition-colors hover:bg-[#674a96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-cyan"
              >
                <span aria-hidden="true">✦</span>
                Essayer l’Assistant IA
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Main Navigation Cards */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 space-y-2">
          <h2 className="text-h2 text-brand-primary">Accès rapide</h2>
          <p className="text-secondary-body text-neutral-700">
            Une navigation claire entre les services locaux, les professionnels
            et le catalogue produits.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_CATEGORIES.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex flex-col justify-between rounded-xl border border-neutral-200 bg-brand-white p-6 transition-colors hover:border-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <div className="space-y-3">
                <span
                  className={`inline-block rounded-lg px-3 py-1 text-caption font-semibold ${item.accent}`}
                >
                  {item.title}
                </span>
                <h3 className="text-h3 text-brand-primary">{item.title}</h3>
                <p className="text-secondary-body text-neutral-700">
                  {item.description}
                </p>
              </div>
              <span className="mt-6 text-sm font-medium text-brand-primary group-hover:underline">
                {item.cta} →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Assistant IA Callout */}
      <section className="border-y border-neutral-200 bg-[#1B1464]/[0.03]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center lg:px-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-accent text-brand-violet">Assistant intelligent</p>
            <h2 className="text-h2 text-brand-primary">
              Décrivez votre besoin en langage naturel
            </h2>
            <p className="text-body text-neutral-800">
              Exemple : « Je cherche une perceuse occasion à moins de 250 DT à
              Tunis ». L’assistant interprète la demande et affiche uniquement
              des résultats réels Sana3ty.
            </p>
          </div>
          <Link
            href="/assistant"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand-violet px-6 text-base font-medium text-brand-white transition-colors hover:bg-[#674a96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            <span aria-hidden="true">✦</span>
            Ouvrir l’Assistant IA
          </Link>
        </div>
      </section>

      {/* Trust Principles */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-h2 mb-6 text-brand-primary">Confiance & clarté</h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="rounded-xl border border-neutral-200 p-6 space-y-2">
            <Badge variant="verified">Vérifié</Badge>
            <h3 className="text-h3 text-brand-black">Profils transparents</h3>
            <p className="text-secondary-body text-neutral-700">
              Le statut de vérification et la disponibilité réelle sont toujours
              clairement indiqués.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 p-6 space-y-2">
            <Badge variant="sponsored">Sponsorisé</Badge>
            <h3 className="text-h3 text-brand-black">
              Publicité clairement identifiée
            </h3>
            <p className="text-secondary-body text-neutral-700">
              Les campagnes sponsorisées portent toujours une étiquette visible
              et se distinguent des résultats organiques.
            </p>
          </div>
          <div className="rounded-xl border border-neutral-200 p-6 space-y-2">
            <Badge variant="inStock">Contacts protégés</Badge>
            <h3 className="text-h3 text-brand-black">Vie privée respectée</h3>
            <p className="text-secondary-body text-neutral-700">
              Aucun numéro privé n’est exposé aux visiteurs non connectés et la
              géolocalisation reste facultative.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
