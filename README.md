# Keyshanator

Jeu de devinettes inspiré d'Akinator : le joueur pense à un personnage, réel ou fictif, et le moteur le retrouve en posant des questions.

Le moteur est écrit en **SWI-Prolog** et expose une API HTTP/JSON. Tout client capable d'envoyer une requête HTTP peut s'y brancher : web, Unity, et plus tard Unreal.

> **État :** jalon 3 terminé. Le jeu se joue dans le navigateur, dans le terminal ou par l'API, avec 23 personnages. Le client Unity et les propositions de joueurs restent à écrire.

## Vue d'ensemble

```mermaid
flowchart LR
    Web["Web<br/>Next.js + TypeScript"] -->|HTTP/JSON| API
    Unity["Unity<br/>C#"] -->|HTTP/JSON| API
    Unreal["Unreal<br/>après la V1"] -.->|HTTP/JSON| API
    subgraph Prolog["Serveur SWI-Prolog"]
        API[API HTTP] --> Parties[Parties en cours]
        Parties --> Moteur[Moteur probabiliste]
        Moteur --> Base[(Faits .pl)]
        API --> Props[(Propositions)]
    end
```

## Périmètre de la V1

| Inclus | Exclu |
|---|---|
| Moteur probabiliste tolérant aux erreurs du joueur | Comptes et authentification |
| Clients web et Unity | Client Unreal |
| Proposition d'un personnage quand le jeu perd | Apprentissage automatique sans validation |
| Démo complète en local, sans réseau | Hébergement public |

## Documentation

| Document | Contenu |
|---|---|
| [Architecture](docs/architecture.md) | Composants, arborescence, cycle d'une partie, sécurité |
| [Moteur](docs/moteur.md) | Formules, choix des questions, exemple chiffré |
| [Données](docs/donnees.md) | Format des faits, règles de contenu, validation des propositions |
| [Contrat d'API](contracts/openapi.yaml) | Référence OpenAPI, source de vérité pour tous les clients |
| [Décisions](docs/decisions.md) | Choix structurants, alternatives écartées et leur coût |
| [Feuille de route](docs/roadmap.md) | Jalons, répartition du travail, questions ouvertes |
| [Contribuer](CONTRIBUTING.md) | Branches, commits, revue |

## Prérequis

- SWI-Prolog 10
- Node.js 22 et pnpm, pour le client web
- Unity avec Git LFS, pour le client Unity (version à fixer en équipe)

## Démarrer

Une fois par machine, activer Git LFS :

```shell
git lfs install
```

Jouer dans le terminal :

```shell
swipl apps/server/play.pl
```

Lancer le serveur, sur le port 8080 ou celui de `KEYSHANATOR_PORT` :

```shell
swipl apps/server/main.pl
```

Lancer le client web, dans un second terminal, puis ouvrir http://localhost:3000 :

```shell
pnpm --dir apps/web install
pnpm --dir apps/web dev
```

Jouer un premier coup par l'API :

```shell
curl -X POST http://localhost:8080/api/v1/games
```

Lancer les tests :

```shell
swipl apps/server/tests/run.pl
```

## Licence

Le code suit la [LICENSE](LICENSE). Les portraits de `apps/web/public/characters` n'en font pas partie : chacun garde sa licence Wikimedia Commons, indiquée dans [characters.json](apps/web/src/data/characters.json) et affichée dans le jeu.
