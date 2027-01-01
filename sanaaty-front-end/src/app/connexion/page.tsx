import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { apiGet } from "@/lib/api";
import { readSession, sanitizeNextPath } from "@/lib/session";
import type { Trade } from "@/lib/types";

export const metadata: Metadata = {
  title: "Connexion — Sana3ty",
};

interface ConnexionPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export default async function ConnexionPage({ searchParams }: ConnexionPageProps) {
  const raw = await searchParams;
  const nextPath = sanitizeNextPath(raw.next);

  const session = await readSession();
  if (session) {
    const valid = await apiGet<unknown>("/api/users/me", {}, session.token)
      .then(() => true)
      .catch(() => false);
    if (valid) {
      redirect(nextPath);
    }
  }

  const trades = await apiGet<Trade[]>("/api/trades").catch((): Trade[] => []);

  return (
    <section className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-h1 text-brand-primary">Connexion</h1>
        <p className="text-body text-neutral-700">
          Connectez-vous pour contacter un professionnel, enregistrer vos
          favoris ou gérer votre activité sur Sana3ty.
        </p>
      </header>
      <AuthPanel nextPath={nextPath} trades={trades} />
    </section>
  );
}
