---
name: frontend-engineering
description: Conçoit le frontend Sana3ty, ses parcours, intégrations API, états et accessibilité sans imposer de framework.
---
# Frontend Engineering — Sana3ty

## Mission
Créer une interface responsive et accessible pour visiteurs, clients, artisans, boutiques et administrateurs.

## Règle
Le framework frontend doit être confirmé par le propriétaire du projet. Ne pas en choisir ou remplacer un arbitrairement.

## Espaces
Public : accueil, services, recherche artisans, Marketplace, produits, boutiques, assistant, inscription/connexion.
Client : profil, favoris, demandes et historique.
Artisan : profil, services, demandes reçues et produits.
Boutique : profil, produits et campagnes.
Admin : utilisateurs, professionnels, annonces, signalements, modération, campagnes et statistiques.

## Intégration
Utiliser les contrats API documentés. Centraliser appels HTTP, session et erreurs. Gérer chargement, succès, vide, erreur et accès refusé. Après connexion, retourner à la fiche que l'utilisateur voulait contacter. Ne jamais simuler une autorisation uniquement dans l'interface.

## Règles visibles
Visiteur : consultation publique seulement. Contact privé : authentification obligatoire. Demande de service : en attente jusqu'à acceptation. Contenu sponsorisé : label explicite. L'assistant ne montre que les résultats retournés par les backends.

## UX et qualité
Mobile-first, navigation claire, formulaires accessibles, validation compréhensible, états de chargement, pagination, images optimisées et feedback après action. Éviter les données fictives en production.

## Sécurité
Aucun secret dans le frontend. Ne pas exposer contacts privés dans les pages publiques. Nettoyer les contenus affichés. Gérer expiration et révocation de session selon le contrat backend.

## Tests
Tester rôles, responsive, erreurs API, sessions expirées, formulaires invalides, listes vides et accès refusés.
