# Décisions

Chaque entrée donne le choix, sa raison et ce qu'il coûte. Pour revenir sur une décision, ajouter une entrée qui remplace l'ancienne au lieu de la réécrire.

## 1. Prolog expose directement l'API

**Choix.** SWI-Prolog sert l'API HTTP/JSON avec ses propres bibliothèques.

**Raison.** Projet d'études : Prolog doit être au cœur du système. Un seul service à lancer pour la démo.

**Écarté.** Une passerelle Node devant Prolog, qui ajouterait un second contrat à maintenir sans besoin réel en local.

**Coût.** Validation et limites à écrire en Prolog. En cas de mise en ligne publique, prévoir au minimum un reverse proxy avec TLS et limitation de débit.

## 2. Moteur probabiliste

**Choix.** Mise à jour bayésienne et sélection des questions par gain d'information.

**Raison.** Tolère les erreurs du joueur et les réponses nuancées.

**Écarté.** L'élimination logique, plus idiomatique mais trop fragile. L'hybride avec règles de déduction, reporté : il réduirait la saisie (`humain` implique `non animal`) mais ajoute de la complexité.

**Coût.** Le calcul est surtout numérique, donc moins représentatif de Prolog. À anticiper pour la soutenance : l'unification, le backtracking et `findall/3` restent visibles dans l'accès aux faits, les contrôles de cohérence et la modération.

## 3. Faits Prolog comme base de données

**Choix.** Fichiers `.pl` dans Git, propositions dans un journal `library(persistency)`.

**Raison.** Aucune dépendance externe, historique et revue gratuits, démo hors ligne.

**Écarté.** Supabase, qui rend la démo dépendante du réseau ou d'un conteneur. SQLite, qui demande un connecteur supplémentaire.

**Coût.** Un seul processus serveur peut écrire. Risque de conflits Git sur `traits.pl`, limité en regroupant les traits par personnage.

## 4. Apprentissage validé à la main

**Choix.** Les propositions sont stockées puis validées par l'équipe.

**Raison.** Une base alimentée sans contrôle serait vite polluée.

**Coût.** Le jeu ne progresse pas seul, et quelqu'un doit traiter la file.

## 5. HTTP/JSON sans WebSocket

**Choix.** Requête-réponse simple, avec un contrat OpenAPI.

**Raison.** Le jeu est au tour par tour et le serveur n'a rien à envoyer spontanément. Web, Unity et Unreal savent tous faire du HTTP.

**Coût.** Un futur mode multijoueur ou Twitch avec vote en direct demanderait un autre canal.

## 6. Un seul dépôt

**Choix.** Serveur, clients et contrat vivent dans le même dépôt.

**Raison.** Un changement de contrat et ses adaptations tiennent dans une seule pull request.

**Coût.** Les assets Unity alourdissent le dépôt : Git LFS et un `.gitignore` Unity sont obligatoires **avant** le premier import.

## 7. Le web avant Unity

**Choix.** Les deux clients sont dans la V1, mais le web valide le contrat en premier.

**Raison.** Le retour est plus rapide sur le web. Mener les deux de front ferait payer deux fois chaque correction du contrat.

**Coût.** Le client Unity démarre plus tard. Son décor et ses animations peuvent avancer avec des réponses simulées.

## 8. Next.js pour le client web

**Choix.** Next.js, Tailwind et shadcn/ui.

**Raison.** Stack habituelle de l'équipe, optimisation des images intégrée.

**Écarté.** Vite, plus léger et suffisant pour un jeu sans rendu serveur ni référencement.

**Coût.** Un framework plus lourd, dont on n'utilise que la partie client.

## 9. Mascotte Rive générée par script

**Choix.** `apps/web/scripts/mascot` dessine et anime Keysha en JavaScript, puis écrit le fichier `.riv`.

**Raison.** La mascotte se relit et se modifie dans Git, sans compte ni éditeur Rive. Le même fichier servira au client Unity, qui a un lecteur Rive officiel.

**Écarté.** L'éditeur Rive, plus confortable pour un graphiste. Un fichier `.riv` ne s'y rouvre pas : y passer demanderait de redessiner la mascotte.

**Coût.** Le format binaire est écrit à la main. Les entrées de machine à états sont dépréciées par Rive au profit du data binding : les versions sont figées, et une montée de version majeure demandera une migration.

## 10. Portraits sous licence libre

**Choix.** Images de Wikimedia Commons, avec auteur et licence affichés dans le jeu.

**Raison.** Le dépôt est public : y publier des visuels officiels serait une contrefaçon.

**Coût.** Les personnages de fiction sont représentés par des cosplays, statues ou dessins de fans. Leur licence couvre la photo, pas les droits sur le personnage : à revoir avant tout usage commercial.
