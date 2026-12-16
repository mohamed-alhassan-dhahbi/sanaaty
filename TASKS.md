# Sana3ty — Découpage en petites tâches

> Source : Cahier des charges global Sana3ty (v1.0, 12 décembre 2026)  
> Méthode : on avance **une tâche à la fois**. Chaque tâche est donnée, implémentée avec le skill approprié, puis **vérifiée ensemble** avant de passer à la suivante.  
> Statuts : `[ ]` à faire · `[~]` en cours · `[x]` vérifiée  

---

## Phase 0 — Cadrage & fondations

- [x] **T0.1** — Décisions produit en attente (§20) validées. *(décision produit)* — **Vérifiée le 2026-12-14.** Métiers/spécialités, catégories produits initiales, inscription par profil, vérification email/téléphone, 3 états produits distincts, demandes avec suivi complet, avis clients NON en V1, campagnes sponsorisées pilotes gratuites, Gemini API, documents juridiques. Règle d'accès : fiches publiques visibles par tous, contact & publication réservés aux utilisateurs connectés.
- [x] **T0.2** — Copier le pack `.claude/skills/` et `CLAUDE.md` à la racine du repo. *(software-architecture)* — **Vérifiée le 2026-12-14.** 12 skills installés dans `.claude/skills/` ; `CLAUDE.md` créé à la racine du dépôt.
- [x] **T0.3** — Figer l'architecture cible : Spring Boot (backend métier principal), NestJS (assistant IA), Next.js (web), Expo (mobile), PostgreSQL + PostGIS, Docker Compose. *(software-architecture)* — **Vérifiée le 2026-12-14.** Architecture du dépôt confirmée (`auth` + `users` existants conservés sur la branche `feature/auth`).

---

## Phase 1 — Base de données & socle backend

- [~] **T1.1** — Modèle PostgreSQL : tables comptes/rôles, profils artisan et boutique, métiers/spécialités, services, catégories produits, produits (+ 3 états distincts), images, demandes, favoris, signalements, campagnes, événements pub, journal admin, PostGIS. *(postgresql-database-architect)*  
- [x] **T1.2** — Migrations versionnées (Flyway) : V1 schéma initial, testées sur base vide et base existante. *(postgresql-database-architect)* — **Vérifiée le 2026-12-15.** Migration V1 ajoutée ; tests PostgreSQL réussis pour base vide et reprise d'une base existante avec conservation des données.
- [x] **T1.3** — Entités JPA + repositories Spring Boot alignés sur le schéma (User/Customer/Artisan/Shop...), DTO publics/privés séparés. *(springboot-expert)* — **Vérifiée le 2026-12-15.** Entités Artisan/Shop et repository Shop ajoutés, DTO publics sans coordonnées privées séparés des DTO privés ; migration V2 renomme le champ de mot de passe sans modifier V1.
- [ ] **T1.4** — Config Spring Boot : datasource, profil dev/test/prod, CORS, `.env.example`, erreurs centralisées, validation. *(springboot-expert, devops-deployment)*  
- [ ] **T1.5** — Tests socle : démarrage contexte, repositories, migrations. *(testing-qa-engineer)*  

---

## Phase 2 — Authentification & comptes (branche `feature/auth`)

- [x] **T2.1** — Inscription client / artisan / boutique via un seul système de compte, profils liés. *(springboot-expert, security-engineer)* — **Vérifiée le 2026-12-15.** AuthService implémenté avec `registerCustomer`, `registerArtisan`.  
- [x] **T2.2** — Connexion JWT, expiration de session, déconnexion ; mots de passe hashés. *(security-engineer)* — **Vérifiée le 2026-12-15.** AuthService implémenté avec `login` (identifiant=phone ou email).  
- [x] **T2.3** — Réinitialisation mot de passe + vérification e-mail. *(springboot-expert)* — **Vérifiée le 2026-12-15.** OTP e-mail via SMTP, connexion bloquée avant vérification, récupération du mot de passe ; tests backend réussis.
- [x] **T2.4** — Rôles & permissions côté serveur (visiteur, client, artisan, boutique/vendeur, admin), matrice rôle × ressource × action. *(security-engineer)* — **Vérifiée le 2026-12-15.** Routes publiques d'authentification limitées, contrôles par rôle activés, rôle vendeur dérivé d'une boutique liée au compte client ; tests d'accès 401/403 et autorités réussis.
- [x] **T2.5** — Profil personnel : consulter/modifier infos autorisées, désactivation/suppression. *(springboot-expert)* — **Vérifiée le 2026-12-15.** Endpoints `/api/users/me`, modification avec revalidation OTP si l'e-mail change, désactivation logique et tests des permissions/profils. Suppression physique non activée sans règle de conservation des données.
- [x] **T2.6** — Tests auth : identifiants invalides, compte suspendu, accès refusés (AC-02, AC-17). *(testing-qa-engineer)* — **Vérifiée le 2026-12-16.** Tests d'identifiants invalides, compte suspendu et autorisations 401/403 validés ; intégration MockMvc exécutée dans la suite complète sur PostgreSQL 18 temporaire (54 tests, 0 échec).

---

## Phase 3 — Artisans & services

- [x] **T3.1** — Catalogue métiers/spécialités : CRUD admin, activation/désactivation, catégories. *(springboot-expert)* — **Vérifiée le 2026-12-16.** Catalogue public des métiers/spécialités actifs et CRUD admin protégé par rôle ; le modèle retenu reste métier → spécialités, les catégories produits sont reportées à T4.2. 7 tests unitaires et le test d'autorisation MockMvc ont réussi dans la suite complète avec PostgreSQL temporaire.
- [x] **T3.2** — Profil artisan : création/édition (métier, spécialités, services, zone, photos, horaires), statut de vérification. *(springboot-expert)* — **Vérifiée le 2026-12-16.** Profil privé géré par l’artisan connecté : métier principal, spécialités, services, zones textuelles et horaires ; statut de vérification modifiable uniquement par admin. Upload de photos reporté au choix d’un stockage. Migration V4 et suite complète réussie : 54 tests, 0 échec sur PostgreSQL 18 temporaire.
- [x] **T3.3** — Fiche publique artisan + DTO public sans coordonnées privées. *(springboot-expert, security-engineer)* — **Vérifiée le 2026-12-16.** `GET /api/artisans/{artisanId}` est public pour les comptes actifs ; DTO sans e-mail ni téléphone, avec métier/spécialités actifs, services, zones textuelles et horaires. Tests complets : 59 réussis, 0 échec avec PostgreSQL 18 temporaire.
- [x] **T3.4** — Recherche artisans par métier/spécialité/mots-clés/ville, pagination. *(springboot-expert, intelligent-search-engineer)* — **Vérifiée le 2026-12-16.** Recherche publique avec filtres combinés, mots-clés dans les champs professionnels publics, ville partielle insensible à la casse, tri par pertinence et pagination (`page=0`, taille 20 par défaut, max 100). Suite complète : 64 tests, 0 échec sur PostgreSQL 18 temporaire.
- [x] **T3.5** — Demande de service : création client (description, lieu, période, photos), historique client. *(springboot-expert)* — **Vérifiée le 2026-12-16.** Création et historique client protégés, lieu privé, période facultative en dates, statut initial `NEW` ; migration V5. Upload photo différé jusqu’au choix du stockage. Suite complète : 72 tests, 0 échec sur PostgreSQL 18 temporaire.
- [x] **T3.6** — Gestion artisan des demandes : statuts nouvelle → consultée → acceptée/refusée/clôturée/annulée. *(springboot-expert)* — *AC-03, AC-09* — **Vérifiée le 2026-12-16.** Consultation et transitions protégées par rôle/propriété ; annulation possible par le client ou l’artisan tant que la demande est active. Suite complète : 79 tests, 0 échec sur PostgreSQL 18 temporaire.
- [x] **T3.7** — Tests : parcours artisan, transitions d'état, tentative de contact visiteur. *(testing-qa-engineer)* — **Vérifiée le 2026-12-16.** Tests des rôles et routes artisan, des transitions terminales, et de l’absence de téléphone/e-mail/WhatsApp dans la fiche publique. L’endpoint de contact n’existe pas encore ; son test d’accès sera ajouté en T5.1. Suite complète : 81 tests, 0 échec sur PostgreSQL 18 temporaire.

---

## Phase 4 — Marketplace : boutiques & produits

- [ ] **T4.1** — Profil boutique/vendeur (type ARTISAN ou BOUTIQUE sur le même compte), fiche publique visible par tous (même sans compte). Tout client connecté ou artisan connecté peut créer sa page boutique/boutique-vendeur et publier des produits sans rôle boutique séparé. *(springboot-expert)*  
- [ ] **T4.2** — Catégories produits (+ sous-catégories, parent) gérées par l'admin. *(springboot-expert)*  
- [ ] **T4.3** — Publication produit : nom, description, catégorie, prix DT (NUMERIC), état NEUF/OCCASION, disponibilité, photos (contrôle format/taille). *(springboot-expert, security-engineer)*  
- [ ] **T4.4** — Trois états distincts : publication (ACTIVE/PAUSED/SOLD/HIDDEN/DELETED), disponibilité (IN_STOCK/LOW_STOCK/ON_ORDER/OUT_OF_STOCK), modération (NORMAL/REPORTED/UNDER_REVIEW/REJECTED). *(springboot-expert)* — *AC-06, AC-18*  
- [ ] **T4.5** — Gestion vendeur : modifier ses annonces, pause/réactivation, prix, marquer vendu ; refus d'accès aux annonces d'autrui. *(springboot-expert)* — *AC-07*  
- [ ] **T4.6** — Catalogue public : recherche mots-clés, filtres (catégorie, prix, état, marque, disponibilité, type vendeur, localisation), tris, pagination. *(springboot-expert, intelligent-search-engineer)*  
- [ ] **T4.7** — Fiche produit détaillée (prix, état, disponibilité, vendeur, distance si calculable, statut vérification). *(springboot-expert)* — *AC-08*  
- [ ] **T4.8** — Favoris : produit/boutique/artisan, anti-doublon, privés. Visible uniquement aux utilisateurs connectés (client ou artisan) ; les visiteurs non connectés ne peuvent pas voir ni ajouter de favoris. *(springboot-expert)*  
- [ ] **T4.9** — Tests : publication, permissions vendeur, filtres, vendu non présenté comme disponible. *(testing-qa-engineer)*  

---

## Phase 5 — Contact, signalements & modération

- [ ] **T5.1** — Endpoint contact privé (téléphone/WhatsApp) réservé aux utilisateurs connectés (client ou artisan). Le visiteur sans compte voit les fiches publiques mais **jamais** les numéros ni les liens WhatsApp ; jamais dans les réponses publiques. *(security-engineer)* — *AC-02, AC-17*  
- [ ] **T5.2** — Signalement : motifs prédéfinis + autre libre, création d'un dossier, **sans suppression automatique**. *(springboot-expert)* — *AC-10*  
- [ ] **T5.3** — Admin : tableau de bord (comptes, contenus, signalements en attente), comptes activer/suspendre, statuts de vérification. *(springboot-expert)*  
- [ ] **T5.4** — Modération annonces/profils : masquer/restaurer, traiter signalements (en cours/traité/rejeté), note admin, journal d'activité. *(springboot-expert)* — *AC-11*  
- [ ] **T5.5** — Tests sécurité : matrice d'accès anonyme/client/artisan/vendeur/admin, IDOR, exposition de contacts. *(testing-qa-engineer, security-engineer)*  

---

## Phase 6 — Géolocalisation & proximité

- [ ] **T6.1** — Stockage coordonnées professionnelles/boutique (PostGIS), distinction adresse publique / zone desservie / coordonnées internes. *(postgresql-database-architect, geolocation-engineer)*  
- [ ] **T6.2** — Recherche par rayon + distance calculable, saisie manuelle ville/quartier si refus. *(geolocation-engineer)* — *AC-14*  
- [ ] **T6.3** — Tests : permission accordée/refusée, position indisponible, aucun résultat → élargir la zone. *(testing-qa-engineer)*  

---

## Phase 7 — Assistant IA (NestJS)

- [ ] **T7.1** — Choisir le fournisseur IA (comparatif quotas gratuits Gemini/Groq, confidentialité, français) et documenter le choix. *(ai-integration-engineer)*  
- [ ] **T7.2** — Scaffold NestJS : config, `.env` (clé serveur uniquement), garde-fous (limites de taille/fréquence, timeouts). *(nestjs-expert, devops-deployment)*  
- [ ] **T7.3** — API internes Spring Boot sécurisées pour la recherche (produits, boutiques, artisans, services) — contrats JSON + authentification de service. *(nestjs-expert, springboot-expert)*  
- [ ] **T7.4** — Orchestration : prompt → sortie structurée → validation stricte du schéma → filtres → appel Spring Boot → résultats réels uniquement. *(nestjs-expert, ai-integration-engineer)*  
- [ ] **T7.5** — Intentions : FIND_PRODUCT, FIND_SHOP, FIND_ARTISAN, FIND_SERVICE, FIND_PRODUCT_AND_SERVICE, ASK_CLARIFICATION, OUT_OF_SCOPE + questions de clarification. *(intelligent-search-engineer)*  
- [ ] **T7.6** — Classement pertinence puis proximité, fiches réelles, aucun résultat inventé ; mode dégradé = recherche classique si l'IA est indisponible. *(nestjs-expert)* — *AC-13, AC-15, AC-16*  
- [ ] **T7.7** — Tests : JSON invalide, injection de prompt, quota dépassé, timeout, absence de résultats, hors sujet. *(testing-qa-engineer)*  

---

## Phase 8 — Publicité & campagnes sponsorisées

- [ ] **T8.1** — Modèle campagne (type produit/boutique, cible, budget, période, statut BROUILLON→TERMINEE) + événements impression/clic. *(springboot-expert, postgresql-database-architect)*  
- [ ] **T8.2** — Création campagne vendeur, approbation/suspension admin, expiration automatique. *(springboot-expert)*  
- [ ] **T8.3** — Affichage « Sponsorisé » visible, campagnes expirées/compte suspendu exclues des résultats. *(springboot-expert)* — *AC-12*  
- [ ] **T8.4** — Tests : statuts, comptage d'événements, campagnes expirées non affichées. *(testing-qa-engineer)*  

---

## Phase 9 — Frontend web (Next.js) & mobile (Expo)

- [ ] **T9.1** — Design system + navigation (Services, Artisans, Marketplace, Boutiques, Assistant IA, espace personnel). *(ui-ux-design-expert)*  
- [ ] **T9.2** — Pages publiques : accueil, catalogue artisans/services, Marketplace + filtres, fiches artisan/produit/boutique. *(frontend-engineering)*  
- [ ] **T9.3** — Auth + redirection retour après connexion (« Contacter » → login → retour à la fiche). *(frontend-engineering)* — *AC-02*  
- [ ] **T9.4** — Espaces client / artisan / boutique : profil, favoris, demandes, gestion annonces, campagnes. *(frontend-engineering)*  
- [ ] **T9.5** — Admin : utilisateurs, contenus, signalements, modération, campagnes, statistiques, journal. *(frontend-engineering)*  
- [ ] **T9.6** — Écran assistant IA (résultats réels, clarification, aucun résultat, IA indisponible → recherche classique). *(frontend-engineering, ai-integration-engineer)*  
- [ ] **T9.7** — Mobile Expo : parité des parcours critiques, géolocalisation avec consentement. *(frontend-engineering, geolocation-engineer)*  
- [ ] **T9.8** — Tests E2E : rôles, responsive, erreurs API, session expirée, listes vides. *(testing-qa-engineer)*  

---

## Phase 10 — Notifications, qualité & mise en production

- [ ] **T10.1** — Notifications (nouvelle demande, changement de statut, alertes admin) — canal à valider en T0.1. *(springboot-expert)*  
- [ ] **T10.2** — Revue sécurité complète : matrice d'autorisation, uploads, CORS, rate limiting, secrets hors Git/logs. *(security-engineer)*  
- [ ] **T10.3** — Docker Compose final (Spring Boot + NestJS + PostgreSQL/PostGIS + frontend), health checks, reverse proxy HTTPS. *(devops-deployment)*  
- [ ] **T10.4** — Sauvegardes automatisées + test de restauration. *(devops-deployment, postgresql-database-architect)*  
- [ ] **T10.5** — Campagne de tests complète sur les 18 critères d'acceptation (AC-01 → AC-18), rapport avec risques résiduels. *(testing-qa-engineer)*  
- [ ] **T10.6** — Documentation : déploiement, rollback, variables d'environnement, limites connues, présentation finale. *(devops-deployment)*  

---

## Règles de travail (rappel CLAUDE.md)

1. Lire le cahier des charges et le code existant avant d'implémenter.  
2. Proposer un plan avant toute modification importante.  
3. Ne pas inventer une règle métier manquante : demander clarification.  
4. Préserver/documenter les contrats API.  
5. Tests ajoutés et exécutés ; signaler ceux non exécutés.  
6. Spring Boot = source de vérité métier ; NestJS n'accède jamais directement aux tables métier.  
7. Aucun déploiement en production ni suppression de données sans autorisation explicite.  
