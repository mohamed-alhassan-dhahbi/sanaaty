# Tests E2E Sana3ty

Suite Playwright qui valide les parcours critiques du web sur une stack réelle et isolée : Spring Boot + PostgreSQL/PostGIS + Mailpit + Next.js (build de production), plus une seconde instance Next.js pointant vers un backend volontairement injoignable.

## Prérequis

- Docker Desktop en cours d'exécution (images `postgis/postgis:16-3.5`, `axllent/mailpit:latest`, `maven:3.9-eclipse-temurin-21`).
- Node.js 20+ et un JDK 21+ disponible via `java` dans le `PATH`.
- Google Chrome installé (canal Playwright `chrome` par défaut). Sans Chrome, lancer avec `E2E_CHANNEL=default` après `npx playwright install chromium`.

## Lancer la suite

```bash
cd e2e
npm install
npm test
```

`npm test` exécute `scripts/run.mjs`, qui :

1. recrée les conteneurs E2E (`docker compose down -v` puis `up -d --wait`) sur des ports isolés ;
2. reconstruit le jar backend via Maven Docker (Java 21) s'il est absent ou plus ancien que `sanaaty-back-end/src/main` ou `pom.xml` ;
3. démarre le backend sur le port `18081` et seede les comptes/données via les API réelles, Mailpit et une insertion SQL admin (`scripts/seed.mjs`) ;
4. reconstruit le frontend Next.js s'il est absent ou périmé, puis démarre `next start` sur `3100` (backend réel, IA morte pour vérifier le repli classique) et `3102` (backend et IA injoignables) ;
5. lance Playwright avec `E2E_BASE_URL=http://localhost:3100` et `E2E_DOWN_BASE_URL=http://localhost:3102` ;
6. arrête les processus et supprime les conteneurs/volumes à la fin.

Sans `npm test`, `npm run test:only` lance Playwright seul contre une stack déjà démarrée, et `npm run seed` rejoue uniquement le seed.

## Options utiles

| Variable | Effet |
|---|---|
| `E2E_REBUILD_BACKEND=1` | Force la reconstruction du jar backend. |
| `E2E_REBUILD_FRONTEND=1` | Force la reconstruction du build Next.js. |
| `E2E_KEEP=1` | Conserve les conteneurs Docker à la fin (logs et inspection). |
| `E2E_CHANNEL=default` | Utilise le Chromium fourni par Playwright au lieu de Chrome local. |
| `JAVA_BIN=/chemin/java` | Utilise un binaire Java précis pour le backend. |

Les arguments passés après `npm test --` sont transmis à Playwright, par exemple :

```bash
npm test -- tests/auth-roles.spec.ts
npm test -- --grep "admin"
```

## Ports réservés

| Service | Port hôte |
|---|---|
| PostgreSQL/PostGIS E2E (`sanaaty-e2e-db`) | `55433` |
| Mailpit SMTP / UI (`sanaaty-e2e-mailpit`) | `18025` / `18080` |
| Backend Spring Boot | `18081` |
| Frontend Next.js normal | `3100` |
| Frontend Next.js backend indisponible | `3102` |

## Données de seed

Le seed est idempotent tant que la base n'est pas réinitialisée : il recrée une base neuve à chaque `npm test`. Les identifiants et identifiants techniques sont écrits dans `e2e/.seed.json` (ignoré par Git).

- Client : `client.e2e@sanaaty.test` / `+21620000101`
- Client sans activité : `empty.e2e@sanaaty.test` / `+21620000103`
- Artisan vérifié : `artisan.e2e@sanaaty.test` / `+21620000102`
- Admin : `admin.e2e@sanaaty.test` / `+21620000104`
- Mot de passe commun : `SanaatyTest123!`
- Données : métier/spécialité/catégorie E2E, artisan approuvé, boutique vérifiée, produit `Perceuse E2E`, favori client et demande `Installation E2E`.

L'admin n'ayant pas d'inscription publique, son compte est inséré dans `admins` avec le hash BCrypt d'un client vérifié.

## Scénarios couverts

- `tests/public-discovery.spec.ts` : navigation publique, filtres, fiches produit/artisan/boutique, services, assistant en repli classique, absence de contacts privés pour un visiteur.
- `tests/auth-roles.spec.ts` : redirections anonymes, identifiants invalides, rôles client/artisan/admin, cookie `httpOnly`, coordonnées privées authentifiées, favoris, demandes de service, transition d'une demande, confidentialité côté admin.
- `tests/session-expired.spec.ts` : cookie de session invalide, contact privé masqué avec message de reconnexion, redirection des espaces protégés, `/api/session` en `401` avec nettoyage du cookie, session valide conservée.
- `tests/api-down.spec.ts` : erreurs françaises génériques quand le backend est indisponible (listes, fiche produit, connexion, assistant).
- `tests/empty-lists.spec.ts` : recherches publiques sans résultat, espace client vide, listes admin vides.
- `tests/responsive.spec.ts` : viewport mobile `390×844`, menu mobile, absence de débordement horizontal sur les pages publiques et l'espace client.

## Dépannage

- Logs des processus : `e2e/.logs/{backend,frontend,frontend-down}.log`.
- Captures/traces en cas d'échec : `e2e/test-results/`.
- Le seed dépend de Mailpit pour lire les OTP ; vérifier `http://localhost:18080` si un compte n'est pas vérifié.
- Si un port est déjà utilisé, vérifier qu'aucun ancien processus E2E ni conteneur `sanaaty-e2e-*` ne tourne (`E2E_KEEP=1` permet de les inspecter avant de les arrêter).
