:- module(knowledge,
          [ character/2,
            question/2,
            yes_probability/3,
            check_knowledge/0,
            knowledge_errors/4,
            coverage/4
          ]).

/** <module> Base de connaissances

Charge les faits de data/ et contrôle leur cohérence.
*/

:- use_module(library(aggregate)).
:- use_module(library(apply)).
:- use_module(library(lists)).

:- include('../data/characters').
:- include('../data/questions').
:- include('../data/traits').

minimum_coverage(0.8).

%!  yes_probability(+Character, +Question, -P) is det.
%
%   Un trait absent vaut 0.5 : il ne favorise aucune réponse.
yes_probability(Character, Question, P) :-
    (   trait(Character, Question, Known)
    ->  P = Known
    ;   P = 0.5
    ).

%!  check_knowledge is det.
%
%   Avertit si un personnage est mal couvert.
%   @throws knowledge_error(Errors) si la base est incohérente.
check_knowledge :-
    findall(character(C, N), character(C, N), Characters),
    findall(question(Q, T), question(Q, T), Questions),
    findall(trait(C, Q, P), trait(C, Q, P), Traits),
    knowledge_errors(Characters, Questions, Traits, Errors),
    (   Errors == []
    ->  true
    ;   throw(knowledge_error(Errors))
    ),
    minimum_coverage(Minimum),
    forall(( member(character(C, _), Characters),
             coverage(C, Questions, Traits, Coverage),
             Coverage < Minimum
           ),
           print_message(warning, low_coverage(C, Coverage))).

%!  coverage(+Character, +Questions, +Traits, -Ratio) is det.
%
%   Part des questions pour lesquelles le personnage a un trait.
coverage(Character, Questions, Traits, Ratio) :-
    length(Questions, Total),
    aggregate_all(count, member(trait(Character, _, _), Traits), Known),
    Ratio is Known / max(1, Total).

%!  knowledge_errors(+Characters, +Questions, +Traits, -Errors) is det.
%
%   Errors est vide si la base est cohérente.
knowledge_errors(Characters, Questions, Traits, Errors) :-
    findall(Error,
            knowledge_error(Characters, Questions, Traits, Error),
            Found),
    sort(Found, Errors).

knowledge_error([], _, _, no_character).
knowledge_error(_, [], _, no_question).
knowledge_error(Characters, _, _, duplicate_character(C)) :-
    findall(C0, member(character(C0, _), Characters), Ids),
    duplicate(Ids, C).
knowledge_error(_, Questions, _, duplicate_question(Q)) :-
    findall(Q0, member(question(Q0, _), Questions), Ids),
    duplicate(Ids, Q).
knowledge_error(_, _, Traits, duplicate_trait(C, Q)) :-
    findall(C0-Q0, member(trait(C0, Q0, _), Traits), Keys),
    duplicate(Keys, C-Q).
knowledge_error(Characters, _, Traits, unknown_character(C)) :-
    member(trait(C, _, _), Traits),
    \+ memberchk(character(C, _), Characters).
knowledge_error(_, Questions, Traits, unknown_question(C, Q)) :-
    member(trait(C, Q, _), Traits),
    \+ memberchk(question(Q, _), Questions).
knowledge_error(_, _, Traits, invalid_probability(C, Q, P)) :-
    member(trait(C, Q, P), Traits),
    \+ ( number(P), P >= 0, P =< 1 ).
knowledge_error(Characters, _, Traits, same_traits(C1, C2)) :-
    findall(Profile-C,
            ( member(character(C, _), Characters),
              findall(Q-P, member(trait(C, Q, P), Traits), Pairs),
              sort(Pairs, Profile)
            ),
            Profiles),
    append(_, [Profile-C1|Rest], Profiles),
    member(Same-C2, Rest),
    Same == Profile,
    C1 \== C2.

duplicate(Items, Item) :-
    msort(Items, Sorted),
    append(_, [Item, Next|_], Sorted),
    Item == Next.

:- multifile prolog:message//1.

prolog:message(low_coverage(Character, Coverage)) -->
    { Percent is round(Coverage * 100) },
    [ 'Base : ~w n\'a que ~d % de ses traits remplis'-[Character, Percent] ].
prolog:message(knowledge_error(Errors)) -->
    [ 'Base de connaissances incohérente :' ],
    error_lines(Errors).
prolog:message(unhandled_exception(knowledge_error(Errors))) -->
    prolog:message(knowledge_error(Errors)).

error_lines([]) --> [].
error_lines([Error|Errors]) -->
    [ nl, '  ~q'-[Error] ],
    error_lines(Errors).
