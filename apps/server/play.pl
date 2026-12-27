/** <module> Jouer dans le terminal

Usage : swipl apps/server/play.pl
*/

:- use_module(library(readutil)).
:- use_module(src/knowledge).
:- use_module(src/rules).

:- initialization(main, main).

main :-
    check_knowledge,
    format("Pense à un de ces personnages, je vais le deviner :~n", []),
    forall(character(_, Name), format("  - ~s~n", [Name])),
    format("~nRéponses : o = oui, p = probablement, ? = je ne sais pas, ", []),
    format("pn = probablement pas, n = non, q = quitter~n", []),
    new_game(Game),
    play(Game, 1).

play(Game, Number) :-
    game_status(Game, Status),
    play(Status, Game, Number).

play(asking(Question), Game, Number) :-
    question(Question, Text),
    format(string(Prompt), "~n~d. ~s ", [Number, Text]),
    ask(Prompt, answer_key, Answer),
    submit_answer(Answer, Game, Next),
    Following is Number + 1,
    play(Next, Following).
play(guessing(Character, P), Game, Number) :-
    character(Character, Name),
    Percent is round(P * 100),
    format(string(Prompt), "~nJe pense à ~s (~d %). C'est ça ? ", [Name, Percent]),
    ask(Prompt, confirmation_key, Correct),
    resolve_guess(Correct, Game, Next),
    play(Next, Number).
play(won(_, _), _, _) :-
    format("~nTrouvé !~n", []).
play(lost, _, _) :-
    format("~nTu as gagné, je ne trouve pas.~n", []).

%   Repose la question tant que la saisie n'est pas comprise.
ask(Prompt, Keys, Value) :-
    format("~s", [Prompt]),
    flush_output,
    read_line_to_string(user_input, Line),
    (   quit(Line)
    ->  format("~nÀ bientôt.~n", []),
        halt(0)
    ;   normalize_space(string(Trimmed), Line),
        string_lower(Trimmed, Key),
        call(Keys, Key, Value)
    ->  true
    ;   format("Je n'ai pas compris.", []),
        ask(Prompt, Keys, Value)
    ).

quit(end_of_file) :- !.
quit(Line) :-
    normalize_space(string("q"), Line).

answer_key("o",  yes).
answer_key("p",  probably).
answer_key("?",  unknown).
answer_key("pn", probably_not).
answer_key("n",  no).

confirmation_key("o", true).
confirmation_key("n", false).
