# Moteur

Le moteur maintient une probabilité pour chaque personnage. Chaque réponse la met à jour ; la question suivante est celle qui réduit le plus l'incertitude.

## Pourquoi pas de l'élimination logique

La version naturelle en Prolog élimine les personnages incompatibles avec chaque réponse. Une seule erreur du joueur, ou un seul fait discutable dans la base, élimine alors le bon personnage pour de bon. Ici, une réponse inattendue fait baisser un score sans jamais l'annuler.

## Données d'entrée

`trait(Personnage, Question, P)` donne la probabilité `P`, entre 0 et 1, qu'un joueur réponde « oui » à cette question pour ce personnage. Un trait absent vaut `0.5` : il ne favorise ni le oui ni le non.

On borne `P` pour qu'aucune réponse ne soit impossible, avec un taux d'erreur ε = 0,05 :

```text
p = ε + (1 - 2ε) × P
```

## Mise à jour après une réponse

Chaque réponse a un poids `w` :

| Réponse | Code API | w |
|---|---|---|
| Oui | `yes` | 1 |
| Probablement | `probably` | 0,75 |
| Je ne sais pas | `unknown` | aucune mise à jour |
| Probablement pas | `probably_not` | 0,25 |
| Non | `no` | 0 |

Vraisemblance de la réponse pour un personnage `c` :

```text
L(c) = w × p + (1 - w) × (1 - p)
```

Nouvelle distribution, renormalisée à chaque étape :

```text
P'(c) = P(c) × L(c) / Σ P(k) × L(k)
```

Au départ, tous les personnages sont équiprobables. Le calcul suppose les questions indépendantes entre elles. C'est faux en pratique (« est humain » et « est un animal » sont liées), ce qui rend le moteur trop sûr de lui quand des questions se recoupent. On l'accepte en V1 et on évite les questions redondantes dans la base.

## Choix de la question

Incertitude de la distribution, en bits :

```text
H = - Σ P(c) × log2(P(c))
```

Pour chaque question **pas encore posée**, on calcule le gain attendu, en simulant un « oui » et un « non » :

```text
gain(q) = H - P(oui) × H(après oui) - P(non) × H(après non)
```

On pose la question au gain maximal. À gain égal, on prend la première par identifiant, pour des tests et une démo reproductibles.

Une question déjà posée doit être exclue explicitement : son gain calculé reste positif, car le modèle la traite comme une nouvelle réponse indépendante.

Coût d'un tour : environ `personnages × questions`. À mesurer dès que la base dépasse quelques centaines de personnages.

## Quand proposer un personnage

| Paramètre | Valeur initiale |
|---|---|
| Seuil de confiance | 0,80 |
| Questions maximum | 25 |
| Propositions maximum | 3 |
| Gain minimal d'une question | 0,02 bit |

Le moteur propose le personnage le plus probable dès que le seuil est atteint, ou quand il n'a plus de question utile à poser. Le gain minimal évite les questions absurdes : sans lui, départager César et Napoléon passait par « est-il lié au football ? ». Si le joueur refuse, ce personnage est retiré, la distribution est renormalisée et la partie continue. Elle est perdue après trois refus, ou s'il ne reste aucun candidat.

Ces valeurs sont des points de départ, à régler par simulation.

## Exemple chiffré

Résultats obtenus en exécutant ces formules dans SWI-Prolog, avec quatre personnages équiprobables :

| P | fictif | humain | foot |
|---|---|---|---|
| Mario | 1 | 1 | 0,3 |
| Pikachu | 1 | 0 | 0 |
| Napoléon | 0 | 1 | 0 |
| Zidane | 0 | 1 | 1 |

**Première question.** Gains : fictif 0,714, humain 0,562, foot 0,486. Le moteur demande « Ton personnage est-il fictif ? ».

**Le joueur répond « non ».** Napoléon et Zidane montent à 0,475 chacun, Mario et Pikachu tombent à 0,025. Le meilleur gain restant est foot (0,697).

**Le joueur répond à la question sur le foot :**

| | « oui » | « probablement » |
|---|---|---|
| Zidane | 0,932 | 0,700 |
| Napoléon | 0,049 | 0,265 |
| Mario | 0,017 | 0,021 |
| Pikachu | 0,003 | 0,014 |

Avec « oui », le seuil de 0,80 est dépassé et le moteur propose Zidane. Avec « probablement », il pose une question de plus.

## Notes d'implémentation

- `log2/1` n'est pas une fonction arithmétique de la version de SWI-Prolog testée (10.1.20) : écrire `log(P) / log(2)`.
- Ignorer les probabilités nulles dans le calcul de `H`, sinon `log(0)` lève une erreur.
- Représenter la distribution par une liste de paires `Personnage-Probabilité`.

## Tests

**Unitaires (plunit).** La distribution somme toujours à 1 ; « je ne sais pas » ne la change pas ; aucune question n'est posée deux fois ; l'exemple ci-dessus est reproduit.

**Simulation.** Un joueur simulé répond pour chaque personnage de la base, d'abord sans erreur, puis avec 10 % de réponses inversées. On mesure le taux de victoire et le nombre moyen de questions. C'est aussi une source de graphiques pour le rapport.

Premières mesures, avec 20 personnages et 26 questions :

| Réponses inversées | Parties | Victoires | Trouvé au premier essai | Questions en moyenne |
|---|---|---|---|---|
| 0 % | 20 | 100 % | 100 % | 5,6 |
| 10 % | 1 000 | 97,5 % | 74,9 % | 8,1 |
| 20 % | 1 000 | 81,0 % | 44,9 % | 11,3 |

Ces chiffres sont optimistes : le joueur simulé répond d'après la base elle-même. De vrais joueurs seront en désaccord avec certains traits. Avec trois essais sur 20 personnages, le hasard seul gagne déjà 15 % des parties. Le script de simulation sera ajouté au dépôt au jalon 6.
