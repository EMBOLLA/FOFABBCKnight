# Contribuer

## Branches

`main` reste toujours démontrable. Chaque changement passe par une branche courte et une pull request relue par un autre membre.

Nom de branche : `type/sujet`, par exemple `feat/choix-question`.

## Commits

Format [Conventional Commits](https://www.conventionalcommits.org/fr/) :

```text
feat(engine): choisir la question par gain d'information
fix(api): refuser une réponse à une question périmée
docs(moteur): préciser le seuil de confiance
```

Portées : `engine`, `api`, `data`, `web`, `unity`, `contract`.

## Règles

- **Contrat d'abord.** Un changement d'API commence dans `contracts/openapi.yaml`, et la même pull request adapte le serveur et les clients existants.
- **Prolog.** Un module par fichier, prédicats exportés documentés en PlDoc, pas de `assertz/1` hors de `games.pl` et `proposals.pl`, pas de coupure sans raison claire.
- **TypeScript.** Mode strict, pas de `any`, types de retour explicites.
- **Unity.** Une scène n'est modifiée que par une personne à la fois : les conflits de scène se fusionnent très mal.
- **Contenu.** Suivre les [règles de contenu](docs/donnees.md#règles-de-contenu).

## Avant de demander une revue

- Les tests du serveur passent : `swipl apps/server/tests/run.pl`.
- Dans `apps/web`, `pnpm lint`, `pnpm typecheck` et `pnpm test` passent.
- Après un changement du contrat, `pnpm api:types` a régénéré les types. Après un changement de la mascotte, `pnpm mascot` a régénéré le `.riv`.
- La documentation touchée par le changement est à jour.
- Aucun secret ni fichier généré n'est inclus.
