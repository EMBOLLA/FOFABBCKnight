:- module(test_knowledge, []).

:- use_module(library(plunit)).
:- use_module('../src/knowledge').

:- begin_tests(knowledge).

test(real_base_is_valid) :-
    check_knowledge.

test(unknown_trait, P =:= 0.5) :-
    yes_probability(mario, question_absente, P).

test(valid, Errors == []) :-
    knowledge_errors([character(a, "A"), character(b, "B")],
                     [question(q, "Q ?")],
                     [trait(a, q, 1.0), trait(b, q, 0)],
                     Errors).

test(empty, Errors == [no_character, no_question]) :-
    knowledge_errors([], [], [], Errors).

test(duplicates, Errors == [duplicate_character(a), duplicate_question(q), duplicate_trait(a, q)]) :-
    knowledge_errors([character(a, "A"), character(a, "A bis")],
                     [question(q, "Q ?"), question(q, "Q bis ?")],
                     [trait(a, q, 1.0), trait(a, q, 0.0)],
                     Errors).

test(unknown_references, Errors == [unknown_character(z), unknown_question(a, x)]) :-
    knowledge_errors([character(a, "A")],
                     [question(q, "Q ?")],
                     [trait(a, x, 1.0), trait(z, q, 1.0)],
                     Errors).

test(invalid_probability, Errors == [invalid_probability(a, q, 1.5)]) :-
    knowledge_errors([character(a, "A")], [question(q, "Q ?")],
                     [trait(a, q, 1.5)], Errors).

test(same_traits, Errors == [same_traits(a, b)]) :-
    knowledge_errors([character(a, "A"), character(b, "B")],
                     [question(q, "Q ?")],
                     [trait(a, q, 1.0), trait(b, q, 1.0)],
                     Errors).

test(coverage, R =:= 0.5) :-
    coverage(a, [question(q, ""), question(r, "")], [trait(a, q, 1.0)], R).

:- end_tests(knowledge).
