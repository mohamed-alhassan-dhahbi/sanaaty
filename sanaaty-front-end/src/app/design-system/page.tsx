import type { Metadata } from "next";
import { Sana3tyLogo } from "@/components/brand/Sana3tyLogo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Design System — Sana3ty",
};

const COLORS = [
  { name: "Bleu (Primaire)", hex: "#1B1464", rgb: "27, 20, 100", className: "bg-brand-primary text-white" },
  { name: "Noir (Primaire)", hex: "#000000", rgb: "0, 0, 0", className: "bg-brand-black text-white" },
  { name: "Blanc (Primaire)", hex: "#FFFFFF", rgb: "255, 255, 255", className: "bg-brand-white text-black border border-neutral-300" },
  { name: "Violet (Secondaire)", hex: "#7C5CAD", rgb: "124, 92, 173", className: "bg-brand-violet text-white" },
  { name: "Bleu Clair (Secondaire)", hex: "#66BFD4", rgb: "102, 191, 212", className: "bg-brand-cyan text-black" },
];

export default function DesignSystemPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-2 border-b border-neutral-200 pb-6">
        <p className="text-accent text-brand-violet">Brand Guidelines</p>
        <h1 className="text-h1 text-brand-primary">
          Design System — Sana3ty
        </h1>
        <p className="text-body text-neutral-700">
          Référentiel visuel officiel appliqué au frontend web Next.js.
        </p>
      </header>

      {/* Logos */}
      <section className="space-y-4">
        <h2 className="text-h2 text-brand-primary">Logo & variantes</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-brand-white p-6">
            <Sana3tyLogo variant="light" withClearSpace />
            <span className="text-caption text-neutral-600">
              Fond clair (#1B1464 + #000000) • Zone 20px
            </span>
          </div>
          <div className="flex flex-col items-center justify-center rounded-xl bg-brand-black p-6">
            <Sana3tyLogo variant="dark" withClearSpace />
            <span className="text-caption text-white/80">
              Fond sombre (#66BFD4 + #FFFFFF) • Zone 20px
            </span>
          </div>
          <div className="flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-brand-white p-6">
            <div className="flex items-center gap-6">
              <Sana3tyLogo variant="light" symbolOnly />
              <Sana3tyLogo variant="violet" symbolOnly />
              <Sana3tyLogo variant="dark" symbolOnly className="rounded-lg bg-brand-primary p-2" />
            </div>
            <span className="mt-4 text-caption text-neutral-600">
              Symbole seul (min. 32px)
            </span>
          </div>
        </div>
      </section>

      {/* Couleurs */}
      <section className="space-y-4">
        <h2 className="text-h2 text-brand-primary">Palette officielle</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {COLORS.map((color) => (
            <div
              key={color.hex}
              className="overflow-hidden rounded-xl border border-neutral-200"
            >
              <div className={`flex h-24 items-end p-3 font-semibold ${color.className}`}>
                {color.hex}
              </div>
              <div className="p-3 space-y-0.5">
                <p className="text-sm font-semibold">{color.name}</p>
                <p className="text-caption text-neutral-600">RGB: {color.rgb}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Typographie */}
      <section className="space-y-4">
        <h2 className="text-h2 text-brand-primary">Typographie — Poppins</h2>
        <div className="space-y-3 rounded-xl border border-neutral-200 p-6">
          <p className="text-h1 text-brand-primary">H1 — 32px Bold</p>
          <p className="text-h2 text-brand-primary">H2 — 24px Semi-Bold</p>
          <p className="text-h3 text-brand-black">H3 — 20px Semi-Bold</p>
          <p className="text-h4 text-brand-black">H4 — 18px Medium</p>
          <p className="text-body text-brand-black">
            Corps de texte — 16px Regular : lisibilité claire sur mobile et desktop.
          </p>
          <p className="text-secondary-body text-neutral-700">
            Texte secondaire — 14px Light : métadonnées et descriptions courtes.
          </p>
          <p className="text-accent text-brand-violet">
            Élément d’accent — Medium Italic.
          </p>
          <p className="text-caption text-neutral-600">
            Légendes et notes — 12px Light.
          </p>
        </div>
      </section>

      {/* Boutons & Badges */}
      <section className="space-y-4">
        <h2 className="text-h2 text-brand-primary">Boutons & badges</h2>
        <div className="space-y-6 rounded-xl border border-neutral-200 p-6">
          <div className="flex flex-wrap gap-3">
            <Button variant="primary">Action principale</Button>
            <Button variant="interactive">Élément interactif</Button>
            <Button variant="accent">Assistant IA</Button>
            <Button variant="outline">Secondaire</Button>
            <Button variant="ghost">Discret</Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="verified">Vérifié</Badge>
            <Badge variant="sponsored">Sponsorisé</Badge>
            <Badge variant="inStock">En stock</Badge>
            <Badge variant="lowStock">Stock faible</Badge>
            <Badge variant="onOrder">Sur commande</Badge>
            <Badge variant="outOfStock">Rupture</Badge>
            <Badge variant="sold">Vendu</Badge>
            <Badge variant="conditionNew">Neuf</Badge>
            <Badge variant="conditionUsed">Occasion</Badge>
          </div>
        </div>
      </section>
    </div>
  );
}
