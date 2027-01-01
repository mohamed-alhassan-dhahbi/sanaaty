import React from "react";

interface Sana3tyLogoProps {
  variant?: "light" | "dark" | "violet";
  symbolOnly?: boolean;
  withClearSpace?: boolean;
  className?: string;
}

/**
 * Logo officiel Sana3ty (respecte les règles de la charte :
 * - zone de protection 20px via withClearSpace
 * - largeur min 120px (complet) ou 32px (symbole seul)
 * - aucun dégradé non spécifié, aucune ombre ni déformation)
 */
export function Sana3tyLogo({
  variant = "light",
  symbolOnly = false,
  withClearSpace = false,
  className = "",
}: Sana3tyLogoProps) {
  const src =
    variant === "dark"
      ? symbolOnly
        ? "/brand/sanaaty-icon-cyan.png"
        : "/brand/sanaaty-logo-dark.png"
      : variant === "violet" && symbolOnly
        ? "/brand/sanaaty-icon-violet.png"
        : symbolOnly
          ? "/brand/sanaaty-icon.png"
          : "/brand/sanaaty-logo.png";

  return (
    <span
      className={`inline-flex items-center select-none ${
        withClearSpace ? "p-5" : ""
      } ${className}`}
      style={{ minWidth: symbolOnly ? 32 : 120 }}
    >
      <img
        src={src}
        alt="Sana3ty"
        className={
          symbolOnly
            ? "h-8 w-8 shrink-0 object-contain"
            : "h-8 w-auto shrink-0 object-contain"
        }
      />
    </span>
  );
}
