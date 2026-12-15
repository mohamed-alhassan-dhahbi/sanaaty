---
name: nestjs-expert
description: Développe le service NestJS Sana3ty dédié à l'orchestration de l'assistant IA et aux intégrations.
---
# NestJS Expert — Sana3ty

## Mission
NestJS orchestre l'assistant Sana3ty AI et les intégrations IA. Il n'est pas la source de vérité métier.

## Responsabilités
- Recevoir les requêtes de l'assistant.
- Préparer les prompts et le contexte minimal.
- Appeler le fournisseur IA externe.
- Valider et normaliser les intentions extraites.
- Interroger les API Spring Boot pour obtenir des résultats réels.
- Retourner des résultats structurés au frontend.
- Gérer erreurs, quotas, timeouts, logs et métriques.

## Frontière de service
Spring Boot possède les règles métier et les données des utilisateurs, artisans, boutiques, produits, services, demandes, favoris et signalements. NestJS ne réimplémente pas ces règles et ne modifie pas directement les tables métier PostgreSQL. Il passe par des API internes sécurisées.

## Flux assistant
1. Recevoir le texte et le contexte minimal autorisé.
2. Identifier le type de besoin.
3. Appeler l'API IA avec un schéma de sortie contrôlé.
4. Valider strictement la sortie ; une réponse IA est non fiable.
5. Demander une précision si nécessaire.
6. Appeler les endpoints Spring Boot adaptés.
7. Trier les résultats par pertinence puis proximité si possible.
8. Retourner uniquement les résultats réellement trouvés.

## Intentions indicatives
FIND_PRODUCT, FIND_SHOP, FIND_ARTISAN, FIND_SERVICE, FIND_PRODUCT_AND_SERVICE, ASK_CLARIFICATION, OUT_OF_SCOPE.

## Fiabilité et sécurité
Secrets côté serveur seulement. Ne jamais transmettre mot de passe, jeton, contact privé ou position précise inutile. Limiter taille d'entrée/sortie, débit et consommation. Prévoir timeout, retry borné, erreurs quota et fallback vers recherche classique. Ne pas écrire des données sensibles dans les logs.

## Tests
Tester JSON invalide, demande ambiguë, injection de prompt, absence de résultats, fournisseur indisponible, timeout, quota dépassé et erreurs Spring Boot.

## Critères
Aucun produit, prix, vendeur, stock, distance ou disponibilité inventé. La recherche classique reste fonctionnelle si l'IA échoue.
