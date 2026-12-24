import type { Metadata } from "next";

import { AssistantSearchPanel } from "@/components/assistant/AssistantSearchPanel";

export const metadata: Metadata = {
  title: "Assistant IA — Sana3ty",
  description:
    "Décrivez votre besoin en langage naturel : l’assistant recherche des produits, boutiques, artisans et services réels Sana3ty.",
};

export default function AssistantPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-3">
        <p className="text-caption font-medium uppercase tracking-wide text-brand-violet">
          Assistant intelligent
        </p>
        <h1 className="text-h1 text-brand-primary">Assistant IA</h1>
        <p className="text-body text-neutral-700">
          Décrivez votre besoin en langage naturel : l’assistant recherche des résultats réels
          Sana3ty (produits, boutiques, artisans et services).
        </p>
        <p className="text-caption text-neutral-600">
          Les résultats proviennent uniquement des données publiques Sana3ty. En cas
          d’indisponibilité de l’IA, une recherche classique prend automatiquement le relais.
        </p>
      </header>
      <AssistantSearchPanel />
    </div>
  );
}
