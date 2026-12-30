:- module(games,
          [ create_game/2,
            find_game/2,
            update_game/3,
            purge_expired_games/1
          ]).

/** <module> Parties en cours

Les parties vivent en mémoire et disparaissent après une période
d'inactivité.

Une partie est immuable (voir rules.pl). Chaque mise à jour calcule la
nouvelle version hors verrou, puis ne la publie que si personne n'a modifié la
partie entre-temps. Sur deux requêtes simultanées, une seule réussit donc.

Erreurs levées :
  - api_error(not_found, Message)
  - api_error(conflict, Message)
  - api_error(too_many_games, Message)
*/

:- use_module(library(aggregate)).
:- use_module(library(settings)).
:- use_module(library(uuid)).
:- use_module(rules).

:- setting(max_games, nonneg, 1000,
           'Nombre maximal de parties simultanées').
:- setting(idle_timeout, number, 1800,
           'Durée d\'inactivité avant expiration, en secondes').

:- meta_predicate update_game(+, 2, -).

%   stored_game(Id, Version, DernierAccès, Partie)
:- dynamic stored_game/4.

%!  create_game(-Id, -Game) is det.
%
%   Id est un UUID aléatoire : la version 1, par défaut, se devine à partir
%   de l'heure.
create_game(Id, Game) :-
    get_time(Now),
    purge_expired_games(Now),
    new_game(Game),
    uuid(Id, [version(4)]),
    setting(max_games, Max),
    with_mutex(games,
               (   aggregate_all(count, stored_game(_, _, _, _), Count),
                   Count < Max
               ->  assertz(stored_game(Id, 0, Now, Game))
               ;   throw(api_error(too_many_games,
                                   "Trop de parties en cours, réessaie plus tard"))
               )).

%!  find_game(+Id, -Game) is det.
%
%   Relire une partie prolonge sa durée de vie.
find_game(Id, Game) :-
    fetch(Id, _, Game).

%!  update_game(+Id, :Action, -Game) is det.
%
%   Action est appelée par call(Action, Avant, Après). Son échec signifie
%   qu'elle est incompatible avec l'état de la partie.
update_game(Id, Action, Game) :-
    fetch(Id, Version, Before),
    (   call(Action, Before, Game),
        publish(Id, Version, Game)
    ->  true
    ;   throw(api_error(conflict,
                        "Action incompatible avec l'état courant de la partie"))
    ).

%!  purge_expired_games(+Now:float) is det.
purge_expired_games(Now) :-
    setting(idle_timeout, Timeout),
    Limit is Now - Timeout,
    with_mutex(games,
               forall(( stored_game(Id, _, Used, _), Used < Limit ),
                      retractall(stored_game(Id, _, _, _)))).

fetch(Id, Version, Game) :-
    get_time(Now),
    purge_expired_games(Now),
    (   with_mutex(games,
                   ( retract(stored_game(Id, Version, _, Game)),
                     assertz(stored_game(Id, Version, Now, Game))
                   ))
    ->  true
    ;   throw(api_error(not_found, "Partie inconnue ou expirée"))
    ).

publish(Id, Version, Game) :-
    get_time(Now),
    Next is Version + 1,
    with_mutex(games,
               ( retract(stored_game(Id, Version, _, _)),
                 assertz(stored_game(Id, Next, Now, Game))
               )).
