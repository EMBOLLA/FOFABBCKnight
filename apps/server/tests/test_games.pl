:- module(test_games, []).

:- use_module(library(aggregate)).
:- use_module(library(plunit)).
:- use_module(library(settings)).
:- use_module('../src/games').
:- use_module('../src/rules').

:- begin_tests(games).

test(created_game_can_be_read, Found == Game) :-
    create_game(Id, Game),
    find_game(Id, Found).

test(random_identifier, Version == '4') :-
    create_game(Id, _),
    sub_atom(Id, 14, 1, _, Version).

test(unknown_game, [throws(api_error(not_found, _))]) :-
    find_game(inconnue, _).

test(update_is_kept, Found == Game) :-
    create_game(Id, _),
    update_game(Id, submit_answer(yes), Game),
    find_game(Id, Found).

test(refused_action, [throws(api_error(conflict, _))]) :-
    create_game(Id, _),
    update_game(Id, resolve_guess(true), _).

test(expired_game, [throws(api_error(not_found, _))]) :-
    create_game(Id, _),
    get_time(Now),
    setting(games:idle_timeout, Timeout),
    Future is Now + Timeout + 1,
    purge_expired_games(Future),
    find_game(Id, _).

test(active_game_is_not_purged) :-
    create_game(Id, _),
    get_time(Now),
    purge_expired_games(Now),
    find_game(Id, _).

test(too_many_games, [ setup(setting(games:max_games, Max)),
                       cleanup(set_setting(games:max_games, Max)),
                       throws(api_error(too_many_games, _))
                     ]) :-
    set_setting(games:max_games, 0),
    create_game(_, _).

%   Toutes les mises à jour partent de la même version : une seule passe.
test(concurrent_updates_only_one_wins, Wins-Conflicts == 1-7) :-
    create_game(Id, _),
    message_queue_create(Ready),
    message_queue_create(Go),
    length(Threads, 8),
    maplist(start_update(Id, Ready, Go), Threads),
    forall(member(_, Threads), thread_get_message(Ready, ready)),
    forall(member(_, Threads), thread_send_message(Go, go)),
    maplist(thread_join, Threads, Statuses),
    message_queue_destroy(Ready),
    message_queue_destroy(Go),
    aggregate_all(count, member(true, Statuses), Wins),
    aggregate_all(count,
                  member(exception(api_error(conflict, _)), Statuses),
                  Conflicts).

start_update(Id, Ready, Go, Thread) :-
    thread_create(update_game(Id, wait_then_answer(Ready, Go), _), Thread).

%   Appelée après la lecture de la partie, avant sa publication.
wait_then_answer(Ready, Go, Before, After) :-
    thread_send_message(Ready, ready),
    thread_get_message(Go, go),
    submit_answer(yes, Before, After).

:- end_tests(games).
