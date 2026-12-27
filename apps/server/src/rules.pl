:- module(rules,
          [ new_game/1,
            submit_answer/3,
            resolve_guess/3,
            game_status/2,
            game_answers/2,
            max_questions/1
          ]).

/** <module> Règles d'une partie

Une partie est un terme immuable : chaque action renvoie une nouvelle partie.
Le terminal et l'API HTTP partagent ces règles.

Statuts possibles :
  - asking(Question)
  - guessing(Personnage, Confiance)
  - won(Personnage, Confiance)
  - lost
*/

:- use_module(library(lists)).
:- use_module(engine).
:- use_module(knowledge).

% game(Statut, Distribution, QuestionsRestantes, Réponses, Refus)
% Réponses est une liste Question-Réponse, la plus récente en tête.

confidence_threshold(0.80).
max_guesses(3).

% En dessous de ce gain, en bits, une question ne départage plus personne.
minimum_gain(0.02).

%!  max_questions(?Count) is det.
max_questions(25).

%!  new_game(-Game) is det.
new_game(Game) :-
    findall(C, character(C, _), Characters),
    findall(Q, question(Q, _), Questions),
    initial_distribution(Characters, Distribution),
    next_step(Distribution, Questions, [], 0, Game).

%!  submit_answer(+Answer, +Before, -After) is semidet.
%
%   Échoue si aucune question n'est en cours ou si Answer est invalide.
submit_answer(Answer, game(asking(Question), D0, Questions0, Answers, Refusals), Game) :-
    valid_answer(Answer),
    update_distribution(yes_probability, Question, Answer, D0, D),
    selectchk(Question, Questions0, Questions),
    next_step(D, Questions, [Question-Answer|Answers], Refusals, Game).

%!  resolve_guess(+Correct:boolean, +Before, -After) is semidet.
%
%   Échoue si aucun personnage n'est proposé.
resolve_guess(true,
              game(guessing(C, P), D, Questions, Answers, Refusals),
              game(won(C, P), D, Questions, Answers, Refusals)).
resolve_guess(false, game(guessing(C, _), D0, Questions, Answers, Refusals0), Game) :-
    exclude_character(C, D0, D),
    Refusals is Refusals0 + 1,
    next_step(D, Questions, Answers, Refusals, Game).

%!  game_status(+Game, -Status) is det.
game_status(game(Status, _, _, _, _), Status).

%!  game_answers(+Game, -Answers) is det.
%
%   Réponses dans l'ordre de la partie.
game_answers(game(_, _, _, Reversed, _), Answers) :-
    reverse(Reversed, Answers).

valid_answer(unknown) :- !.
valid_answer(Answer) :-
    atom(Answer),
    answer_weight(Answer, _),
    !.

next_step(D, Questions, Answers, Refusals, game(Status, D, Questions, Answers, Refusals)) :-
    next_status(D, Questions, Answers, Refusals, Status),
    !.

next_status(_, _, _, Refusals, lost) :-
    max_guesses(Max),
    Refusals >= Max.
next_status([], _, _, _, lost).
next_status(D, Questions, Answers, _, asking(Question)) :-
    most_likely(D, _, P),
    confidence_threshold(Threshold),
    P < Threshold,
    length(Answers, Asked),
    max_questions(Max),
    Asked < Max,
    best_question(yes_probability, Questions, D, Question),
    information_gain(yes_probability, D, Question, Gain),
    minimum_gain(Minimum),
    Gain >= Minimum.
next_status(D, _, _, _, guessing(Character, P)) :-
    most_likely(D, Character, P).
