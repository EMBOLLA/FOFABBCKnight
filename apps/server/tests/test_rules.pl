:- module(test_rules, []).

:- use_module(library(plunit)).
:- use_module(library(pairs)).
:- use_module('../src/knowledge').
:- use_module('../src/rules').

%   Joueur qui répond selon la base.
honest_answer(Character, Question, Answer) :-
    yes_probability(Character, Question, P),
    (   P >= 0.9 -> Answer = yes
    ;   P >= 0.6 -> Answer = probably
    ;   P >  0.4 -> Answer = unknown
    ;   P >  0.1 -> Answer = probably_not
    ;   Answer = no
    ).

play(Character, Game0, Game) :-
    game_status(Game0, Status),
    (   Status = asking(Question)
    ->  honest_answer(Character, Question, Answer),
        submit_answer(Answer, Game0, Game1),
        play(Character, Game1, Game)
    ;   Status = guessing(Guess, _)
    ->  ( Guess == Character -> Correct = true ; Correct = false ),
        resolve_guess(Correct, Game0, Game1),
        play(Character, Game1, Game)
    ;   Game = Game0
    ).

:- begin_tests(rules).

test(every_character_can_be_found, [forall(character(Character, _)), true(Found == Character)]) :-
    new_game(Game0),
    play(Character, Game0, Game),
    game_status(Game, won(Found, _)).

%   Au-delà, il manque une question pour séparer deux personnages proches.
test(honest_player_is_quick, [forall(character(Character, _))]) :-
    new_game(Game0),
    play(Character, Game0, Game),
    game_answers(Game, Answers),
    length(Answers, Count),
    Count =< 15.

test(unknown_player_loses_without_repeated_question) :-
    new_game(Game0),
    play(personnage_absent, Game0, Game),
    game_status(Game, lost),
    game_answers(Game, Answers),
    pairs_keys(Answers, Questions),
    sort(Questions, Unique),
    length(Questions, Count),
    length(Unique, Count),
    max_questions(Max),
    Count =< Max.

test(invalid_answer, [fail]) :-
    new_game(Game),
    submit_answer(peut_etre, Game, _).

test(guess_too_early, [fail]) :-
    new_game(Game),
    resolve_guess(true, Game, _).

test(answer_after_end, [fail]) :-
    new_game(Game0),
    play(mario, Game0, Game),
    submit_answer(yes, Game, _).

:- end_tests(rules).
