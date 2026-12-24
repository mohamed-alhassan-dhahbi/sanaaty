import Link from "next/link";
import { PRIMARY_LINK_CLASSES } from "@/components/ui/linkStyles";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-16 text-center sm:px-6 lg:px-8">
      <p className="text-accent text-brand-violet">Erreur 404</p>
      <h1 className="text-h1 text-brand-primary">Page introuvable</h1>
      <p className="text-body text-neutral-700">
        La page ou la fiche demandée n’existe pas, ou n’est plus publique.
      </p>
      <Link href="/" className={PRIMARY_LINK_CLASSES}>
        Retour à l’accueil
      </Link>
    </div>
  );
}
