# Architecture

## Principe

Toute l'intelligence du jeu est dans le serveur Prolog. Les clients affichent un état et renvoient la réponse du joueur ; ils ne calculent ni probabilité ni condition de victoire. C'est ce qui permet d'ajouter un client sans toucher au moteur.

## Arborescence cible

```text
apps/
  server/
    main.pl            Point d'entrée : configuration et démarrage
    play.pl            Jeu dans le terminal
    src/
      engine.pl        Calcul probabiliste, sans effet de bord
      knowledge.pl     Accès aux faits et contrôles de cohérence
      rules.pl         Règles d'une partie, sans effet de bord
      games.pl         Parties en cours, verrous, expiration
      proposals.pl     Propositions persistées
      api.pl           Routes, validation des entrées, JSON
      moderation.pl    Outil en ligne de commande
    data/
      characters.pl
      questions.pl
      traits.pl
    tests/             Tests plunit
    var/               Propositions reçues, ignoré par Git
  web/
    src/lib/api/       Types générés du contrat et appels HTTP
    src/lib/game/      État de la partie et répliques de Keysha
    src/components/    Écrans du jeu et composants shadcn/ui
    src/data/          Portraits et crédits des personnages
    scripts/mascot/    Dessin et animation de la mascotte
    public/            Portraits et fichier Rive
  unity/               Projet Unity
contracts/
  openapi.yaml         Contrat commun aux clients
docs/
```

## Dépendances entre modules

```mermaid
flowchart TD
    api --> games
    api --> proposals
    games --> rules
    play --> rules
    play --> knowledge
    rules --> engine
    rules --> knowledge
    proposals --> knowledge
    moderation --> proposals
    moderation --> knowledge
```

`engine.pl` ne dépend d'aucun autre module : il reçoit en arguments la distribution courante et un prédicat qui donne les traits, puis renvoie la nouvelle distribution. Il se teste donc sans serveur HTTP ni base réelle.

`rules.pl` porte les règles : statuts, seuils et fin de partie. Une partie y est un terme immuable, et chaque action en renvoie une nouvelle. Le terminal et l'API partagent ce module ; `games.pl` n'ajoute que le stockage, la concurrence et l'expiration.

## Cycle d'une partie

```mermaid
stateDiagram-v2
    [*] --> asking
    asking --> asking : réponse, confiance insuffisante
    asking --> guessing : seuil atteint ou plus de question
    guessing --> won : personnage confirmé
    guessing --> asking : refusé, il reste des essais et des questions
    guessing --> guessing : refusé, il reste des essais mais plus de question
    guessing --> lost : refusé, plus d'essai ou de candidat
    won --> [*]
    lost --> [*]
```

Exemple d'échange :

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Serveur Prolog
    C->>S: POST /games
    S-->>C: 201, asking + première question
    C->>S: POST /games/{id}/answers
    S-->>C: 200, asking + question suivante
    C->>S: POST /games/{id}/answers
    S-->>C: 200, guessing + personnage
    C->>S: POST /games/{id}/guesses (correct: false)
    S-->>C: 200, lost
    C->>S: POST /proposals
    S-->>C: 201, proposition en attente
```

Toutes les routes sont préfixées par `/api/v1`. Chaque réponse de jeu renvoie l'**état complet** de la partie : un client qui redémarre récupère tout avec `GET /games/{id}`.

## Concurrence et durée de vie

- Le serveur HTTP de SWI-Prolog est multi-thread. Chaque partie stockée porte un numéro de version. `games.pl` calcule le coup hors verrou, puis ne publie le résultat que si la version n'a pas changé. Le verrou global (`with_mutex/2`) ne protège que ces accès très courts. Sur deux requêtes simultanées, l'une réussit et l'autre reçoit `409`.
- Le client renvoie l'identifiant de la question à laquelle il répond. S'il ne correspond pas à la question courante, le serveur répond `409` : un double-clic ne compte pas deux fois.
- Les parties vivent en mémoire et expirent après 30 minutes d'inactivité. Un redémarrage du serveur les perd, ce qui est accepté en V1.

## Sécurité

Le serveur n'a pas d'authentification et écoute par défaut sur `localhost`. Il ne doit pas être exposé sur Internet en l'état.

- Aucun texte reçu n'est interprété comme un terme Prolog : pas de `read_term/2`, `term_to_atom/2` ni `assertz/1` sur une entrée brute.
- Les valeurs du corps restent des chaînes, comparées aux valeurs attendues. Seuls l'identifiant de partie de l'URL et les clés JSON deviennent des atomes, créés par les bibliothèques HTTP et récupérés par le ramasse-miettes.
- L'identifiant de partie est un UUID aléatoire : on ne peut pas deviner celui d'un autre joueur.
- Les textes libres restent des chaînes, avec une longueur maximale fixée par le contrat.
- Le corps d'une requête est limité à 4 Kio et le serveur à 1 000 parties simultanées.
- La modération passe par la ligne de commande : aucune route d'administration n'est exposée.
- CORS n'autorise que les origines listées dans `KEYSHANATOR_ORIGINS`, `http://localhost:3000` par défaut. Il concerne le client web et un éventuel export Unity WebGL, pas un exécutable Unity natif.

## Points d'attention par client

**Web.** Les types TypeScript sont générés depuis `openapi.yaml`, jamais recopiés à la main. L'état est modélisé en union discriminée sur `status`. L'adresse de l'API se règle avec `NEXT_PUBLIC_API_URL`.

Keysha, la mascotte, est un fichier Rive piloté par deux entrées : `mood` (attente, réflexion, proposition, victoire, défaite) et `talking`. `speech.ts` déduit son humeur et sa réplique de l'état de la partie. Le moteur Rive est servi localement, sans CDN, pour que la démo marche hors ligne.

**Unity.** Utiliser `UnityWebRequest` et Newtonsoft Json (`com.unity.nuget.newtonsoft-json`) : `JsonUtility` gère mal les champs `null` présents dans le contrat. L'URL du serveur est configurable, pas codée en dur.

**Unreal.** Prévu après la V1, avec les modules `HTTP` et `Json` du moteur. Aucun changement de contrat n'est attendu.
