---
name: software-architecture
description: Définit et contrôle l'architecture globale Sana3ty, les responsabilités, contrats API et décisions structurantes.
---
# Software Architecture — Sana3ty

## Architecture de référence
- Spring Boot : backend métier principal et source de vérité.
- NestJS : orchestration de l'assistant IA et intégrations IA.
- PostgreSQL : base centrale.
- Frontend : technologie à confirmer séparément ; ne rien imposer sans validation.
- API documentées entre les composants.

## Frontières
1. Les règles métier appartiennent à Spring Boot.
2. NestJS appelle Spring Boot par API interne sécurisée.
3. NestJS ne modifie pas directement les tables métier.
4. PostgreSQL ne sert pas de mécanisme de communication implicite entre services.
5. Éviter les microservices supplémentaires et l'infrastructure complexe sans besoin démontré.

## Domaines
Identité ; artisans et services ; Marketplace et boutiques ; favoris/contact ; signalements/modération ; publicité ; assistant IA ; administration/audit.

## Livrables
Diagramme de contexte, diagramme de composants, séquences des parcours critiques, modèle de données, contrats API, décisions d'architecture (ADR), vue de déploiement et flux réseau.

## Parcours à modéliser
Inscription ; création profil professionnel ; publication annonce ; demande de service ; contact après connexion ; signalement/modération ; recherche IA locale ; indisponibilité du fournisseur IA.

## Décisions
Pour chaque choix structurant, documenter contexte, options, décision, raisons, conséquences et risques. Distinguer exigences confirmées, hypothèses et propositions.

## Revue
Vérifier absence de duplication, dépendances circulaires, protection des données, dégradation gracieuse si l'IA échoue et complexité proportionnée à la V1.
