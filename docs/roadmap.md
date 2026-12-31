# Feuille de route

Chaque jalon se termine par quelque chose de démontrable. Les jalons 0 à 3 sont terminés ; le suivant est le jalon 4.

| Jalon | Contenu | Terminé quand |
|---|---|---|
| 0. Socle | Arborescence, `.gitignore`, Git LFS, tests lancés en CI | Un test plunit passe en CI |
| 1. Moteur | `engine.pl`, `knowledge.pl`, base de 20 personnages | Une partie se joue dans le terminal |
| 2. API | Routes de jeu du contrat (sauf `/proposals`, jalon 5), parties, concurrence, expiration | Une partie complète se joue par requêtes HTTP |
| 3. Web | Écrans accueil, question, proposition, fin | Une partie complète se joue dans le navigateur |
| 4. Unity | Même parcours, mise en scène du personnage | Une partie complète se joue dans Unity |
| 5. Propositions | Route, formulaire web, outil de modération | Un personnage proposé devient jouable après validation |
| 6. Réglage | 100 personnages, simulation, ajustement des seuils | Taux de victoire simulé mesuré et documenté |
| 7. Soutenance | Rapport, script de démo, répétition hors ligne | La démo tourne sur une machine sans réseau |

La saisie des personnages avance en continu à partir du jalon 1. **Si le temps manque**, réduire dans cet ordre : modération, richesse visuelle Unity, nombre de personnages.

Après la V1 : client Unreal, règles de déduction, mode Twitch où le chat vote.

## Répartition du travail

Le découpage suit les modules, pour limiter les conflits.

| Lot | Dossiers | Dépend de |
|---|---|---|
| Moteur | `engine.pl`, `rules.pl`, tests, simulation | Rien |
| Serveur | `api.pl`, `games.pl`, `proposals.pl` | Contrat, moteur |
| Web | `apps/web` | Contrat |
| Unity | `apps/unity` | Contrat |
| Contenu | `apps/server/data` | Format des faits |

Chaque membre prend aussi une part du contenu.

## Correspondance avec le rapport

| Partie du rapport | Source |
|---|---|
| Contexte et périmètre | [README](../README.md) |
| Conception | [Architecture](architecture.md), [Décisions](decisions.md) |
| Algorithme | [Moteur](moteur.md) |
| Données | [Données](donnees.md) |
| Résultats | Simulation du jalon 6 |
| Limites et suites | Coûts listés dans les [décisions](decisions.md) |

## Questions ouvertes

- [ ] Date de rendu, pour dater les jalons
- [ ] Nombre de membres et attribution des lots
- [ ] Autorisation de l'école pour un moteur probabiliste plutôt que purement logique
- [ ] Version de Unity commune à l'équipe
