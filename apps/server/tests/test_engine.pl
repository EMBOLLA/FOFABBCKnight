:- module(test_engine, []).

:- use_module(library(plunit)).
:- use_module(library(pairs)).
:- use_module('../src/engine').

% Exemple chiffré de docs/moteur.md
example(mario,    fictif, 1.0).
example(mario,    humain, 1.0).
example(mario,    foot,   0.3).
example(pikachu,  fictif, 1.0).
example(pikachu,  humain, 0.0).
example(pikachu,  foot,   0.0).
example(napoleon, fictif, 0.0).
example(napoleon, humain, 1.0).
example(napoleon, foot,   0.0).
example(zidane,   fictif, 0.0).
example(zidane,   humain, 1.0).
example(zidane,   foot,   1.0).

tie(_, _, 0.5).

start(D) :-
    initial_distribution([mario, pikachu, napoleon, zidane], D).

close_to(X, Y) :-
    abs(X - Y) < 0.0005.

:- begin_tests(engine).

test(empty_base, [fail]) :-
    initial_distribution([], _).

test(documented_gains) :-
    start(D),
    forall(member(Q-Expected, [fictif-0.7136, humain-0.5622, foot-0.4863]),
           ( information_gain(test_engine:example, D, Q, Gain),
             close_to(Gain, Expected) )).

test(documented_first_question, Q == fictif) :-
    start(D),
    best_question(test_engine:example, [foot, humain, fictif], D, Q).

test(documented_answers) :-
    start(D0),
    update_distribution(test_engine:example, fictif, no, D0, D1),
    forall(member(Answer-Expected, [yes-0.9319, probably-0.6998]),
           ( update_distribution(test_engine:example, foot, Answer, D1, D),
             most_likely(D, zidane, P),
             close_to(P, Expected) )).

test(sum_is_one, [forall(member(Answer, [yes, probably, unknown, probably_not, no]))]) :-
    start(D0),
    update_distribution(test_engine:example, foot, Answer, D0, D),
    pairs_values(D, Ps),
    sum_list(Ps, Sum),
    abs(Sum - 1) < 1.0e-9.

test(unknown_changes_nothing, D == D0) :-
    start(D0),
    update_distribution(test_engine:example, foot, unknown, D0, D).

test(zero_probability, H =:= 0.0) :-
    entropy([a-1.0, b-0.0], H).

test(tie_uses_identifier, Q == a) :-
    start(D),
    best_question(test_engine:tie, [c, a, b], D, Q).

test(no_question, [fail]) :-
    start(D),
    best_question(test_engine:example, [], D, _).

test(exclude, D == [b-0.5, c-0.5]) :-
    exclude_character(a, [a-0.5, b-0.25, c-0.25], D).

test(exclude_last, D == []) :-
    exclude_character(a, [a-1.0], D).

:- end_tests(engine).
