# Charte graphique officielle — Sana3ty

> Source : `charte graphique sanaaty.pdf` (8 pages) et pack `Sanaaty.zip` (SVG + polices Poppins).

## 1. Palette de couleurs

### Couleurs primaires
| Token | Nom | Hex | RGB | Usage |
|---|---|---|---|---|
| `--color-brand-primary` | Bleu | `#1B1464` | `27, 20, 100` | Confiance, professionnalisme ; symbole logo (fond clair), titres importants, boutons principaux, éléments d'accentuation |
| `--color-brand-black` | Noir | `#000000` | `0, 0, 0` | Texte du logo (fond clair), corps de texte principal |
| `--color-brand-white` | Blanc | `#FFFFFF` | `255, 255, 255` | Fonds principaux, textes sur couleurs sombres |

### Couleurs secondaires
| Token | Nom | Hex | RGB | Usage |
|---|---|---|---|---|
| `--color-brand-violet` | Violet | `#7C5CAD` | `124, 92, 173` | Accents visuels secondaires, badge **Sponsorisé**, mise en avant **Assistant IA** |
| `--color-brand-cyan` | Bleu Clair | `#66BFD4` | `102, 191, 212` | Éléments interactifs, surbrillances, symbole logo (fond sombre) |

## 2. Typographie — Poppins

Police officielle : **Poppins** (licence SIL OFL 1.1), chargée via `next/font/google`.

| Niveau | Taille | Graisse | Usage |
|---|---|---|---|
| **H1** | `32px` | Bold (`700`) | Titre principal de page |
| **H2** | `24px` | Semi-Bold (`600`) | Titres de sections |
| **H3** | `20px` | Semi-Bold (`600`) | Sous-sections, titres de cartes |
| **H4** | `18px` | Medium (`500`) | Sous-titres |
| **Corps** | `16px` | Regular (`400`) | Paragraphes et contenus principaux |
| **Texte secondaire** | `14px` | Light (`300`) | Descriptions courtes, métadonnées |
| **Accent** | `16px` | Medium Italic (`500 italic`) | Éléments mis en valeur |
| **Légendes & notes** | `12px` | Light (`300`) | Mentions, badges légers, aide formulaire |

## 3. Logo & règles d'utilisation

- **Zone de protection** : minimum **`20px`** libres tout autour du logo.
- **Largeurs minimales web** :
  - Version complète (`Sana3ty`) : **`120px`** minimum.
  - Symbole seul (`S` outils) : **`32px`** minimum.
- **Variantes** :
  - Fond clair : symbole `#1B1464` + texte `#000000`.
  - Fond sombre : symbole `#66BFD4` + texte `#FFFFFF`.
  - Variante accent : `#7C5CAD`.
- **À éviter** : déformation, rotation, dégradés non spécifiés, ombres/lueurs sur le logo, fonds à faible contraste.

> [!NOTE]
> Les fichiers vectoriels originaux (`Asset 9.svg`, `Asset 10.svg`, `Asset 12.svg`, `Asset 13.svg`, `Asset 14.svg`) peuvent être déposés dans `sanaaty-front-end/public/brand/` pour remplacer le tracé SVG temporaire dans `Sana3tyLogo.tsx`.

## 4. Navigation & accessibilité

### Architecture de navigation
- **En-tête (`Navbar`, sticky)** : logo → accueil, puis Services, Artisans, Marketplace, Boutiques, Assistant IA (mis en avant en violet), et à droite Connexion / Mon espace.
- **Mobile (< 768 px)** : menu repliable (bouton ≥ 44×44 px, `aria-expanded`, `aria-controls`) reprenant la même hiérarchie que le desktop.
- **Pied de page (`Footer`)** : Découvrir (Services, Artisans, Marketplace, Boutiques), Outils (Assistant IA, Espace personnel, Charte graphique), Confiance.
- L'état actif est déterminé par le préfixe de route (`usePathname`), avec fond + contraste (pas la couleur seule).

### Règles d'accessibilité
- Contrastes : texte blanc sur `#1B1464` et noir sur `#66BFD4` conformes WCAG AA ; cyan et violet réservés aux accents.
- Focus clavier visible (`focus-visible:ring-2`) sur tous les liens et boutons.
- Cibles tactiles ≥ 44 px sur mobile (`min-h-11`), boutons désactivés explicitement stylés.
- Libellés explicites : `aria-label` sur la navigation, le logo (`role="img"`) et le bouton du menu.
- Langue : `<html lang="fr">` ; hiérarchie de titres H1 → H3, un seul H1 par page.
- Statuts et badges toujours accompagnés de texte (pas d'information par la couleur seule).
- Formulaires courts, labels visibles, erreurs affichées à côté du champ (T9.3/T9.4).
