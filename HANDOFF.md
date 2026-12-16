# Guide de transmission (Handoff) — Sana3ty

> Mise à jour : 2026-12-16. Ce document résume les changements vérifiés et les points de reprise pour le binôme.

## Architecture et emplacement des modules

- Backend métier et source de vérité : `sanaaty-back-end/` (Spring Boot, Java 21).
- Migrations PostgreSQL : `sanaaty-back-end/src/main/resources/db/migration/`.
- Initialisation PostgreSQL/PostGIS : `infrastructure/db/init/` ; seul `01-postgis.sql` est monté par Docker Compose. `02-schema-metier.sql` est conservé comme référence historique, pas exécuté.
- Frontend web : `sanaaty-front-end/` (Next.js).
- Mobile : `sanaaty-mobile/` (Expo / React Native).
- NestJS reste réservé à l'orchestration IA et ne modifie pas les tables métier.

## Travail vérifié

- **T1.2 — Migrations versionnées : terminée.**
  - Flyway est intégré via `spring-boot-starter-flyway` et le module PostgreSQL.
  - `V1__initial_schema.sql` contient le schéma actuellement défini.
  - `V2__rename_password_hash_column.sql` renomme la colonne du mot de passe pour employer un identifiant SQL valide, sans réécrire V1.
  - Les tests vérifient une base vide et le baseline d'une base existante avec conservation des données.
- **T1.3 — Entités, repositories et DTO : terminée.**
  - `User` reste un `@MappedSuperclass`; `Customer`, `Artisan` et `Admin` correspondent à leurs tables.
  - Les éléments d'authentification restent sous `auth/`; comptes et profils utilisateur restent sous `users/`.
  - La boutique est isolée sous `shops/` avec ses sous-dossiers `entity/`, `enums/`, `repository/` et `dto/response/`.
  - `ArtisanPublicResponse` et `ShopPublicResponse` n'incluent ni téléphone, ni e-mail, ni adresse privée. Les DTO privés sont séparés ; aucun ne contient le hash du mot de passe.
- Les fichiers `CustomerResponse` et `ArtisanResponse` non référencés ont été remplacés par des DTO explicitement nommés public/privé.
- **T2.3 — Vérification e-mail et récupération du mot de passe : terminée.**
  - L'inscription client/artisan crée un compte non vérifié, envoie un OTP à 8 chiffres et répond HTTP `202` sans JWT.
  - `POST /api/auth/email/verify` valide l'adresse ; `POST /api/auth/email/resend` renvoie un code.
  - `POST /api/auth/password/forgot` et `POST /api/auth/password/reset` gèrent la récupération. Les requêtes utilisent `accountType` (`CUSTOMER`, `ARTISAN` ou `ADMIN`) et `email`; vérification/réinitialisation ajoutent `code`, et la réinitialisation ajoute `newPassword`.
  - Les comptes non vérifiés ne peuvent pas se connecter. Les réponses aux demandes d'envoi restent génériques pour limiter l'énumération des comptes.
  - OTP haché en base, valide 10 minutes, usage unique, 5 tentatives maximum et délai de renvoi de 60 secondes.
  - Les comptes préexistants sont migrés comme vérifiés pour éviter de les bloquer ; les nouveaux comptes doivent vérifier leur adresse.
  - Les variables SMTP sont dans `.env.example` et transmises par Docker Compose. Il faut configurer un serveur SMTP accessible depuis le conteneur backend ; aucun serveur SMTP réel n'est inclus.
- À la fin de T2.3, la suite backend comptait **14 tests, 0 échec**, incluant les flux d'authentification, OTP, sécurité de connexion, migrations et DTO publics.
- **T2.4 — Rôles et autorisations : terminée.**
  - Les comptes authentifiés reçoivent leurs autorités depuis Spring Security : `ROLE_CUSTOMER`, `ROLE_ARTISAN` ou `ROLE_ADMIN`. Un compte client qui possède une boutique reçoit aussi `ROLE_SELLER`; le rôle est lu depuis la base à chaque authentification JWT, pas depuis une valeur fournie par le client.
  - `POST` est obligatoire pour les routes publiques d'inscription, connexion, vérification e-mail et récupération. Toute autre route, y compris les futures routes `/api/auth/**`, exige une authentification.
  - Les contrôles `@PreAuthorize` sont activés avec `@EnableMethodSecurity`. Un visiteur reçoit `401`; un utilisateur authentifié sans le rôle requis reçoit `403`.
  - Les tests ciblés valident les règles de méthode, les refus visiteur/client, l'accès artisan/vendeur/admin et les autorités réelles du compte client.
  - Vérification finale avec `mvnw.cmd clean test` : **23 tests, 0 échec**, sur PostgreSQL 18 temporaire (Docker indisponible).
- **T2.5 — Profil personnel : terminée.**
  - `GET /api/users/me` renvoie le DTO privé du compte authentifié ; aucun identifiant de compte n'est accepté dans la route ou le corps.
  - `PATCH /api/users/me` accepte `firstName`, `lastName`, `phone`, `email` et, pour un artisan seulement, `experienceYears` et `description`. Le statut, les rôles, la vérification artisan et le hash du mot de passe ne sont pas modifiables depuis ce parcours.
  - Modifier l'e-mail le marque non vérifié et envoie un nouveau code à l'adresse choisie si le délai anti-renvoi OTP est écoulé ; sinon la mise à jour est refusée (`429`) et l'ancienne adresse reste inchangée. Après changement accepté, la connexion est bloquée jusqu'à vérification par `/api/auth/email/verify`.
  - Les changements d'e-mail et de téléphone sont vérifiés contre les autres comptes. Une collision répond `409`; un téléphone modifié invalide le JWT dont le sujet est l'ancien téléphone, donc l'utilisateur doit se reconnecter.
  - `PATCH /api/users/me/deactivate` met le compte en `INACTIVE`; les données sont conservées et les connexions suivantes sont refusées. Un admin ne peut pas désactiver son propre compte.
  - Pas de suppression physique : les clés étrangères relient des comptes à des boutiques, demandes, favoris, signalements et annonces ; une politique de conservation/effacement doit être définie avant toute suppression définitive.
  - La validation complète après T2.5 a réussi : **34 tests, 0 échec**, via `mvnw.cmd clean test` sur PostgreSQL 18 temporaire.
- **T2.6 — Tests d'authentification : terminée.**
  - Un mauvais mot de passe déclenche le refus d'authentification avant le chargement du compte et avant toute émission de JWT.
  - Un compte `SUSPENDED` est verrouillé par `CustomUserDetailsService` et ne peut pas s'authentifier.
  - Les tests d'autorisation couvrent déjà le refus d'un visiteur (401) et d'un client simple sur une ressource réservée (403). Un test MockMvc vérifie aussi le retour 401 pour un identifiant/mot de passe invalides.
  - Les tests unitaires ciblés `AuthServiceEmailFlowTest` et `CustomUserDetailsServiceTest` ont réussi (**11 tests, 0 échec**). La suite complète T3.2 a ensuite exécuté les tests MockMvc avec PostgreSQL 18 temporaire : **54 tests, 0 échec**.
- **T3.1 — Catalogue métiers et spécialités : terminée.**
  - Le modèle reste `Trade → Specialty`, aligné sur les tables `trades` et `specialties` de V1 ; aucun ajout de table ni migration n'est nécessaire. Les catégories produits restent dans le périmètre T4.2.
  - Lecture publique : `GET /api/trades` et `GET /api/trades/{tradeId}/specialties` ne renvoient que les éléments actifs ; une spécialité n'est publique que si son métier est actif.
  - Gestion admin (rôle `ADMIN`) : `GET/POST /api/admin/trades`, `PUT/PATCH /api/admin/trades/{tradeId}`, `DELETE /api/admin/trades/{tradeId}`, `GET/POST /api/admin/trades/{tradeId}/specialties`, `PUT/PATCH/DELETE /api/admin/specialties/{specialtyId}`. Les PATCH `/activation` acceptent `{ "active": true|false }`.
  - Les doublons sont refusés (`409`), les identifiants absents répondent `404`, et une suppression refusée si l'élément a des références répond `409`. Un métier ne peut pas être supprimé tant que des spécialités lui sont rattachées.
  - `TradeCatalogServiceTest` a réussi (**7 tests, 0 échec**), couvrant le filtrage public, l'accès aux spécialités, la normalisation, les doublons, la désactivation et la protection contre les suppressions invalides. Le test MockMvc d'accès non-admin a réussi dans la suite complète avec PostgreSQL 18 temporaire.
- **T3.2 — Profil artisan : terminée.**
  - `GET/PUT /api/artisans/me/profile` utilise l'identité authentifiée ; seul un utilisateur `ROLE_ARTISAN` peut consulter/modifier son profil, sans ID de compte fourni par le client.
  - Le `PUT` remplace métier principal, spécialités, services (nom/description), zones (ville/quartier en texte) et horaires hebdomadaires. Les listes sont explicites ; une liste vide efface les éléments correspondants.
  - Un artisan ne peut choisir qu'un métier actif et des spécialités actives de ce métier. Il ne peut pas modifier son statut de vérification ; `PATCH /api/admin/artisans/{artisanId}/verification-status` est réservé au rôle admin et accepte `PENDING`, `APPROVED` ou `REJECTED`.
  - Migration `V4__artisan_profiles.sql` ajoute le métier (nullable pour conserver les profils préexistants), la relation aux spécialités, les services, zones et horaires. Les horaires autorisent un créneau par jour ; les contraintes et validations rejettent doublons et intervalles invalides.
  - Les photos ne sont pas enregistrées : upload différé, faute de stockage et de limites d'upload définis. Les coordonnées GPS restent en Phase 6 ; description et expérience demeurent modifiables via `/api/users/me`.
  - `ArtisanProfileServiceTest` couvre l'édition propriétaire, le statut inchangé, la validation des spécialités/horaires et le statut admin. `DatabaseMigrationTest` et `AuthorizationSecurityIntegrationTest` s'exécutent également dans la suite complète : **54 tests, 0 échec**, `mvnw.cmd clean test` avec PostgreSQL 18 temporaire.
- **T3.3 — Fiche publique artisan : terminée.**
  - `GET /api/artisans/{artisanId}` est accessible sans authentification ; le motif public est limité au GET d'un seul segment et ne rend pas public `/api/artisans/me/profile`.
  - Seuls les comptes `ACTIVE` sont trouvables ; un compte absent ou inactif répond `404`. La fiche publie les données du profil professionnel, mais aucun e-mail, téléphone ou autre champ privé du compte.
  - Un métier désactivé et ses spécialités ne sont pas publiés ; seules les spécialités actives restent visibles. Le statut de vérification reste affiché, sans filtrage supplémentaire entre `PENDING`, `APPROVED` et `REJECTED`.
  - `ArtisanPublicProfileControllerSecurityTest`, `PublicProfileResponseTest` et `ArtisanProfileServiceTest` couvrent l'accès anonyme, le refus sur le profil privé, la confidentialité, le filtrage des entrées désactivées et les comptes inactifs. Validation complète : **59 tests, 0 échec**, `mvnw.cmd clean test` avec PostgreSQL 18 temporaire.
- **T3.4 — Recherche artisans : terminée.**
  - `GET /api/artisans` accepte `tradeId`, `specialtyId`, `keyword`, `city`, `page` et `size`. Les filtres renseignés sont combinés par ET ; le mot-clé cherche par OU dans prénom/nom, description artisan, métier, spécialités actives, nom et description de services.
  - La ville est recherchée par correspondance partielle insensible à la casse dans le champ ville uniquement. Les comptes inactifs sont exclus ; les filtres métier/spécialité exigent des entrées actives et cohérentes avec le métier principal.
  - Le classement privilégie les correspondances exactes puis les préfixes de nom, ensuite les intitulés professionnels, puis les descriptions ; les égalités sont déterministes. Les coordonnées GPS n'étant pas disponibles, aucune distance n'est calculée.
  - Pagination à index zéro (`page=0`), taille par défaut 20, taille maximale 100 ; réponse avec contenu et métadonnées de pagination. Les paramètres invalides ou les filtres textuels de plus de 100 caractères répondent `400`.
  - `ArtisanSearchServiceIntegrationTest` valide filtres combinés, recherche de description, ville partielle, exclusion des comptes inactifs, pertinence et limites de pagination ; les tests HTTP vérifient l'accès anonyme et les valeurs par défaut. Suite complète : **64 tests, 0 échec**, `mvnw.cmd clean test` avec PostgreSQL 18 temporaire.
- **T3.5 — Demandes de service côté client : terminée.**
  - `POST /api/service-requests` et `GET /api/service-requests/me` sont réservés au rôle `CUSTOMER`. Le client vient du jeton courant ; aucun `customerId` n'est accepté en entrée. L'historique est filtré par ce client et paginé (page 0, taille 20 par défaut, maximum 100).
  - Une demande vise un artisan actif et reçoit toujours le statut initial `NEW`. Le client ne peut pas choisir son statut ; les transitions artisan sont implémentées en T3.6.
  - Le lieu comprend ville et quartier obligatoires, plus des indications facultatives (max. 500 caractères). Ces champs privés ne sont disponibles qu'au propriétaire via création/historique ; aucune route publique ne les expose.
  - La période est un intervalle facultatif de dates (début, fin, ou les deux) ; si les deux sont fournies, la fin ne peut précéder le début. Les dates passées ne sont pas rejetées.
  - La migration Flyway `V5__service_request_details.sql` ajoute les champs du lieu, de la période et un index pour l'historique ; les colonnes restent nullables pour préserver les demandes existantes. L'upload des photos est différé jusqu'au choix du stockage, des limites et contrôles de contenu.
  - `ServiceRequestControllerSecurityTest` couvre visiteur/artisan/client et validation ; `ServiceRequestServiceIntegrationTest` couvre création, statut initial, artisan inactif, période et isolation de l'historique. `DatabaseMigrationTest` vérifie V5. Suite complète : **72 tests, 0 échec**, `mvnw.cmd clean test` avec PostgreSQL 18 temporaire.
- **T3.6 — Consultation et gestion artisan des demandes : terminée.**
  - `GET /api/artisans/me/service-requests` liste les demandes paginées de l’artisan connecté ; `GET /api/artisans/me/service-requests/{id}` consulte une demande qui lui appartient. Une première lecture par l’artisan fait passer `NEW` à `CONSULTED`. Les informations de lieu restent visibles uniquement aux parties authentifiées concernées.
  - Transitions dédiées : `PATCH .../{id}/accept` ou `/refuse` depuis `CONSULTED`, `/close` depuis `ACCEPTED`. Aucun statut arbitraire n’est accepté. Les demandes clôturées, refusées ou déjà annulées ne peuvent plus changer.
  - L’annulation confirmée est permise au client propriétaire (`PATCH /api/service-requests/{id}/cancel`) et à l’artisan destinataire (`PATCH /api/artisans/me/service-requests/{id}/cancel`) si la demande est encore `NEW`, `CONSULTED` ou `ACCEPTED`.
  - La liste artisan et les lectures par ID sont filtrées par propriétaire ; les transitions verrouillent la ligne pour éviter les mises à jour concurrentes. Les tests couvrent les rôles, l’isolement propriétaire, l’annulation, la lecture initiale et les transitions valides/invalides.
  - Suite complète après T3.6 : **79 tests, 0 échec**, `mvnw.cmd clean test` avec PostgreSQL 18 temporaire.
- **T3.7 — Tests des demandes et de la confidentialité visiteur : terminée.**
  - `ArtisanServiceRequestControllerSecurityTest` vérifie les accès visiteur/client/artisan et les routes artisan de refus, clôture et annulation. `ServiceRequestServiceIntegrationTest` couvre les transitions terminales et les actions invalides.
  - `ArtisanPublicProfileControllerSecurityTest` vérifie qu’un visiteur peut consulter la fiche publique, mais ne reçoit ni e-mail, téléphone, champ WhatsApp ni lien WhatsApp.
  - L’endpoint métier de contact privé n’existe pas encore (T5.1) ; son refus aux visiteurs sera testé quand cette route sera implémentée. Ce test n’est pas simulé sur une route inexistante.
  - Suite complète après T3.7 : **81 tests, 0 échec**, `mvnw.cmd clean test` avec PostgreSQL 18 temporaire.

### Matrice d'autorisation V1

| Ressource / action | Visiteur | Client simple | Artisan | Vendeur (client avec boutique) | Admin |
|---|---|---|---|---|---|
| Consulter les annonces et fiches publiques | Lecture publique | Lecture publique | Lecture publique | Lecture publique | Lecture publique |
| Inscription / connexion / vérification e-mail | Inscription client ou artisan, connexion et récupération | Actions de son compte | Actions de son compte | Actions de son compte | Connexion seulement ; aucune inscription admin publique |
| Coordonnées privées de contact | Refusé | Après connexion | Après connexion | Après connexion, via son rôle client | Non accordé par défaut |
| Favoris | Refusé | Gérer ses favoris | Gérer ses favoris | Gérer ses favoris comme client | Non accordé par défaut |
| Demandes de service | Refusé | Créer, consulter et annuler les siennes | Voir, accepter/refuser/clôturer et annuler celles qui lui sont adressées | Comme client, pas comme boutique | Hors périmètre de cette tâche |
| Boutique et produits | Lecture publique | Pas de publication sans boutique/rôle vendeur | Gérer ses propres produits | Gérer sa propre boutique et ses produits | Modération prévue dans les tâches admin |
| Administration et modération | Refusé | Refusé | Refusé | Refusé | Réservé à l'admin |

Cette matrice décrit les permissions à appliquer aux endpoints métier. Le catalogue métiers/spécialités, les fiches et la recherche publique d'artisans, ainsi que la création, l'historique client et la gestion artisan des demandes sont implémentés comme décrit plus haut. T3.7 couvre les tests des parcours demande et la confidentialité publique ; l’endpoint de contact et les favoris restent à développer. Chaque futur endpoint privé doit combiner contrôle du rôle **et** vérification de propriété de la ressource (anti-IDOR).

## Points à ne pas perdre de vue

- **T1.1 reste en cours.** Le schéma V1 reflète le modèle présent dans le dépôt, pas tout le périmètre métier prévu (services, images, campagnes, journal admin, PostGIS métier, etc.).
- Le mapping actuel de `Shop` suit V1 : `owner_customer_id` référence `customers`. Cela ne permet pas encore de rattacher une boutique directement à un profil artisan. Les règles T2.1/T4.1 parlent de comptes/profils liés ; clarifier cette différence en terminant T1.1, sans modifier la règle métier par supposition.
- Le rôle `SELLER` est actuellement accordé uniquement à un compte client propriétaire d'une boutique existante. Le rattachement d'une boutique à un profil artisan reste bloqué par le schéma actuel et doit être résolu dans T1.1 ; un artisan garde ses permissions de publication via `ROLE_ARTISAN`.
- Une base existante non vide sans historique Flyway est automatiquement baselinée en V1 : V1 est alors ignorée, mais V2 s'exécute. Sauvegarder la base et vérifier sa compatibilité avec V1 avant le premier démarrage.
- Les DTO publics sont des contrats prêts à l'emploi ; tout futur endpoint doit aussi appliquer l'authentification et les permissions côté serveur avant de renvoyer les DTO privés.

## Reprise recommandée

1. Terminer **T1.1** : compléter et valider le modèle PostgreSQL, notamment profils liés, services et autres tables encore absentes.
2. Vérifier si le schéma final exige de nouvelles migrations versionnées ; ne pas réécrire V1/V2 après application.
3. Terminer T1.1 et T1.4/T1.5 selon `TASKS.md`. T3.2 ajoute V4 et T3.5 ajoute V5 ; les uploads de photos restent reportés jusqu'au choix du stockage et de ses limites. T3.6 implémente les transitions de demande ; T3.7 vérifie les parcours et la confidentialité. Ajouter en T5.1 le test d’accès visiteur à l’endpoint réel de contact. T6.1/T6.2 restent propriétaires des coordonnées GPS et de la recherche par proximité.

## Démarrage local

À la racine du dépôt, créer `.env` depuis `.env.example` et renseigner les secrets locaux. En PowerShell :

```powershell
Copy-Item .env.example .env
docker compose --env-file .env -f infrastructure/docker-compose.yml up --build
```

Le backend est sur `http://localhost:8080`, le frontend Docker sur `http://localhost:3000`, et PostgreSQL sur le port hôte configuré dans `infrastructure/docker-compose.yml`.

Pour les inscriptions et la récupération de mot de passe, configurez `JWT_SECRET` et
les paramètres `SPRING_MAIL_*` dans `.env`. Le SMTP doit être joignable depuis le
conteneur backend ; l'exemple `localhost:1025` nécessite un serveur SMTP local séparé.

Pour les statuts détaillés et l'ordre du backlog, consulter `TASKS.md`. Les règles globales restent dans `CLAUDE.md`.
