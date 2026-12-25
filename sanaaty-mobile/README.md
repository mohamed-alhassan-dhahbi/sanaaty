# Sana3ty Mobile (Expo / React Native)

Application mobile Sana3ty (Expo SDK 58, Expo Router, React Native 0.88, React 19) couvrant les parcours critiques du marketplace avec les mêmes règles métier que le backend Spring Boot, qui reste la seule source de vérité.

## Prérequis

- Node.js 20+ (testé avec Node 24) et npm
- Backend Spring Boot accessible (`sanaaty-back-end`) avec PostgreSQL/PostGIS et migrations Flyway appliquées
- Service IA NestJS optionnel (`sanaaty-ai-service`) pour l'assistant ; l'application bascule automatiquement sur la recherche classique s'il est indisponible
- Pour un appareil physique : l'application Expo Go ou un development build ; la géolocalisation native nécessite un build avec `expo-location` (inclus dans Expo Go)

## Installation et démarrage

```bash
npm install
npx expo start          # menu interactif (i / a / w)
npx expo start --web    # aperçu navigateur (nécessite CORS_ALLOWED_ORIGINS)
```

### Variables d'environnement

| Variable | Défaut | Rôle |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | `http://localhost:8082` | URL publique du backend Spring Boot |
| `EXPO_PUBLIC_AI_SERVICE_URL` | `http://localhost:3001` | URL du service IA NestJS |

Sur un appareil physique, remplacez `localhost` par l'IP LAN de la machine :
`EXPO_PUBLIC_API_URL=http://192.168.1.20:8082 EXPO_PUBLIC_AI_SERVICE_URL=http://192.168.1.20:3001 npx expo start`.
N'exposez jamais de secret (`INTERNAL_SERVICE_API_KEY`, clé Gemini, `JWT_SECRET`) dans une variable `EXPO_PUBLIC_*`.

### Aperçu web et CORS

L'aperçu web Expo (`npx expo start --web`) tourne par défaut sur `http://localhost:8081` et appelle directement le backend et le service IA. Les origines CORS sont **désactivées par défaut** :

- Backend : `CORS_ALLOWED_ORIGINS=http://localhost:8081` (séparées par des virgules)
- Service IA : `CORS_ALLOWED_ORIGINS=http://localhost:8081`

Sans cette variable, l'aperçu web reçoit des erreurs CORS ; les applications natives ne sont pas concernées.

## Parcours couverts (parité mobile)

| Parcours | Routes |
|---|---|
| Accueil / découverte | `/(tabs)` |
| Marketplace (recherche, filtres, proximité, pagination) | `/(tabs)/marketplace` |
| Artisans (recherche, ville, proximité, pagination) | `/(tabs)/artisans` |
| Boutiques (recherche, ville, proximité, pagination) | `/boutiques` |
| Services (métiers et spécialités) | `/services` |
| Assistant IA (avec repli recherche classique) | `/(tabs)/assistant` |
| Fiche produit | `/produits/[productId]` |
| Fiche artisan (contact + demande de service) | `/artisans/[artisanId]` |
| Fiche boutique (infos + annonces) | `/boutiques/[shopId]` |
| Connexion / inscription client et artisan / OTP / mot de passe oublié | `/connexion` |
| Espace personnel | `/(tabs)/espace` |
| Profil (édition, vérification e-mail, désactivation, déconnexion) | `/espace/profil` |
| Mes favoris | `/espace/favoris` |
| Mes demandes de service (client et artisan, actions) | `/espace/demandes` |

### Géolocalisation et consentement

- La position est strictement **optionnelle**. `ProximityPanel` explique l'usage (rayon approximatif, aucune coordonnée précise envoyée) avant de demander la permission système/navigateur.
- En cas de refus, d'indisponibilité ou d'échec, la saisie manuelle d'une ville reste disponible et aucune requête de position n'est bloquée.
- Les coordonnées sont arrondies à 3 décimales (~100 m) avant tout envoi (`approximateCoordinates`), jamais journalisées, jamais placées dans l'URL, et le rayon est borné (0,5 à 200 km, défaut 10 km).
- Seules les coordonnées **approximatives** et le rayon sont transmis aux endpoints publics de découverte ; les coordonnées précises ne sont jamais envoyées aux professionnels.
- La distance n'est affichée que si le backend la renvoie ; les listes proposent d'élargir le rayon quand aucun résultat n'est trouvé.

### Confidentialité et session

- Les coordonnées privées (téléphone, e-mail, adresse, WhatsApp) ne sont jamais incluses dans les réponses publiques. Elles sont chargées uniquement en session authentifiée via les endpoints `/contact`, sans cache (`cache: 'no-store'`) et sans journalisation.
- **Natif (iOS/Android)** : le jeton JWT et le profil sont stockés chiffrés via `expo-secure-store` (`WHEN_UNLOCKED_THIS_DEVICE_ONLY`).
- **Web (aperçu Expo)** : la session reste **en mémoire uniquement** (`volatileSession`), jamais dans `localStorage`, `sessionStorage` ou un cookie accessible au JS. Elle est perdue au rechargement, ce qui est attendu pour cet aperçu de développement.
- Le paramètre `next` est assaini (`sanitizeNextPath`) : seuls les chemins internes sont acceptés.
- Les erreurs API sont affichées en français, sans détail technique ; les permissions restent vérifiées côté serveur.

## Limites connues

- **Gestion vendeur** (boutique, annonces, photos, campagnes) : non incluse dans l'application mobile, disponible uniquement sur le web (`sanaaty-front-end`).
- **Outils d'administration** (utilisateurs, contenus, signalements, campagnes, journal) : web uniquement.
- **Profil artisan avancé** (métier, spécialités, services, zones, horaires, coordonnées) : édition web uniquement ; le mobile permet la consultation de la fiche et l'édition du profil de base.
- L'inscription artisan mobile crée le compte avec les champs de base ; le complément du profil artisan se fait sur le web.
- La session JWT expire après 15 minutes sans refresh token ; l'application invite à se reconnecter.
- Le changement de téléphone invalide le jeton courant côté backend : l'application affiche un bouton « Se reconnecter ».
- Les tests automatisés côté mobile portent sur les utilitaires critiques (validation, contrat assistant, règles de demandes) et non sur un rendu E2E complet (prévu en T9.8).
- Le service IA n'est pas inclus dans `infrastructure/docker-compose.yml` avant T10.3.

## Qualité et tests

```bash
npx tsc --noEmit    # vérification TypeScript
npx expo lint       # ESLint
npm test            # tests unitaires (node:test + tsx)
npx expo-doctor     # compatibilité SDK / dépendances
```

## Structure

- `src/app/` : routes Expo Router (écrans uniquement)
- `src/components/` : composants UI, catalogue, espace personnel
- `src/lib/` : API, types, libellés, validation, session, assistant, règles de demandes
- `src/providers/`, `src/hooks/` : session et garde des routes protégées
- `tests/` : tests unitaires Node (`validation`, `serviceRequests`, `assistant`)

La configuration native (`expo-location`, `expo-secure-store`, splash, icônes) est déclarée dans `app.json` (Continuous Native Generation : ne pas éditer `ios/` ou `android/` à la main).
