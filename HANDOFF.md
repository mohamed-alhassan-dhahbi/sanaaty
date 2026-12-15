# Guide de transmission (Handoff) — Sana3ty

> Mise à jour : 2026-12-15. Ce document résume les changements vérifiés et les points de reprise pour le binôme.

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

### Matrice d'autorisation V1

| Ressource / action | Visiteur | Client simple | Artisan | Vendeur (client avec boutique) | Admin |
|---|---|---|---|---|---|
| Consulter les annonces et fiches publiques | Lecture publique | Lecture publique | Lecture publique | Lecture publique | Lecture publique |
| Inscription / connexion / vérification e-mail | Inscription client ou artisan, connexion et récupération | Actions de son compte | Actions de son compte | Actions de son compte | Connexion seulement ; aucune inscription admin publique |
| Coordonnées privées de contact | Refusé | Après connexion | Après connexion | Après connexion, via son rôle client | Non accordé par défaut |
| Favoris | Refusé | Gérer ses favoris | Gérer ses favoris | Gérer ses favoris comme client | Non accordé par défaut |
| Demandes de service | Refusé | Créer et consulter les siennes | Voir et traiter celles qui lui sont adressées | Comme client, pas comme boutique | Hors périmètre de cette tâche |
| Boutique et produits | Lecture publique | Pas de publication sans boutique/rôle vendeur | Gérer ses propres produits | Gérer sa propre boutique et ses produits | Modération prévue dans les tâches admin |
| Administration et modération | Refusé | Refusé | Refusé | Refusé | Réservé à l'admin |

Cette matrice décrit les permissions à appliquer aux endpoints métier quand ils seront développés. À ce jour, les routes catalogue, contact, favoris, demandes et administration n'existent pas encore ; les endpoints présents ne doivent donc pas être considérés comme implémentés par cette matrice. Chaque futur endpoint privé doit combiner contrôle du rôle **et** vérification de propriété de la ressource (anti-IDOR).

## Points à ne pas perdre de vue

- **T1.1 reste en cours.** Le schéma V1 reflète le modèle présent dans le dépôt, pas tout le périmètre métier prévu (services, images, campagnes, journal admin, PostGIS métier, etc.).
- Le mapping actuel de `Shop` suit V1 : `owner_customer_id` référence `customers`. Cela ne permet pas encore de rattacher une boutique directement à un profil artisan. Les règles T2.1/T4.1 parlent de comptes/profils liés ; clarifier cette différence en terminant T1.1, sans modifier la règle métier par supposition.
- Le rôle `SELLER` est actuellement accordé uniquement à un compte client propriétaire d'une boutique existante. Le rattachement d'une boutique à un profil artisan reste bloqué par le schéma actuel et doit être résolu dans T1.1 ; un artisan garde ses permissions de publication via `ROLE_ARTISAN`.
- Une base existante non vide sans historique Flyway est automatiquement baselinée en V1 : V1 est alors ignorée, mais V2 s'exécute. Sauvegarder la base et vérifier sa compatibilité avec V1 avant le premier démarrage.
- Les DTO publics sont des contrats prêts à l'emploi ; tout futur endpoint doit aussi appliquer l'authentification et les permissions côté serveur avant de renvoyer les DTO privés.

## Reprise recommandée

1. Terminer **T1.1** : compléter et valider le modèle PostgreSQL, notamment profils liés, services et autres tables encore absentes.
2. Vérifier si le schéma final exige de nouvelles migrations versionnées ; ne pas réécrire V1/V2 après application.
3. Continuer avec T1.4/T1.5 selon `TASKS.md`, puis T2.6. Appliquer les permissions et contrôles de propriété de cette matrice dans les endpoints métier suivants.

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
