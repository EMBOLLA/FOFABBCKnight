:- module(engine,
          [ initial_distribution/2,
            update_distribution/5,
            exclude_character/3,
            most_likely/3,
            entropy/2,
            information_gain/4,
            best_question/4,
            answer_weight/2
          ]).

/** <module> Moteur probabiliste

Calculs purs, décrits dans docs/moteur.md. Une distribution est une liste
de paires Personnage-Probabilité dont la somme vaut 1.

Le moteur ne connaît pas la base : il reçoit un prédicat Trait, appelé par
call(Trait, Personnage, Question, P), où P est la probabilité de « oui ».
*/

:- use_module(library(apply)).
:- use_module(library(lists)).
:- use_module(library(pairs)).

:- meta_predicate
    update_distribution(3, +, +, +, -),
    information_gain(3, +, +, -),
    best_question(3, +, +, -).

%!  error_rate(?Epsilon) is det.
%
%   Part de réponses inattendues tolérée : aucune réponse n'est impossible.
error_rate(0.05).

%!  answer_weight(?Answer, ?Weight) is nondet.
%
%   `unknown` n'a pas de poids : cette réponse n'apporte aucune information.
answer_weight(yes,          1.0).
answer_weight(probably,     0.75).
answer_weight(probably_not, 0.25).
answer_weight(no,           0.0).

%!  initial_distribution(+Characters, -Distribution) is semidet.
%
%   Personnages équiprobables. Échoue si la liste est vide.
initial_distribution(Characters, Distribution) :-
    length(Characters, Count),
    Count > 0,
    P is 1.0 / Count,
    findall(Character-P, member(Character, Characters), Distribution).

%!  update_distribution(:Trait, +Question, +Answer, +Before, -After) is det.
update_distribution(_, _, unknown, Distribution, Distribution) :- !.
update_distribution(Trait, Question, Answer, Before, After) :-
    weigh(Trait, Question, Answer, Before, Weighted, Total),
    scale(Total, Weighted, After).

%!  exclude_character(+Character, +Before, -After) is det.
%
%   After est vide s'il ne reste aucun candidat.
exclude_character(Character, Before, After) :-
    exclude(is_character(Character), Before, Remaining),
    total(Remaining, Total),
    (   Remaining == []
    ->  After = []
    ;   scale(Total, Remaining, After)
    ).

is_character(Character, C-_) :- C == Character.

%!  most_likely(+Distribution, -Character, -P) is semidet.
%
%   À égalité, le premier de la distribution.
most_likely([First|Rest], Character, P) :-
    foldl(more_likely, Rest, First, Character-P).

more_likely(C1-P1, _-P0, C1-P1) :- P1 > P0, !.
more_likely(_, Best, Best).

%!  entropy(+Distribution, -Bits) is det.
entropy(Distribution, Bits) :-
    foldl(add_entropy, Distribution, 0.0, Bits).

add_entropy(_-P, H0, H) :- P > 0, !, H is H0 - P * log(P) / log(2).
add_entropy(_, H, H).

%!  information_gain(:Trait, +Distribution, +Question, -Gain) is det.
%
%   Baisse d'entropie attendue si l'on pose Question.
information_gain(Trait, Distribution, Question, Gain) :-
    entropy(Distribution, Before),
    expected_entropy(Trait, Distribution, Question, yes, Yes),
    expected_entropy(Trait, Distribution, Question, no, No),
    Gain is Before - Yes - No.

%!  best_question(:Trait, +Questions, +Distribution, -Question) is semidet.
%
%   Question au gain maximal ; à égalité, la première par identifiant.
%   Le gain est arrondi pour que l'égalité résiste aux erreurs de flottants.
best_question(Trait, Questions, Distribution, Question) :-
    findall(Cost-Candidate,
            ( member(Candidate, Questions),
              information_gain(Trait, Distribution, Candidate, Gain),
              Cost is -round(Gain * 1.0e9)
            ),
            Ranked),
    msort(Ranked, [_-Question|_]).

expected_entropy(Trait, Distribution, Question, Answer, Expected) :-
    weigh(Trait, Question, Answer, Distribution, Weighted, Total),
    scale(Total, Weighted, After),
    entropy(After, Entropy),
    Expected is Total * Entropy.

weigh(Trait, Question, Answer, Distribution, Weighted, Total) :-
    answer_weight(Answer, Weight),
    !,
    maplist(weigh_character(Trait, Question, Weight), Distribution, Weighted),
    total(Weighted, Total).

weigh_character(Trait, Question, Weight, Character-P0, Character-P) :-
    call(Trait, Character, Question, RawYes),
    error_rate(Epsilon),
    Yes is Epsilon + (1 - 2 * Epsilon) * RawYes,
    P is P0 * (Weight * Yes + (1 - Weight) * (1 - Yes)).

scale(Total, Weighted, Distribution) :-
    maplist(divide(Total), Weighted, Distribution).

divide(Total, C-W, C-P) :- P is W / Total.

total(Distribution, Total) :-
    pairs_values(Distribution, Values),
    sum_list(Values, Total).
