# Sana3ty — Frontend web (Next.js)

Frontend public de Sana3ty (App Router, React 19, Tailwind CSS v4, TypeScript).
Les pages publiques sont rendues côté serveur et interrogent l'API Spring Boot
sans exposer de secrets ni de coordonnées privées au navigateur. La session
authentifiée est conservée dans un cookie `httpOnly` géré par des Route
Handlers Next.js.

## Prérequis

- Node.js 22+
- API Spring Boot démarrée (`sanaaty-back-end/`, par défaut sur `http://localhost:8082` via Docker Compose, ou `8080` en exécution directe)

## Variables d'environnement

| Variable | Portée | Défaut | Rôle |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | navigateur + serveur | `http://localhost:8082` | Base publique de l'API (images produits) |
| `API_INTERNAL_URL` | serveur uniquement | valeur de `NEXT_PUBLIC_API_URL` | Base utilisée par le rendu serveur (ex. `http://backend:8080` en Docker) |
| `AI_SERVICE_URL` | serveur uniquement | `http://localhost:3001` | Base du service IA NestJS (`sanaaty-ai-service`), appelée uniquement par le Route Handler `/api/assistant/search` |

En Docker Compose (`infrastructure/docker-compose.yml`), `NEXT_PUBLIC_API_URL`
vaut `http://localhost:8082` (navigateur) et `API_INTERNAL_URL` vaut
`http://backend:8080` (réseau interne). Le service IA NestJS n'est pas encore
intégré à Docker Compose (T10.3) : le lancer séparément et définir
`AI_SERVICE_URL` côté serveur Next (`http://host.docker.internal:3001` si Next
tourne en conteneur).

## Commandes

```bash
npm install
npm run dev     # développement sur http://localhost:3000
npm run lint    # ESLint
npm run build   # build de production (output standalone)
npm run start   # serveur de production
```

## Routes

### Pages

| Route | Source API |
|---|---|
| `/` | page d'accueil (liens vers les sections) |
| `/services` | `GET /api/trades`, `GET /api/trades/{id}/specialties` |
| `/artisans` | `GET /api/artisans`, `GET /api/trades` |
| `/artisans/[artisanId]` | `GET /api/artisans/{id}`, `GET /api/artisans/{id}/contact` si connecté |
| `/marketplace` | `GET /api/products`, `GET /api/product-categories` |
| `/produits/[productId]` | `GET /api/products/{id}`, `GET /api/products/{id}/contact` si connecté |
| `/boutiques` | `GET /api/shops` |
| `/boutiques/[shopId]` | `GET /api/shops/{id}`, `GET /api/products?shopId=…`, `GET /api/shops/{id}/contact` si connecté |
| `/assistant` | `POST /api/assistant/search` (proxy vers le service IA, puis recherche classique publique en secours) |
| `/connexion` | formulaires de connexion, inscription client/artisan, vérification e-mail, mot de passe oublié |
| `/espace` | tableau de bord de l'espace personnel (redirige vers `/connexion?next=%2Fespace` si non connecté) ; onglets selon le rôle |
| `/espace/profil` | `GET/PATCH /api/users/me`, `PATCH /api/users/me/deactivate`, vérification d'e-mail ; pour un artisan : `GET/PUT /api/artisans/me/profile`, `GET /api/trades` |
| `/espace/favoris` | `GET /api/favorites`, résolution publique des cibles (`GET /api/products|shops|artisans/{id}`) |
| `/espace/demandes` | client : `GET /api/service-requests/me`, `PATCH /api/service-requests/{id}/cancel` ; artisan : `GET /api/artisans/me/service-requests`, actions `accept/refuse/close/cancel` |
| `/espace/boutique` | `GET/PUT /api/shops/me` |
| `/espace/annonces` | `GET /api/products/me`, actions `pause/reactivate/mark-sold` |
| `/espace/annonces/nouvelle` | `POST /api/products` (multipart `product` + `photos`), `GET /api/product-categories` |
| `/espace/annonces/[productId]` | `PUT /api/products/{id}`, `POST/DELETE /api/products/{id}/photos` |
| `/espace/campagnes` | `GET/POST /api/campaigns`, `PATCH /api/campaigns/{id}/submit` |
| `/espace/admin/utilisateurs` | admin : `GET /api/admin/customers|artisans`, `PATCH /api/admin/customers/{id}/status`, `PATCH /api/admin/artisans/{id}/status|verification-status` |
| `/espace/admin/contenus` | admin : `GET /api/admin/products|shops`, `PATCH /api/admin/products|shops/{id}/(hide|restore)`, `PATCH /api/admin/shops/{id}/verification-status` |
| `/espace/admin/signalements` | admin : `GET /api/admin/reports`, `PATCH /api/admin/reports/{id}/status` |
| `/espace/admin/campagnes` | admin : `GET /api/admin/campaigns`, `PATCH /api/admin/campaigns/{id}/(approve|suspend|end)`, `POST /api/admin/campaigns/expire` |
| `/espace/admin/journal` | admin : `GET /api/admin/audit-logs` |
| `/design-system` | référence visuelle de la charte |

Le tableau de bord `/espace` pour un `ADMIN` charge `GET /api/admin/dashboard` et
affiche les statistiques comptes/contenus/signalements avec des liens vers les
pages d'administration. Les pages `/espace/admin/*` sont réservées au rôle
`ADMIN` (redirection vers `/connexion?next=…` si visiteur, vers `/espace` pour un
autre rôle), avec filtres et pagination côté serveur ; les détails privés
(e-mails, téléphones des comptes) ne sont rendus que pour un administrateur.

Les onglets Boutique, Annonces et Campagnes (ainsi que Favoris et Demandes) sont
réservés aux rôles `CUSTOMER` et `ARTISAN` ; un `ADMIN` est redirigé vers
`/espace`. Les pages publiques `/produits/[productId]`, `/artisans/[artisanId]`
et `/boutiques/[shopId]` exposent un bouton « Ajouter aux favoris » (lien de
connexion pour un visiteur) et la fiche artisan propose le formulaire « Demander
un service » aux comptes client connectés.

### Route Handlers

| Route | Rôle |
|---|---|
| `POST /api/auth/login` | Proxy `POST /api/auth/login` ; positionne le cookie `httpOnly` `sanaaty_session` et renvoie uniquement le profil utilisateur |
| `POST /api/auth/[register/customer\|register/artisan\|email/verify\|email/resend\|password/forgot\|password/reset]` | Proxy des autres actions `/api/auth/*` avec messages d'erreur génériques |
| `GET /api/session` | Vérifie le jeton auprès de `GET /api/users/me` et renvoie le profil connecté (sinon `401`) |
| `DELETE /api/session` | Déconnexion (efface le cookie) |
| `GET\|POST\|PUT\|PATCH\|DELETE /api/espace/[...path]` | Proxy des actions de l'espace personnel et d'administration vers `/api/{path}` avec liste blanche de routes (méthode + motif), jeton lu dans le cookie `httpOnly`, relais `multipart/form-data` et JSON, messages d'erreur en français (jamais de détail technique backend), mise à jour du nom dans le cookie après `PATCH /api/users/me`, effacement du cookie sur `401` ; les routes `admin/*` restent protégées par le contrôle de rôle `ADMIN` côté backend |
| `POST /api/assistant/search` | Valide `query` (non vide, ≤ 500 caractères) et `city` (≤ 100) puis appelle `${AI_SERVICE_URL}/api/assistant/search` (timeout 10 s) ; relaie les réponses `AI_ORCHESTRATED` (résultats réels, clarification, hors périmètre, aucun résultat) ; si le service IA répond `400`, renvoie un message français générique ; en cas de `429`, `5xx`, timeout, panne réseau ou réponse invalide, bascule sur la recherche classique publique `GET /api/products` + `GET /api/artisans` (mot-clé tronqué à 100 caractères, ville, 20 résultats max) et renvoie `mode: "CLASSIC_FALLBACK"`, `degraded: true` et `fallbackReason` ; `503` si la recherche classique échoue aussi ; réponses `no-store`, aucune clé interne ni Gemini exposée |

L'écran `/assistant` propose un formulaire libre (demande + ville optionnelle), des exemples,
puis affiche selon la réponse : la question de clarification, le message hors périmètre avec
liens vers les sections, un état vide avec liens vers la recherche classique, ou les résultats
réels groupés (`ProductCard`, `ShopCard`, `ArtisanCard`) avec filtres appliqués et lien
« voir plus » dans les pages publiques. En mode dégradé, une notice indique la cause du repli
et les résultats classiques restent affichés. Aucun jeton ni secret n'est manipulé par le
navigateur : le service IA et les clés `X-Internal-Service-Key` / `GEMINI_API_KEY` restent
côté serveur.

Le jeton JWT n'est jamais exposé au JavaScript navigateur. Le cookie est
`httpOnly`, `SameSite=Lax`, `Secure` en production, et expire avec le jeton
d'accès backend (15 minutes, sans endpoint de rafraîchissement : une session
expirée invite à se reconnecter). Le paramètre `next` de `/connexion` est validé
côté serveur (chemin interne uniquement, `/connexion` exclu, sinon `/espace`).
Modifier son numéro de téléphone invalide la session côté backend : le profil
invite alors à se reconnecter. Modifier son e-mail renvoie un code de
vérification à 8 chiffres, saisi depuis l'onglet Profil (renvoi possible).

Les actions « Contacter » des fiches artisan/produit/boutique redirigent vers
`/connexion?next=…` pour un visiteur, puis ramènent automatiquement sur la fiche
après connexion ; les coordonnées privées sont alors récupérées côté serveur et
jamais incluses dans une réponse publique ou mise en cache. Les paramètres de
filtres sont validés côté serveur avant d'être transmis à l'API (identifiants
UUID, valeurs d'énumération, nombres positifs, pagination).
