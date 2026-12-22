# Guide de transmission (Handoff) — Sana3ty

> Mise à jour : 2026-12-22. Ce document résume les changements vérifiés et les points de reprise pour le binôme.

## Architecture et emplacement des modules

- Backend métier et source de vérité : `sanaaty-back-end/` (Spring Boot, Java 25).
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

- **T4.1 — Profil boutique/vendeur : terminée.**
  - La migration V6 rend `owner_customer_id` nullable, ajoute `owner_artisan_id`, garantit l’unicité de chaque propriétaire et impose qu’une boutique appartient exactement à un client ou à un artisan.
  - `PUT /api/shops/me` crée ou remplace la page boutique du compte authentifié ; `GET /api/shops/me` expose les champs privés réservés au propriétaire. Les rôles `CUSTOMER` et `ARTISAN` sont acceptés, sans rôle boutique distinct.
  - `GET /api/shops/{shopId}` reste public et utilise `ShopPublicResponse`, qui exclut adresse privée, téléphone et e-mail. Une boutique suspendue n’est pas publiée.
  - Le `SELLER` est désormais accordé à un client ou à un artisan propriétaire d’une boutique lors du chargement du compte.
  - Suite complète après T4.1 : **87 tests, 0 échec**, exécutés sur PostgreSQL/PostGIS temporaire via Maven dans Docker.

- **T4.2 — Catégories produits : terminée.**
  - `GET /api/product-categories` expose publiquement les catégories actives. Les sous-catégories sont masquées si leur parent ou un parent supérieur est inactif.
  - `GET/POST/PATCH/PUT/DELETE /api/admin/product-categories` gèrent le catalogue réservé aux administrateurs. Les PATCH utilisent `/activation` avec `{ "active": true|false }`.
  - Chaque catégorie accepte un `parentId` optionnel. Les doublons sont refusés sous le même parent, les catégories racines sont uniques sans distinction de casse, les déplacements créant un cycle sont refusés et une catégorie ayant des sous-catégories ne peut pas être supprimée.
  - La migration V7 ajoute les index du parent et de l’état actif ainsi qu’une contrainte d’unicité insensible à la casse pour les catégories racines.
  - Suite complète après T4.2 : **95 tests, 0 échec**, exécutés sur PostgreSQL/PostGIS temporaire via Maven dans Docker.

- **T4.3 — Publication produit : terminée.**
  - `POST /api/products` accepte un objet multipart `product` et jusqu’à 10 fichiers `photos`. L’objet contient nom, description, catégorie, prix DT, état NEUF/OCCASION et disponibilité.
  - Un client ou artisan peut publier uniquement depuis une boutique lui appartenant ; aucun `sellerId` ni `shopId` n’est accepté en entrée.
  - Les catégories doivent exister, être actives, et avoir tous leurs parents actifs. La publication démarre à `ACTIVE`, la modération à `NORMAL` et le sponsorat à `false`.
  - Les photos sont stockées localement sous `APP_PRODUCTS_UPLOAD_DIR` (défaut `uploads/products`), limitées à JPEG/PNG/WebP, 5 Mo chacune, avec détection de signature et métadonnées persistées en V8.
  - Les anciennes disponibilités `RUPTURE` sont converties en `OUT_OF_STOCK` par V8 ; la contrainte PostgreSQL est remplacée après la conversion. Les fichiers sont servis sur `GET /api/products/{productId}/photos/{photoId}` ; la route est publique.
  - `ProductServiceTest` et `DatabaseMigrationTest` réussissent ; suite backend complète après T4.4 : **100 tests, 0 échec**, exécutée avec Java 21 et PostgreSQL 16 temporaire via Docker.

- **T4.4 — États produit distincts : terminée.**
  - La publication (`ACTIVE`, `PAUSED`, `SOLD`, `HIDDEN`, `DELETED`), la disponibilité (`IN_STOCK`, `LOW_STOCK`, `ON_ORDER`, `OUT_OF_STOCK`) et la modération (`NORMAL`, `REPORTED`, `UNDER_REVIEW`, `REJECTED`) sont stockées dans des colonnes et enums indépendants.
  - Les contraintes SQL existantes limitent les valeurs de chaque état ; V8 migre l’ancienne valeur `RUPTURE` vers `OUT_OF_STOCK`.
  - `DatabaseMigrationTest.productStatusesRemainIndependent` confirme qu’une modification du statut de publication ne change pas la disponibilité ni la modération. Suite backend complète : **100 tests, 0 échec**.

- **T4.5 — Gestion vendeur des produits : terminée.**
  - `GET /api/products/me` liste les annonces du vendeur authentifié. `PUT /api/products/{productId}` modifie les champs produit sans permettre de changer le statut de publication ou de modération.
  - `PATCH /api/products/{productId}/pause` accepte ACTIVE → PAUSED ; `/reactivate` accepte PAUSED → ACTIVE ; `/mark-sold` accepte ACTIVE ou PAUSED → SOLD. La disponibilité reste indépendante et inchangée lors du marquage vendu.
  - La réactivation est refusée pour les annonces UNDER_REVIEW ou REJECTED, mais reste possible pour REPORTED conformément à la règle qu’un signalement ne masque pas automatiquement une annonce.
  - `POST /api/products/{productId}/photos` ajoute des photos individuellement (limite totale de 10) ; `DELETE /api/products/{productId}/photos/{photoId}` les retire. Les fichiers ajoutés sont nettoyés si leur persistance échoue.
  - Toutes les opérations de gestion utilisent des requêtes filtrées sur le propriétaire ; une annonce appartenant à un autre compte répond 404. Suite backend complète : **106 tests, 0 échec**, Java 21 et PostgreSQL 16 temporaire via Docker.

- **T4.6 — Catalogue public des produits : terminée.**
  - `GET /api/products` est accessible sans authentification. Paramètres : `keyword`, `categoryId`, `minimumPrice`, `maximumPrice`, `condition`, `brand`, `availability`, `sellerType`, `city`, `sort`, `page` et `size`.
  - Le mot-clé recherche dans le nom, la description, la marque, le nom de catégorie et le nom de boutique ; la ville et la marque acceptent une correspondance partielle insensible à la casse. Les caractères `%`, `_` et `!` des recherches textuelles sont échappés.
  - Les tris sont `RELEVANCE`, `NEWEST`, `PRICE_ASC`, `PRICE_DESC` et `NAME_ASC`. Sans tri explicite, le catalogue utilise `RELEVANCE` avec un mot-clé, sinon `NEWEST`. Pagination : page 0 et taille 20 par défaut, taille maximale 100.
  - Seules les annonces ACTIVE ou SOLD, non rejetées/en revue, appartenant à un vendeur actif et une boutique non suspendue sont publiques. Un signalement seul ne masque pas l’annonce. Une annonce SOLD reste consultable mais renvoie `available=false`.
  - Les catégories sont limitées aux catégories actives dont tous les parents sont actifs. La localisation utilise la ville déclarée de la boutique (pas de GPS ni de rayon). Le DTO public n’expose ni contacts privés ni statut interne de modération.
  - V9 ajoute la marque facultative aux produits et des index de recherche. Tests d’intégration couvrant filtres combinés, annonce vendue, tri, pagination, hiérarchie de catégories et accès anonyme ; suite complète : **109 tests, 0 échec**, Java 21 et PostgreSQL 16 temporaire via Docker.

- **T4.7 — Fiche produit détaillée : terminée.**
  - `GET /api/products/{productId}` renvoie la catégorie, marque, description, prix, état, publication, disponibilité, photos, vendeur public, ville et statut de vérification. La fiche réutilise les règles de visibilité du catalogue : produit masqué/inactif, catégorie inactive, compte vendeur inactif ou boutique suspendue répondent 404.
  - La réponse vendeur réutilise `ShopPublicResponse` et n’inclut ni téléphone, ni adresse, ni e-mail. Les annonces vendues restent visibles avec `available=false`.
  - Le champ `sponsored` est maintenant présent dans les cartes catalogue et les fiches détaillées pour signaler visiblement les contenus sponsorisés.
  - Aucun calcul de distance n’est disponible avec les seules villes textuelles et sans position du client ; aucune distance n’est renvoyée avant l’implémentation de la géolocalisation consentie.
  - Tests d’intégration couvrant le DTO détaillé, les annonces en modération, l’accès visiteur et la protection de `GET /api/products/me`. Suite complète : **111 tests, 0 échec**, Java 21 et PostgreSQL 16 temporaire via Docker.

- **T4.8 — Favoris privés : terminée.**
  - `POST /api/favorites` accepte `{ "targetType": "PRODUCT|SHOP|ARTISAN", "targetId": "..." }`. L’ajout est idempotent : une cible déjà favorite renvoie le favori existant. Une nouvelle cible doit être publiquement visible au moment de l’ajout.
  - `GET /api/favorites` renvoie uniquement les références privées du compte courant (`id`, type/ID de cible, date) ; `DELETE /api/favorites/{favoriteId}` supprime uniquement un favori appartenant à ce compte. Les réponses n’intègrent aucune donnée de cible masquée ; si elle devient non publique ensuite, la référence reste dans la liste.
  - Les clients et artisans actifs peuvent gérer leurs propres favoris ; visiteurs et autres rôles sont refusés. Les relations sont filtrées par propriétaire côté service et les suppressions étrangères répondent 404.
  - V10 autorise les clients ou artisans comme propriétaires, impose un propriétaire et une cible uniques par ligne, et ajoute des index d’unicité partiels par type de cible. La migration refuse les données existantes invalides ou dupliquées et ne les supprime pas automatiquement ; les éventuels doublons doivent être résolus avant migration.
  - Tests d’intégration couvrant les trois types de cible, l’idempotence, la confidentialité entre comptes, le masquage ultérieur, les cibles non publiques et l’autorisation. Suite complète : **115 tests, 0 échec**, Java 21 et PostgreSQL 16 temporaire via Docker.

- **T4.9 — Tests d’acceptation marketplace : vérifiée.**
  - Couverture existante vérifiée : publication initiale ACTIVE et refus d’un vendeur sans boutique (`ProductServiceTest`), modification/pause interdite sur l’annonce d’un autre vendeur et transitions de statut (`ProductManagementServiceTest`), filtres combinés et annonces vendues visibles mais `available=false` (`ProductCatalogServiceIntegrationTest`).
  - Exécution ciblée avec Java 21 et PostgreSQL 16 temporaire via Docker : `ProductServiceTest`, `ProductManagementServiceTest`, `ProductCatalogServiceIntegrationTest` et `AuthorizationSecurityIntegrationTest` — **34 tests, 0 échec**. Le test vendeur tiers couvre maintenant explicitement la modification et la mise en pause.
  - Les sorties Maven restent dans `target/`, déjà ignoré par `.gitignore`; aucun changement à `.gitignore` n’est requis.

- **T5.1 — Endpoints de contact privé : terminée.**
  - Module dédié `contact/` : `GET /api/artisans/{artisanId}/contact`, `GET /api/shops/{shopId}/contact` et `GET /api/products/{productId}/contact`.
  - Sécurité : routes non publiques (`401` visiteur anonyme), `@PreAuthorize("hasAnyRole('CUSTOMER', 'ARTISAN')")` (`403` admin ou autre rôle), contrôle `status == ACTIVE` de l’appelant (`401` sinon), en-tête `Cache-Control: no-store`.
  - Visibilité des cibles : artisan `ACTIVE`, boutique non `SUSPENDED` avec propriétaire `ACTIVE`, produit validé via `ProductCatalogService.getProductDetails` ; sinon `404`.
  - Réponse minimale `ContactResponse(targetType, targetId, phone, whatsappUrl)` : ni `email`, ni `address`, ni logs de coordonnées. Aucune migration `V11` ajoutée : réutilisation de `phone`, génération de `https://wa.me/<chiffres>` uniquement si format international explicite (`+...`, `00...` ou 9–15 chiffres sans préfixe inventé), et pas de fallback vers le téléphone personnel du propriétaire lorsque `shop.phone` est vide.
  - Tests ciblés exécutés via Docker (`maven:3.9-eclipse-temurin-21`) : `ContactControllerSecurityTest` (4), `ContactServiceTest` (11), `PublicProfileResponseTest` (3, étendu à `ShopPublicResponse`, `ProductDetailResponse`, `ProductCatalogItemResponse`), `ArtisanPublicProfileControllerSecurityTest` (3) — **21 tests, 0 échec**. Complète le test d’accès visiteur reporté en T3.7.
  - Limite : la suite complète d’intégration PostgreSQL n’a pas été relancée sur T5.1.

- **T5.2 — Signalements : terminée.**
  - Migration Flyway `V11__reports_details_and_ownership.sql` : rend `reporter_customer_id` nullable, ajoute `reporter_artisan_id` et `details VARCHAR(1000)`, contraint exactement un déclarant, les motifs (`SCAM_OR_FRAUD`, `FAKE_PROFILE_OR_LISTING`, `INAPPROPRIATE_CONTENT`, `PROHIBITED_ITEM`, `WRONG_INFORMATION`, `SPAM`, `HARASSMENT`, `OTHER`), `details` obligatoire si `OTHER`, et empêche les doublons actifs (`OPEN`/`IN_REVIEW`) par déclarant et cible via index uniques partiels. Ajoute les index `(status, created_at DESC)`, `(target_type, target_id)` et par déclarant.
  - Module `reports/` : `POST /api/reports` (`201 Created`, statut initial `OPEN`) et `GET /api/reports/me` (paginé, page 0, taille 20 par défaut, max 100), réservés aux `ROLE_CUSTOMER` et `ROLE_ARTISAN` actifs (`401` visiteur/inactif, `403` admin).
  - Validations métier : cible publiquement visible (`404` sinon), refus d’auto-signalement (`400`), `details` obligatoire pour `OTHER` (`400`), doublon actif (`409`).
  - Règle AC-10 : aucune suppression, mise en pause ou suspension automatique. Pour un produit en `moderation_status = NORMAL`, passage en `REPORTED` (avec `publication_status` et `availability_status` inchangés, l’annonce reste visible dans le catalogue).
  - Tests ciblés exécutés via Docker (`maven:3.9-eclipse-temurin-21` + `postgres:16-alpine` temporaire) : `ReportControllerSecurityTest` (4), `ReportServiceTest` (9), `DatabaseMigrationTest` (5, version max 11 + contraintes et anti-doublon actif) — **18 tests, 0 échec**.
  - Limite : la suite complète d’intégration PostgreSQL n’a pas été relancée sur T5.2 ; le traitement admin des dossiers est prévu en T5.3/T5.4.

- **T5.3 — Administration (tableau de bord, comptes, vérifications) : terminée.**
  - Module `admin/` sans nouvelle migration (réutilise les repositories existants avec des méthodes `countBy...`).
  - `GET /api/admin/dashboard` : compteurs agrégés (clients, artisans, boutiques, produits, signalements `OPEN`/`IN_REVIEW`/`pendingReports`) sans exposer de données personnelles.
  - `PATCH /api/admin/customers/{customerId}/status` et `PATCH /api/admin/artisans/{artisanId}/status` : acceptent uniquement `ACTIVE` et `SUSPENDED` (`400` sinon, `404` si compte absent).
  - `PATCH /api/admin/shops/{shopId}/verification-status` : met à jour `verificationStatus` et synchronise le booléen `verified` (`true` uniquement pour `VERIFIED`). L’endpoint existant `PATCH /api/admin/artisans/{artisanId}/verification-status` est conservé tel quel.
  - Sécurité : `@PreAuthorize("hasRole('ADMIN')")` au niveau du contrôleur (`401` visiteur, `403` client/artisan).
  - Tests ciblés exécutés via Docker (`maven:3.9-eclipse-temurin-21`, hors ligne) : `AdminControllerSecurityTest` (5) et `AdminServiceTest` (5) — **10 tests, 0 échec**.
  - Limite : la suite complète d’intégration PostgreSQL n’a pas été relancée sur T5.3. La modération des annonces, le traitement des signalements, les notes admin et le journal d’activité sont prévus en T5.4.

- **T5.4 — Modération, traitement des signalements et journal d’activité : terminée.**
  - Migration Flyway `V12__moderation_and_admin_audit_logs.sql` : ajoute `admin_note`, `handled_by_admin_id` et `updated_at` à `reports`, et crée `admin_audit_logs` (contrainte `target_type`, index par date, cible et admin).
  - `AdminModerationController` / `AdminModerationService` (`@PreAuthorize("hasRole('ADMIN')")`) :
    - Produits : `PATCH /api/admin/products/{id}/hide` (`HIDDEN`, `NORMAL`/`REPORTED` → `UNDER_REVIEW`, disponibilité inchangée, `DELETED` → `409`) et `/restore` (`HIDDEN` → `ACTIVE`/`NORMAL`, sinon `409`).
    - Boutiques : `PATCH /api/admin/shops/{id}/hide` (`SUSPENDED`, `verified=false`) et `/restore` (`SUSPENDED` → `PENDING`, `verified=false`, sans accorder automatiquement le badge vérifié).
    - Artisans : `PATCH /api/admin/artisans/{id}/hide` (`SUSPENDED`) et `/restore` (`SUSPENDED` → `ACTIVE`).
    - Signalements : `GET /api/admin/reports` (filtre `status` optionnel, paginé, sans PII) et `PATCH /api/admin/reports/{id}/status` (`OPEN` → `IN_REVIEW|RESOLVED|REJECTED`, `IN_REVIEW` → `RESOLVED|REJECTED`, verrouillage `PESSIMISTIC_WRITE`, terminaux `409`, retour `OPEN` `400`).
    - Journal : `GET /api/admin/audit-logs` (paginé, ordre décroissant). Chaque action de modération enregistre une ligne dans `admin_audit_logs`.
  - Tests ciblés exécutés via Docker (`maven:3.9-eclipse-temurin-21` + `postgres:16-alpine` temporaire) : `AdminModerationControllerSecurityTest` (4), `AdminModerationServiceTest` (6), `DatabaseMigrationTest` (6, version max 12 + contraintes `admin_audit_logs`), `ReportServiceTest` (9) — **25 tests, 0 échec**.
  - Limite : la suite complète d’intégration PostgreSQL n’a pas été relancée sur T5.4. Les actions de T5.3 (`AdminService`) ne sont pas encore journalisées dans `admin_audit_logs`.

- **T5.5 — Tests de sécurité (matrice d’accès, anti-IDOR, exposition des contacts) : vérifiée.**
  - `Phase5SecurityMatrixIntegrationTest` (`@SpringBootTest`, `@AutoConfigureMockMvc`, `@Transactional`, vrais JWT `JwtService` sur comptes persistés) vérifie :
    - Aucune fuite de `phone`, `email`, `address` ou `wa.me` dans les fiches publiques (`/api/artisans/{id}`, `/api/shops/{id}`, `/api/products/{id}`).
    - Matrice d’accès sur `/contact`, `/api/reports` et `/api/admin/...` pour anonyme (`401`), client/artisan/vendeur (`200` contact/report, `403` admin), et admin (`403` contact/report, `200` dashboard/modération/audit).
    - Masquage/restauration admin d’un produit (`404` puis `200` sur fiche publique et contact) et trace dans `/api/admin/audit-logs`.
    - Anti-IDOR : modification/pause produit d’un autre vendeur (`404`), suppression du favori d’autrui (`404`), annulation/lecture d’une demande de service d’autrui (`404`), isolation de `GET /api/reports/me`.
  - Suite complète backend exécutée en environnement isolé (`maven:3.9-eclipse-temurin-21`, `-Djava.version=21 -Dmaven.compiler.release=21`, `postgres:16-alpine` temporaire) : **170 tests, 0 échec, 0 erreur, 0 ignoré**.

- **T6.1 — Stockage PostGIS des coordonnées professionnelles/boutique : vérifiée.**
  - Migration Flyway `V13__postgis_professional_locations.sql` : active `postgis`, ajoute `latitude`, `longitude`, `location GEOGRAPHY(Point, 4326)` sur `artisans` et `shops`, ainsi que `public_address VARCHAR(255)` sur `shops`. Contraintes `CHECK` sur la paire `(latitude, longitude)` et les bornes `[-90, 90]` / `[-180, 180]`, trigger `sync_geography_point()` (`ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography`), et index spatiaux `GIST` partiels.
  - Séparation des niveaux de localisation :
    - `Shop` : `address` reste privée (`ShopPrivateResponse`), `publicAddress` et `city` sont publics (`ShopPublicResponse`), `latitude`/`longitude` restent internes (`ShopPrivateResponse` uniquement).
    - `Artisan` : `serviceAreas` (`city`, `area`) restent les zones desservies publiques (`ArtisanPublicResponse`), `latitude`/`longitude` restent internes (`ArtisanProfileResponse` uniquement).
  - `GeoCoordinateValidator` centralise la validation des paires `(latitude, longitude)` dans `ArtisanProfileService` et `ShopProfileService` (`400 Bad Request` si coordonnée partielle, hors bornes ou non finie).
  - Tests ciblés exécutés via Docker (`maven:3.9-eclipse-temurin-21`, `-Djava.version=21 -Dmaven.compiler.release=21`, `postgis/postgis:16-3.5`) : `GeoCoordinateValidatorTest` (2), `DatabaseMigrationTest` (7, dont `V13` PostGIS), `ArtisanProfileServiceTest` (6), `PublicProfileResponseTest` (3), `ShopProfileServiceTest` (4), `ShopPublicResponseTest` (1) — **23 tests, 0 échec**.
  - Limite : la suite complète d’intégration n’a pas été relancée sur T6.1, et les tests nécessitent désormais une image PostgreSQL équipée de PostGIS (`postgis/postgis:16-3.5`). La recherche par rayon et distance calculable est prévue en T6.2.

- **T6.2 — Recherche par rayon et distance calculable (AC-14) : vérifiée.**
  - `GeoCoordinateValidator.validateSearch` / `GeoSearchCriteria` : rayon optionnel (défaut `10.0 km`, bornes `[0.5, 200.0] km`), rejet `400` si `radiusKm` sans coordonnées, paire incomplète ou hors bornes. `roundDistanceKm` arrondit à `0.1 km` (null si non calculable).
  - Requêtes PostGIS natives (`geography` SRID 4326, `ST_DWithin` / `ST_Distance`) : `ArtisanRepository.findNearbyActiveIdsAndDistances`, `ShopRepository.findNearbyPublicIdsAndDistances` et `ShopRepository.computeDistanceMeters`.
  - Endpoints publics mis à jour :
    - `GET /api/artisans` : accepte `latitude`, `longitude`, `radiusKm` (tri par distance croissante + `distanceKm`). Sans GPS, recherche manuelle par `city` inchangée (`distanceKm: null`).
    - `GET /api/shops` (nouveau) : recherche publique par `keyword`, `city` (correspondance sur `city` ou `publicAddress`), et/ou `latitude`, `longitude`, `radiusKm` (`ShopSearchPageResponse`), excluant les boutiques `SUSPENDED` et propriétaires inactifs. `GET /api/shops/{shopId}` accepte `latitude`/`longitude` optionnels.
    - `GET /api/products` : accepte `latitude`, `longitude`, `radiusKm` (tri par distance croissante par défaut si pas de `sort` ni `keyword`). `GET /api/products/{productId}` accepte `latitude`/`longitude` optionnels.
  - Les coordonnées exactes (`latitude`/`longitude`) ne sont jamais exposées dans les réponses publiques ni journalisées.
  - Tests ciblés exécutés via Docker (`maven:3.9-eclipse-temurin-21`, `-Djava.version=21 -Dmaven.compiler.release=21`, `postgis/postgis:16-3.5`) : `GeoCoordinateValidatorTest` (3), `ProximitySearchIntegrationTest` (2), `ProductCatalogServiceIntegrationTest` (3), `ArtisanSearchServiceIntegrationTest` (4), `ArtisanPublicProfileControllerSecurityTest` (3), `ShopProfileControllerSecurityTest` (2), `ShopProfileServiceTest` (4) — **21 tests, 0 échec**.
  - Limite : la suite complète d’intégration n’a pas été relancée sur T6.2 ; les cas limites complets (position indisponible, élargissement de zone, etc.) sont couverts dans T6.3.

- **T6.3 — Tests de géolocalisation et cas limites : vérifiée.**
  - `ProximitySearchIntegrationTest` (étendu à 3 tests) + `GeoCoordinateValidatorTest` (3 tests) couvrent :
    - Permission accordée (coordonnées GPS + rayon par défaut `10 km` et personnalisé) avec tri par distance croissante et `distanceKm` cohérent.
    - Permission refusée / saisie manuelle `city` (`distanceKm: null`, artisans sans coordonnées GPS trouvés).
    - Position indisponible (ni GPS ni ville) : résultats retournés sans distance inventée (`distanceKm: null`).
    - Aucun résultat sur rayon étroit (`5 km` → `0`), puis élargissement (`150 km` → résultat trouvé).
    - Rejets `400` sur `radiusKm` sans coordonnées, paire incomplète et rayon hors bornes `[0.5, 200.0] km`.
  - Exécuté via Docker (`maven:3.9-eclipse-temurin-21`, `-Djava.version=21 -Dmaven.compiler.release=21`, `postgis/postgis:16-3.5`) : **6 tests, 0 échec**.
  - Limite : la suite complète d’intégration backend n’a pas été relancée après T6.3 ; les tests côté consentement navigateur/mobile seront à ajouter en Phase 9.

- **T7.1 — Choix du fournisseur IA : vérifiée.**
  - Décision documentée dans `docs/decisions/ADR-001-ai-provider.md` : **Google Gemini API (famille Flash)** comme fournisseur principal V1 (cohérent avec T0.1), avec abstraction `AiIntentProvider` dans NestJS pour permettre un remplacement futur (ex. Groq).
  - Règles fixées : clé serveur uniquement, aucune PII/coordonnée privée envoyée au modèle, sortie JSON validée strictement, timeouts/rate-limiting et mode dégradé obligatoire vers la recherche classique Spring Boot.
  - Note : vérifier les conditions tarifaires/confidentialité (passage en *paid tier*) avant toute mise en production commerciale.

- **T7.2 — Scaffold NestJS (`sanaaty-ai-service/`) : vérifiée.**
  - Structure minimale NestJS 11 : `src/config/env.schema.ts` (validation `zod` des variables serveur, défauts sûrs, erreurs sans fuite de valeur secrète), `src/app.module.ts` (`ConfigModule`, `ThrottlerModule` global `20 req / 60 s`), `src/main.ts` (`json({ limit: '16kb' })`, `ValidationPipe` strict `whitelist` + `forbidNonWhitelisted`, shutdown hooks), `src/health/health.controller.ts` (`GET /health` exempté du rate limit).
  - Fichiers de déploiement/config : `Dockerfile` multi-stage `node:22-alpine` (utilisateur `node`), `sanaaty-ai-service/.env.example`, `.gitignore`, et section NestJS ajoutée à `.env.example` racine (placeholders uniquement).
  - Vérification : `npm.cmd install` + `npm.cmd run build` + `npm.cmd test` — **`nest build` OK, `jest` 3/3 réussis** (`env.schema.spec.ts`).
  - Limite : `sanaaty-ai-service` n'est pas encore ajouté à `infrastructure/docker-compose.yml` (prévu avec l'intégration complète en T10.3).

- **T7.3 — API internes Spring Boot sécurisées pour la recherche IA : vérifiée.**
  - `InternalServiceAuthFilter` : protège `/api/internal/**` via l'en-tête `X-Internal-Service-Key` comparé à temps constant (`MessageDigest.isEqual`) avec `app.internal.api-key` (`${INTERNAL_SERVICE_API_KEY:}`). Comportement *fail-closed* (`401` si non configuré), accorde `ROLE_INTERNAL_SERVICE`. Vérification basée sur `servletPath` avec repli sur `requestURI`.
  - `SecurityConfig` : `.requestMatchers("/api/internal/**").hasRole("INTERNAL_SERVICE")` ; les JWT utilisateur (`CUSTOMER`, `ARTISAN`, `ADMIN`) sont refusés (`403`), les appels anonymes/invalides reçoivent `401`.
  - `InternalSearchController` sous `/api/internal/search` : `GET /products`, `GET /shops`, `GET /artisans` et `GET /services`, déléguant directement à `ProductCatalogService`, `ShopProfileService` et `ArtisanSearchService` (aucune règle métier dupliquée, DTO publics sans contacts privés ni coordonnées exactes).
  - Tests exécutés via Docker (`maven:3.9-eclipse-temurin-21`, `-Djava.version=21 -Dmaven.compiler.release=21`) : 9 suites `@WebMvcTest` existantes (`33/33`) lors du premier run + `InternalSearchControllerSecurityTest` (`4/4`) après correction de `shouldNotFilter`.
  - Limite : la suite complète d'intégration avec PostGIS n'a pas été relancée sur T7.3.

- **T7.4 → T7.7 — Orchestration assistant IA NestJS (AC-13, AC-15, AC-16) : vérifiées.**
  - Module `sanaaty-ai-service/src/assistant/` :
    - `schemas/assistant-intent.schema.ts` : schéma `zod.strict()` couvrant les 7 intentions (`FIND_PRODUCT`, `FIND_SHOP`, `FIND_ARTISAN`, `FIND_SERVICE`, `FIND_PRODUCT_AND_SERVICE`, `ASK_CLARIFICATION`, `OUT_OF_SCOPE`), validation de la plage prix, et assainissement de la requête (`sanitizeUserQuery`).
    - `providers/gemini-intent.provider.ts` : appelle Gemini avec instruction système anti-injection, contexte minimal (jamais `latitude`/`longitude`), timeout `AbortController`, retry borné (1× sur erreur 5xx/réseau, jamais sur 429/JSON invalide), validation stricte de la sortie.
    - `clients/spring-boot-search.client.ts` : interroge `/api/internal/search/{products,shops,artisans,services}` avec `X-Internal-Service-Key` et timeout.
    - `assistant.service.ts` & `assistant.controller.ts` (`POST /api/assistant/search`) : orchestration complète, classement par `distanceKm` croissant lorsque calculable, clarification / hors sujet sans appel inutile à Spring Boot, aucun résultat inventé, et **mode dégradé automatique** (`mode: 'CLASSIC_FALLBACK'`, `degraded: true`, `fallbackReason`) vers la recherche classique Spring Boot si l'IA échoue.
  - Vérification dans `sanaaty-ai-service/` : `npm.cmd run build` (`nest build` OK) et `npm.cmd test` (**3 suites, 15 tests, 0 échec** : `env.schema.spec.ts` 3, `gemini-intent.provider.spec.ts` 6, `assistant.service.spec.ts` 6).
  - Limite : les tests utilisent des mocks `fetch` / `AiIntentProvider` ; aucun appel réel à l'API Gemini ni test E2E NestJS ↔ Spring Boot n'a encore été exécuté (clés réelles absentes).

- **T8.1 → T8.4 — Publicité & campagnes sponsorisées (AC-12) : vérifiées.**
  - Migration Flyway `V14__sponsored_campaigns.sql` : tables `ad_campaigns` (`target_type` `PRODUCT|SHOP`, `budget_dt >= 0`, `ends_at > starts_at`, `status` `DRAFT|PENDING_APPROVAL|ACTIVE|SUSPENDED|ENDED`, contrainte cible cohérente) et `ad_campaign_events` (`IMPRESSION|CLICK`), index de statut/période/événements.
  - Module `campaigns/` :
    - Vendeur (`CUSTOMER`/`ARTISAN` propriétaire de boutique, anti-IDOR) : `POST /api/campaigns` (`DRAFT`), `GET /api/campaigns/me` (avec `impressionCount` et `clickCount`), `PATCH /api/campaigns/{id}/submit` (`PENDING_APPROVAL`).
    - Admin (`@PreAuthorize("hasRole('ADMIN')")`) : `PATCH /api/admin/campaigns/{id}/approve`, `/suspend`, `/end` et `POST /api/admin/campaigns/expire`. Synchronise le drapeau `product.sponsored`.
    - Public : `GET /api/campaigns/sponsored` (étiquette `"Sponsorisé"` systématique, exclut campagnes expirées, suspendues, boutiques `SUSPENDED`, propriétaires inactifs et produits non visibles) et `POST /api/campaigns/{id}/events?type=IMPRESSION|CLICK` (`202 Accepted` si campagne active et éligible, `404` sinon).
  - Tests exécutés via Docker (`maven:3.9-eclipse-temurin-21`, `-Djava.version=21 -Dmaven.compiler.release=21`, `postgis/postgis:16-3.5`) : `DatabaseMigrationTest` (8), `CampaignControllerSecurityTest` (3), `CampaignIntegrationTest` (2) — **13 tests, 0 échec**.
  - Limite : l'expiration automatique est exposée via `POST /api/admin/campaigns/expire` et filtrée en temps réel dans les requêtes publiques ; un `@Scheduled` périodique pourra être ajouté lors de l'exploitation (Phase 10).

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

Cette matrice décrit les permissions à appliquer aux endpoints métier. Le catalogue métiers/spécialités, les fiches et la recherche publique d'artisans, ainsi que la création, l'historique client et la gestion artisan des demandes sont implémentés comme décrit plus haut. T3.7 couvre les tests des parcours demande et la confidentialité publique ; seul l’endpoint de contact reste à développer. Chaque futur endpoint privé doit combiner contrôle du rôle **et** vérification de propriété de la ressource (anti-IDOR).

## Points à ne pas perdre de vue

- **T1.1 reste en cours.** Le schéma V1 reflète le modèle présent dans le dépôt, pas tout le périmètre métier prévu (services, images, campagnes, journal admin, PostGIS métier, etc.).
- V6 complète le rattachement d'une boutique à un compte client ou artisan via `owner_customer_id` ou `owner_artisan_id`. Une boutique ne peut avoir qu'un seul propriétaire, conformément à T4.1.
- Le rôle `SELLER` est accordé à un client ou à un artisan propriétaire d'une boutique lors du chargement des détails d'utilisateur. Le rôle reste dérivé de la base, pas fourni par le client.
- Une base existante non vide sans historique Flyway est automatiquement baselinée en V1 : V1 est alors ignorée, mais V2 s'exécute. Sauvegarder la base et vérifier sa compatibilité avec V1 avant le premier démarrage.
- Les DTO publics sont des contrats prêts à l'emploi ; tout futur endpoint doit aussi appliquer l'authentification et les permissions côté serveur avant de renvoyer les DTO privés.

## Reprise recommandée

1. Terminer **T1.1** : compléter et valider le modèle PostgreSQL, notamment profils liés, services et autres tables encore absentes.
2. Vérifier si le schéma final exige de nouvelles migrations versionnées ; ne pas réécrire V1/V2 après application.
3. Terminer T1.1 et T1.4/T1.5 selon `TASKS.md`. T3.2 ajoute V4, T3.5 ajoute V5 et T4.1 ajoute V6 ; les uploads de photos restent reportés jusqu'au choix du stockage et de ses limites. T3.6 implémente les transitions de demande ; T3.7 vérifie les parcours et la confidentialité. T4.1 fournit les pages boutique client/artisan privées et publiques. Ajouter en T5.1 le test d’accès visiteur à l’endpoint réel de contact. T6.1/T6.2 restent propriétaires des coordonnées GPS et de la recherche par proximité.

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
