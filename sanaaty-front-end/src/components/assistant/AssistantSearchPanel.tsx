"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";

import { ArtisanCard } from "@/components/catalog/ArtisanCard";
import { EmptyState } from "@/components/catalog/CatalogStates";
import { FIELD_CONTROL_CLASSES } from "@/components/catalog/FilterField";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ShopCard } from "@/components/catalog/ShopCard";
import { NoticeBox } from "@/components/espace/NoticeBox";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { SECONDARY_LINK_CLASSES } from "@/components/ui/linkStyles";
import { buildQuery } from "@/lib/api";
import {
  ASSISTANT_FALLBACK_REASON_LABELS,
  CLASSIC_FALLBACK_MESSAGE,
  NO_RESULTS_MESSAGE,
  OUT_OF_SCOPE_MESSAGE,
  isAssistantSearchResponse,
  type AssistantSearchResponse,
} from "@/lib/assistant";

const MAX_QUERY_LENGTH = 500;
const MAX_CITY_LENGTH = 100;

const EXAMPLES = [
  {
    label: "Perceuse d’occasion à Tunis",
    query: "Je cherche une perceuse d’occasion à moins de 250 DT à Tunis",
    city: "Tunis",
  },
  {
    label: "Plombier à Sfax",
    query: "Je cherche un plombier à Sfax",
    city: "Sfax",
  },
  {
    label: "Tapis artisanal",
    query: "Je cherche un tapis artisanal",
    city: "",
  },
] as const;

function ResultSection({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  if (count === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <h2 className="text-h3 text-brand-primary">
        {title}{" "}
        <span className="text-secondary-body font-normal text-neutral-600">({count})</span>
      </h2>
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>
    </section>
  );
}

export function AssistantSearchPanel() {
  const [query, setQuery] = useState("");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<AssistantSearchResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchedQuery, setSearchedQuery] = useState("");
  const [searchedCity, setSearchedCity] = useState("");
  const queryRef = useRef<HTMLTextAreaElement | null>(null);

  async function performSearch(rawQuery: string, rawCity: string) {
    const trimmedQuery = rawQuery.trim();
    const trimmedCity = rawCity.trim();

    if (trimmedQuery.length === 0) {
      setError("Décrivez votre recherche en quelques mots.");
      setResponse(null);
      queryRef.current?.focus();
      return;
    }
    if (trimmedQuery.length > MAX_QUERY_LENGTH) {
      setError(`Votre demande ne doit pas dépasser ${MAX_QUERY_LENGTH} caractères.`);
      setResponse(null);
      queryRef.current?.focus();
      return;
    }
    if (trimmedCity.length > MAX_CITY_LENGTH) {
      setError(`La ville ne doit pas dépasser ${MAX_CITY_LENGTH} caractères.`);
      setResponse(null);
      return;
    }

    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await fetch("/api/assistant/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: trimmedQuery,
          ...(trimmedCity ? { city: trimmedCity } : {}),
        }),
      });

      let payload: unknown = null;
      try {
        payload = await res.json();
      } catch {
        payload = null;
      }

      if (!res.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          typeof (payload as { message?: unknown }).message === "string"
            ? (payload as { message: string }).message
            : "La recherche n’a pas pu aboutir. Réessayez plus tard.";
        setError(message);
        return;
      }

      if (!isAssistantSearchResponse(payload)) {
        setError("L’assistant a renvoyé une réponse inattendue. Réessayez plus tard.");
        return;
      }

      setResponse(payload);
      setSearchedQuery(trimmedQuery);
      setSearchedCity(trimmedCity);
    } catch {
      setError("L’assistant est momentanément injoignable. Réessayez plus tard.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void performSearch(query, city);
  }

  function handleExample(exampleQuery: string, exampleCity: string) {
    setQuery(exampleQuery);
    setCity(exampleCity);
    void performSearch(exampleQuery, exampleCity);
  }

  const clarificationQuestion =
    response?.intent === "ASK_CLARIFICATION"
      ? response.clarificationQuestion ??
        "Pouvez-vous préciser votre recherche (produit, service, ville ou budget) ?"
      : null;
  const outOfScopeMessage =
    response?.intent === "OUT_OF_SCOPE"
      ? response.message ?? OUT_OF_SCOPE_MESSAGE
      : null;

  const products = response?.products ?? [];
  const shops = response?.shops ?? [];
  const artisans = response?.artisans ?? [];
  const services = response?.services ?? [];
  const totalResults =
    products.length + shops.length + artisans.length + services.length;

  const fallbackReasonLabel =
    response?.fallbackReason ? ASSISTANT_FALLBACK_REASON_LABELS[response.fallbackReason] : null;
  const degradedMessage = response?.degraded
    ? `${response.message ?? CLASSIC_FALLBACK_MESSAGE}${
        fallbackReasonLabel ? ` Cause : ${fallbackReasonLabel}.` : ""
      }`
    : null;

  const classicQuery = buildQuery({
    keyword: searchedQuery,
    ...(searchedCity ? { city: searchedCity } : {}),
  });

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm"
        noValidate
      >
        <div className="space-y-2">
          <label
            htmlFor="assistant-query"
            className="block text-secondary-body font-medium text-brand-black"
          >
            Que recherchez-vous ?
          </label>
          <textarea
            id="assistant-query"
            ref={queryRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            maxLength={MAX_QUERY_LENGTH}
            rows={3}
            placeholder="Ex. : Je cherche un plombier à Sfax ou une perceuse d’occasion à Tunis"
            className={`${FIELD_CONTROL_CLASSES} min-h-24 resize-y`}
            disabled={loading}
          />
          <p className="text-caption text-neutral-600">
            Décrivez librement votre besoin : l’assistant affiche uniquement des résultats réels
            Sana3ty.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="space-y-2">
            <label
              htmlFor="assistant-city"
              className="block text-secondary-body font-medium text-brand-black"
            >
              Ville (optionnel)
            </label>
            <input
              id="assistant-city"
              type="text"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              maxLength={MAX_CITY_LENGTH}
              placeholder="Ex. : Tunis, Sfax, Sousse"
              className={FIELD_CONTROL_CLASSES}
              disabled={loading}
            />
          </div>
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? "Recherche en cours…" : "Lancer la recherche"}
          </Button>
        </div>
      </form>

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-secondary-body text-neutral-700"
        >
          L’assistant analyse votre demande et recherche les résultats réels…
        </div>
      ) : null}

      {error ? <NoticeBox notice={{ kind: "error", message: error }} /> : null}

      {!response && !loading && !error ? (
        <div className="space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
          <p className="text-secondary-body font-medium text-brand-black">
            Exemples de demandes
          </p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example.label}
                type="button"
                onClick={() => handleExample(example.query, example.city)}
                className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-caption font-medium text-brand-primary transition-colors hover:border-brand-violet hover:text-brand-violet focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet"
              >
                {example.label}
              </button>
            ))}
          </div>
          <p className="text-caption text-neutral-600">
            L’assistant interprète votre demande puis interroge les produits, boutiques, artisans
            et services Sana3ty. Il n’invente aucune annonce et ne transmet aucune donnée privée.
          </p>
        </div>
      ) : null}

      {response ? (
        <div className="space-y-6">
          {degradedMessage ? (
            <NoticeBox notice={{ kind: "info", message: degradedMessage }} />
          ) : null}

          {clarificationQuestion ? (
            <div className="space-y-4 rounded-2xl border border-brand-violet/40 bg-brand-violet/5 p-5">
              <p className="text-caption font-medium uppercase tracking-wide text-brand-violet">
                Précision nécessaire
              </p>
              <p className="text-h4 text-brand-primary">{clarificationQuestion}</p>
              <p className="text-secondary-body text-neutral-700">
                Ajoutez un produit, un service, une ville ou un budget pour obtenir des résultats
                réels.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => queryRef.current?.focus()}
              >
                Préciser ma demande
              </Button>
            </div>
          ) : null}

          {outOfScopeMessage ? (
            <div
              role="status"
              className="space-y-4 rounded-2xl border border-neutral-300 bg-neutral-50 p-5"
            >
              <p className="text-secondary-body text-neutral-800">{outOfScopeMessage}</p>
              <div className="flex flex-wrap gap-4">
                <Link href="/marketplace" className={SECONDARY_LINK_CLASSES}>
                  Explorer le marketplace
                </Link>
                <Link href="/boutiques" className={SECONDARY_LINK_CLASSES}>
                  Explorer les boutiques
                </Link>
                <Link href="/artisans" className={SECONDARY_LINK_CLASSES}>
                  Explorer les artisans
                </Link>
                <Link href="/services" className={SECONDARY_LINK_CLASSES}>
                  Voir les métiers et services
                </Link>
              </div>
            </div>
          ) : null}

          {!clarificationQuestion && !outOfScopeMessage ? (
            totalResults === 0 ? (
              <EmptyState
                title="Aucun résultat trouvé"
                description={
                  response.degraded ? NO_RESULTS_MESSAGE : response.message ?? NO_RESULTS_MESSAGE
                }
              >
                <div className="flex flex-wrap justify-center gap-4">
                  <Link
                    href={`/marketplace${classicQuery}`}
                    className={SECONDARY_LINK_CLASSES}
                  >
                    Rechercher dans le marketplace
                  </Link>
                  <Link
                    href={`/artisans${classicQuery}`}
                    className={SECONDARY_LINK_CLASSES}
                  >
                    Rechercher dans les artisans
                  </Link>
                  <Link
                    href={`/boutiques${classicQuery}`}
                    className={SECONDARY_LINK_CLASSES}
                  >
                    Rechercher dans les boutiques
                  </Link>
                </div>
              </EmptyState>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-secondary-body text-neutral-700">
                    Résultats réels pour « {searchedQuery} »
                    {searchedCity ? ` à ${searchedCity}` : ""} :{" "}
                    <span className="font-medium text-brand-black">{totalResults}</span>{" "}
                    {totalResults > 1 ? "résultats" : "résultat"}.
                  </p>
                  {products.length > 0 ? (
                    <Badge variant="neutral">Produits : {products.length}</Badge>
                  ) : null}
                  {shops.length > 0 ? (
                    <Badge variant="neutral">Boutiques : {shops.length}</Badge>
                  ) : null}
                  {artisans.length > 0 ? (
                    <Badge variant="neutral">Artisans : {artisans.length}</Badge>
                  ) : null}
                  {services.length > 0 ? (
                    <Badge variant="neutral">Services : {services.length}</Badge>
                  ) : null}
                </div>

                <ResultSection title="Produits" count={products.length}>
                  {products.map((product) => (
                    <li key={product.id} className="h-full">
                      <ProductCard product={product} />
                    </li>
                  ))}
                </ResultSection>
                {products.length > 0 ? (
                  <p>
                    <Link
                      href={`/marketplace${classicQuery}`}
                      className={SECONDARY_LINK_CLASSES}
                    >
                      Voir plus de produits dans le marketplace
                    </Link>
                  </p>
                ) : null}

                <ResultSection title="Boutiques" count={shops.length}>
                  {shops.map((shop) => (
                    <li key={shop.id} className="h-full">
                      <ShopCard shop={shop} />
                    </li>
                  ))}
                </ResultSection>
                {shops.length > 0 ? (
                  <p>
                    <Link
                      href={`/boutiques${classicQuery}`}
                      className={SECONDARY_LINK_CLASSES}
                    >
                      Voir plus de boutiques
                    </Link>
                  </p>
                ) : null}

                <ResultSection title="Artisans" count={artisans.length}>
                  {artisans.map((artisan) => (
                    <li key={artisan.id} className="h-full">
                      <ArtisanCard artisan={artisan} />
                    </li>
                  ))}
                </ResultSection>
                {artisans.length > 0 ? (
                  <p>
                    <Link
                      href={`/artisans${classicQuery}`}
                      className={SECONDARY_LINK_CLASSES}
                    >
                      Voir plus d’artisans
                    </Link>
                  </p>
                ) : null}

                <ResultSection title="Services et artisans correspondants" count={services.length}>
                  {services.map((service) => (
                    <li key={`service-${service.id}`} className="h-full">
                      <ArtisanCard artisan={service} />
                    </li>
                  ))}
                </ResultSection>
              </>
            )
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
