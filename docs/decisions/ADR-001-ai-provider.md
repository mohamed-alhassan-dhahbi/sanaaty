# ADR-001 — Choix du fournisseur IA pour l'assistant Sana3ty (V1)

- **Statut** : Acceptée (alignée sur T0.1)
- **Date** : 2026-12-22
- **Tâche** : T7.1

## Contexte

L'assistant IA Sana3ty (service NestJS) doit interpréter des demandes en langage naturel (français, et potentiellement arabe/derja tunisienne) pour produire une **sortie JSON structurée** (intention + filtres de recherche).  
Spring Boot reste la source de vérité métier : le modèle IA **n'est jamais interrogé comme base de données** et ne peut inventer ni produits, ni prix, ni vendeurs, ni disponibilités, ni distances.

Aucun grand modèle local n'est hébergé sur le VPS en V1.

## Comparatif synthétique (Gemini API vs Groq)

> [!NOTE]
> Les quotas gratuits, tarifs et conditions d'utilisation évoluent fréquemment. Les limites exactes doivent être revérifiées avant toute mise en production.

| Critère | Google Gemini API (ex. Flash / Flash-Lite) | Groq Cloud (ex. Llama / Mixtral) |
|---|---|---|
| **Sortie structurée JSON** | Support natif (`responseSchema` / mode JSON structuré) fiable pour les schémas stricts. | Support JSON mode / tool calling selon le modèle, parfois plus sensible aux écarts de schéma. |
| **Qualité français & dialectes** | Très bonne maîtrise du français et bonne compréhension multilingue (arabe / translittération derja). | Bonne maîtrise du français ; qualité variable sur l'arabe / derja selon le modèle ouvert choisi. |
| **Latence** | Rapide sur la famille Flash (adapté à un assistant interactif). | Très faible latence grâce à l'inférence LPU. |
| **Offre gratuite / prototypage** | Free tier disponible pour dev/MVP (soumis à limites RPM/RPD par modèle et projet). | Free tier disponible pour dev/MVP (soumis à limites RPM/TPM/RPD). |
| **Confidentialité / données** | Attention aux conditions du *free tier* : selon la politique Google, les requêtes gratuites peuvent être utilisées pour améliorer les modèles (à désactiver en passant en *paid tier* pour la prod). | Politiques de rétention limitées sur l'API ; vérifier les clauses contractuelles courantes avant prod. |
| **Décision produit initiale (T0.1)** | Validée en T0.1 (**Gemini API**). | Non retenue comme fournisseur principal en V1. |

## Décision

1. **Fournisseur principal V1 : Google Gemini API (modèle Flash)**, en cohérence avec la décision produit T0.1 et son support natif de la sortie JSON structurée et du français/multilingue.
2. **Abstraction fournisseur obligatoire dans NestJS** : l'orchestration dépend d'une interface interne (`AiIntentProvider`) afin de pouvoir basculer vers **Groq** ou tout autre fournisseur compatible si les quotas, coûts ou conditions changent.
3. **Confidentialité minimale** :
   - Clé API stockée uniquement côté serveur (`.env`, jamais exposée au frontend/mobile ni commitée).
   - Aucun mot de passe, jeton JWT, téléphone privé, e-mail, adresse privée ou coordonnée GPS exacte n'est envoyé au modèle.
   - Seule la requête utilisateur (tronquée à une longueur maximale) et le contexte public minimal sont transmis.
   - Logs sans texte brut contenant des données personnelles sensibles.
4. **Résilience & maîtrise des coûts** :
   - Validation stricte du JSON retourné côté NestJS (le modèle est non fiable).
   - Timeouts courts, retry borné (maximum 1 tentative sur erreur transitoire), limite de débit (rate limiting).
   - **Mode dégradé obligatoire** : en cas de timeout, quota dépassé, erreur fournisseur ou JSON invalide, NestJS renvoie un indicateur de repli permettant l'utilisation immédiate de la **recherche classique Spring Boot**.

## Risques résiduels

- Les conditions du free tier Gemini (quotas et usage des données) ne sont pas adaptées telles quelles à une mise en production commerciale : prévoir la bascule vers un compte facturé avec clauses de non-réentraînement avant ouverture publique.
- Les requêtes en derja tunisienne devront être testées sur un jeu d'exemples réels en T7.7.
