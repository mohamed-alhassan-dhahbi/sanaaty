# Sana3ty — Instructions globales Claude Code

## Produit
Sana3ty met en relation clients, artisans et boutiques, propose un catalogue de produits neufs et d'occasion et un assistant de recherche intelligent.

## Architecture obligatoire
- Spring Boot : backend métier principal et source de vérité.
- NestJS : orchestration de l'assistant IA et intégrations IA.
- PostgreSQL : base centrale.
- Frontend : technologie à valider séparément, sans choix arbitraire.

## Frontières
NestJS interroge Spring Boot via API internes sécurisées. NestJS ne modifie pas directement les tables métier. Ne pas dupliquer les règles métier. L'IA interprète les demandes ; les résultats viennent des données réelles Sana3ty.

## Règles V1
- Visiteurs : consultation publique, sans contacts privés.
- Contact : authentification obligatoire.
- Un artisan peut aussi publier des produits.
- Un compte client simple ne publie pas en V1.
- Marketplace sans panier, paiement produit, livraison, remboursement ou commission.
- Un signalement ne supprime pas automatiquement une annonce.
- Contenus sponsorisés clairement étiquetés.
- Géolocalisation facultative, saisie manuelle disponible.

## Méthode de travail
1. Lire le cahier des charges et les fichiers existants.
2. Résumer le besoin, dépendances et hypothèses.
3. Proposer un plan avant modification importante.
4. Ne pas inventer une règle métier manquante : demander clarification.
5. Préserver ou documenter les changements de contrats API.
6. Ajouter et exécuter les tests.
7. Signaler les tests non exécutés et risques résiduels.
8. Ne jamais prétendre qu'une commande a réussi sans résultat observé.

## Sécurité et qualité
Validation et permissions côté serveur ; aucun secret ou contact privé dans frontend/logs ; sorties IA validées ; migrations versionnées ; pas de complexité prématurée. Ne pas supprimer de données ni déployer en production sans autorisation.
