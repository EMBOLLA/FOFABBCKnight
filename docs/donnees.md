# Données

La base de connaissances est un ensemble de faits Prolog versionnés dans Git, sous `apps/server/data/`.

## Format

```prolog
% characters.pl : character(Id, Nom)
character(zidane, "Zinédine Zidane").

% questions.pl : question(Id, Texte)
question(foot, "Ton personnage est-il lié au football ?").

% traits.pl : trait(Personnage, Question, ProbabilitéDeOui)
trait(zidane, foot, 1.0).
```

Les identifiants sont en minuscules, sans accent, avec des `_`. Un identifiant publié ne change plus.

## Choisir une valeur

La valeur décrit ce que **répondrait un joueur**, pas la vérité encyclopédique.

| Valeur | Sens |
|---|---|
| 1.0 | Oui, sans ambiguïté |
| 0.7 | Plutôt oui |
| 0.5 | Vraiment partagé : ne pas écrire le trait |
| 0.3 | Plutôt non |
| 0.0 | Non, sans ambiguïté |

## Le risque principal : une base trop creuse

L'univers mélange réel et fiction, ce qui demande des questions très variées. Or un trait absent n'apporte aucune information : avec trop de trous, le moteur ne départage plus personne.

- **Objectif V1 :** environ 100 personnages et 60 questions.
- **Couverture :** au moins 80 % des traits remplis pour chaque personnage.
- **Répartition :** commencer par quatre familles équilibrées (jeux vidéo, anime et films, histoire, sport et musique).
- **Distinction :** deux personnages ne doivent jamais avoir les mêmes traits.

Remplir 100 × 60 cases représente jusqu'à 6 000 valeurs. C'est le plus gros poste de travail du projet, à répartir dans l'équipe dès le début.

En théorie, distinguer 100 personnages demande au moins 7 questions oui/non parfaites. En pratique il en faudra davantage.

## Règles de contenu

- Une question porte sur une seule idée et se comprend sans contexte.
- Pas de double négation.
- Pas de question valable pour un seul personnage, sauf pour départager deux personnages proches.
- Personnes réelles : personnalités publiques uniquement, avec des faits publics et neutres. Pas de santé, de religion, d'orientation sexuelle, d'opinion politique ni de rumeur.

## Ajouter un personnage

1. L'ajouter dans `characters.pl` et renseigner ses traits dans `traits.pl`.
2. Trouver une image sous licence libre, par exemple sur Wikimedia Commons, la recadrer en 480 × 600 et la placer dans `apps/web/public/characters/`.
3. L'ajouter dans `apps/web/src/data/characters.json`, dans le même ordre, avec l'auteur, la licence et la source.

Un test du client web échoue si les deux listes diffèrent ou s'il manque une image ou un crédit. Ne pas utiliser d'image officielle de jeu, de film ou d'anime : le dépôt est public.

## Contrôles automatiques

Au démarrage et dans les tests, `knowledge.pl` vérifie :

- l'unicité des identifiants et des couples personnage-question ;
- que chaque trait vise un personnage et une question existants ;
- que chaque valeur est comprise entre 0 et 1 ;
- que deux personnages n'ont pas les mêmes traits.

Une erreur empêche le démarrage. Une couverture sous 80 % affiche seulement un avertissement.

## Propositions des joueurs

Quand le jeu perd, le joueur peut donner le nom de son personnage et, s'il le souhaite, une question qui l'aurait distingué, avec sa réponse.

```mermaid
flowchart LR
    J[Joueur] -->|POST /proposals| V[(var/proposals.db)]
    V --> M[Outil de modération]
    M -->|refus| R[Marquée refusée]
    M -->|accord| D[Ajout dans data/]
    D --> PR[Pull request et revue]
```

1. Le serveur stocke la proposition avec `library(persistency)`, ainsi que les réponses données pendant la partie.
2. Un membre de l'équipe la traite avec l'outil en ligne de commande. Il choisit l'identifiant et corrige le texte.
3. L'outil préremplit les traits à partir des réponses de la partie. Le modérateur complète le reste.
4. Les faits ajoutés dans `data/` passent en revue comme du code.

Une proposition n'influence donc jamais le jeu avant validation humaine.
