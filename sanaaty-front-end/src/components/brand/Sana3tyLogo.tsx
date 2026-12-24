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
 *
 * Astuce : remplacez le SVG par Asset 9/10/12/13/14.svg dans /public/brand/.
 */
export function Sana3tyLogo({
  variant = "light",
  symbolOnly = false,
  withClearSpace = false,
  className = "",
}: Sana3tyLogoProps) {
  const symbolColor =
    variant === "dark"
      ? "#66BFD4"
      : variant === "violet"
        ? "#7C5CAD"
        : "#1B1464";
  const textColor = variant === "dark" ? "#FFFFFF" : "#000000";

  return (
    <span
      className={`inline-flex items-center select-none ${
        withClearSpace ? "p-5" : ""
      } ${className}`}
      style={{ minWidth: symbolOnly ? 32 : 120 }}
      role="img"
      aria-label="Sana3ty"
    >
      <svg
        width={symbolOnly ? 32 : 132}
        height={32}
        viewBox={symbolOnly ? "0 0 40 36" : "0 0 156 36"}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Symbole S distinctif (évoque clé & marteau) */}
        <path
          d="M31.5 6.5C28.5 3.5 23.5 2 18.5 2C10.5 2 4.5 6 4.5 11.2C4.5 16.5 9.8 18.8 18 19.6C23.5 20.1 26 21.1 26 23.8C26 26.6 22.8 28.4 17.8 28.4C13.5 28.4 10 27 7.8 24.5L3.8 28.8C7 32.3 12 34 17.8 34C27.2 34 33.5 29.8 33.5 23.4C33.5 17.4 28.2 14.9 19.6 14C14.3 13.5 11.8 12.6 11.8 10.6C11.8 8.7 14.2 7.2 18.5 7.2C22 7.2 25.1 8.2 27.5 10.3L31.5 6.5Z"
          fill={symbolColor}
        />
        {!symbolOnly && (
          <text
            x="40"
            y="26.5"
            fill={textColor}
            fontFamily="var(--font-poppins), Poppins, sans-serif"
            fontSize="26"
            fontWeight="700"
            letterSpacing="-0.5"
          >
            ana3ty
          </text>
        )}
      </svg>
    </span>
  );
}
