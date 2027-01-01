import Link from "next/link";
import { Sana3tyLogo } from "@/components/brand/Sana3tyLogo";
import { FooterContactForm } from "@/components/layout/FooterContactForm";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto bg-brand-primary text-brand-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3">
            <Sana3tyLogo variant="dark" />
            <p className="text-secondary-body text-white/80">
              Plateforme tunisienne reliant clients, artisans qualifiés et
              boutiques locales.
            </p>
          </div>

          <div>
            <h2 className="text-h4 mb-3 text-brand-cyan">Découvrir</h2>
            <ul className="space-y-2 text-secondary-body text-white/85">
              <li>
                <Link href="/services" className="hover:text-brand-cyan">
                  Services
                </Link>
              </li>
              <li>
                <Link href="/artisans" className="hover:text-brand-cyan">
                  Artisans
                </Link>
              </li>
              <li>
                <Link href="/marketplace" className="hover:text-brand-cyan">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link href="/boutiques" className="hover:text-brand-cyan">
                  Boutiques
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-h4 mb-3 text-brand-cyan">Outils</h2>
            <ul className="space-y-2 text-secondary-body text-white/85">
              <li>
                <Link href="/assistant" className="hover:text-brand-cyan">
                  Assistant IA
                </Link>
              </li>
              <li>
                <Link href="/espace" className="hover:text-brand-cyan">
                  Espace personnel
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-h4 mb-3 text-brand-cyan">Confiance</h2>
            <p className="text-secondary-body text-white/80">
              Les fiches publiques sont visibles librement. La connexion est
              requise uniquement pour accéder aux coordonnées privées ou publier.
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-white/15 pt-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <p className="text-caption text-white/75">
            © {currentYear} Sana3ty. Tous droits réservés.
          </p>
          <FooterContactForm />
        </div>
      </div>
    </footer>
  );
}
