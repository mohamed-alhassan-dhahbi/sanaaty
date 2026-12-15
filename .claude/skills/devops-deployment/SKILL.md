---
name: devops-deployment
description: Prépare les environnements, conteneurs, déploiements, sauvegardes et surveillance de Sana3ty.
---
# DevOps & Deployment — Sana3ty

## Mission
Rendre Sana3ty déployable de façon reproductible, sécurisée et adaptée aux ressources VPS.

## Environnements
Développement, test/recette et production doivent être isolés, notamment leurs secrets et données.

## Conteneurs
Images maintenues et versions explicites ; processus non privilégiés ; health checks ; redémarrage maîtrisé ; volumes persistants ; PostgreSQL non exposé publiquement sans justification.

## Configuration
Documenter variables d'environnement et fournir `.env.example` sans valeurs réelles. Secrets IA côté serveur. Configurer URLs internes, CORS, ports et profils par environnement.

## Déploiement
HTTPS en production, reverse proxy testé, migrations contrôlées, procédure de rollback, vérification de santé et logs sans données sensibles. Ne jamais déployer en production sans autorisation explicite.

## PostgreSQL
Sauvegardes automatisées, rétention définie et restauration testée périodiquement. Surveiller espace disque, connexions et requêtes lentes.

## Ressources
Mesurer CPU, RAM, disque et réseau. L'API IA externe évite le modèle local lourd, mais les services, DB, images et conteneurs consomment des ressources. Prévoir limites et alertes.

## Livrables
Dockerfiles/orchestration retenue, guide déploiement, rollback, sauvegarde/restauration, configuration et diagnostic.

## Acceptation
Environnement reproductible, secrets protégés, health checks opérationnels et sauvegarde restaurable.
