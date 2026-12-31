:- module(api, [start_server/1, stop_server/1]).

/** <module> API HTTP de Keyshanator

Routes décrites dans contracts/openapi.yaml. Ce module valide les entrées et
met en forme les réponses ; les règles du jeu sont dans rules.pl.

Aucun texte reçu n'est lu comme un terme Prolog. Les valeurs du corps restent
des chaînes et sont comparées aux valeurs attendues.
*/

:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/thread_httpd)).
:- use_module(library(lists)).
:- use_module(library(settings)).
:- use_module(games).
:- use_module(knowledge).
:- use_module(rules).

:- setting(allowed_origins, list(atom), ['http://localhost:3000'],
           'Origines web autorisées par CORS').

:- meta_predicate respond(+, +, 1).

max_body_bytes(4096).

:- multifile http:location/3.
:- dynamic http:location/3.
http:location(api, '/api/v1', []).

:- http_handler(api(health), health, [method(get)]).
:- http_handler(api(games), games, [methods([post, options])]).
:- http_handler(api(games/Id), game(Id), [methods([get, options])]).
:- http_handler(api(games/Id/answers), answers(Id), [methods([post, options])]).
:- http_handler(api(games/Id/guesses), guesses(Id), [methods([post, options])]).
:- http_handler(api(.), unknown_route, [prefix]).

%!  start_server(?Port:integer) is det.
%
%   Démarre le serveur sur localhost uniquement. Si Port est libre,
%   le système choisit un port disponible et l'unifie avec Port.
start_server(Port) :-
    http_server(http_dispatch, [port(localhost:Port), silent(true)]).

%!  stop_server(+Port:integer) is det.
stop_server(Port) :-
    http_stop_server(localhost:Port, []).

                 /*******************************
                 *            ROUTES            *
                 *******************************/

health(Request) :-
    respond(Request, 200, health_state).

health_state(_{status: "ok"}).

games(Request) :-
    respond(Request, 201, create).

game(Id, Request) :-
    respond(Request, 200, read_game(Id)).

answers(Id, Request) :-
    respond(Request, 200, answer_question(Id, Request)).

guesses(Id, Request) :-
    respond(Request, 200, confirm_guess(Id, Request)).

unknown_route(Request) :-
    respond(Request, 200, no_route).

create(State) :-
    create_game(Id, Game),
    game_state(Id, Game, State).

read_game(Id, State) :-
    find_game(Id, Game),
    game_state(Id, Game, State).

answer_question(Id, Request, State) :-
    read_body(Request, [answer, questionId], Body),
    string_field(Body, questionId, Question),
    answer_field(Body, Answer),
    update_game(Id, answer_current(Question, Answer), Game),
    game_state(Id, Game, State).

confirm_guess(Id, Request, State) :-
    read_body(Request, [characterId, correct], Body),
    string_field(Body, characterId, Character),
    boolean_field(Body, correct, Correct),
    update_game(Id, resolve_current(Character, Correct), Game),
    game_state(Id, Game, State).

no_route(_) :-
    throw(api_error(not_found, "Route inconnue")).

answer_current(QuestionText, Answer, Before, After) :-
    game_status(Before, asking(Question)),
    atom_string(Question, QuestionText),
    submit_answer(Answer, Before, After).

resolve_current(CharacterText, Correct, Before, After) :-
    game_status(Before, guessing(Character, _)),
    atom_string(Character, CharacterText),
    resolve_guess(Correct, Before, After).

                 /*******************************
                 *        ÉTAT RENVOYÉ          *
                 *******************************/

game_state(Id, Game, State) :-
    game_status(Game, Status),
    status_fields(Status, Name, Question, Guess),
    game_answers(Game, Answers),
    length(Answers, Asked),
    max_questions(Max),
    State = _{ gameId: Id,
               status: Name,
               questionsAsked: Asked,
               maxQuestions: Max,
               question: Question,
               guess: Guess
             }.

status_fields(asking(Id), asking, _{id: Id, text: Text}, null) :-
    question(Id, Text).
status_fields(guessing(Id, P), guessing, null, Guess) :-
    guess(Id, P, Guess).
status_fields(won(Id, P), won, null, Guess) :-
    guess(Id, P, Guess).
status_fields(lost, lost, null, null).

guess(Id, P, _{characterId: Id, name: Name, confidence: Confidence}) :-
    character(Id, Name),
    Confidence is min(1.0, P).

                 /*******************************
                 *     VALIDATION DU CORPS      *
                 *******************************/

%   Le corps doit être un objet JSON contenant exactement les clés Keys,
%   données dans l'ordre alphabétique.
read_body(Request, Keys, Body) :-
    check_body_size(Request),
    catch(http_read_json_dict(Request, Body), _,
          invalid("Le corps doit être du JSON valide, en application/json")),
    (   is_dict(Body),
        dict_pairs(Body, _, Pairs),
        findall(Key, member(Key-_, Pairs), Found),
        msort(Found, Sorted),
        Sorted == Keys
    ->  true
    ;   atomic_list_concat(Keys, ', ', Expected),
        format(string(Message), "Champs attendus : ~w", [Expected]),
        invalid(Message)
    ).

check_body_size(Request) :-
    max_body_bytes(Max),
    (   memberchk(content_length(Length), Request),
        integer(Length)
    ->  (   Length =< Max
        ->  true
        ;   invalid("Corps de requête trop volumineux")
        )
    ;   invalid("En-tête Content-Length requis")
    ).

string_field(Body, Key, Value) :-
    get_dict(Key, Body, Value),
    (   string(Value)
    ->  true
    ;   format(string(Message), "~w doit être une chaîne", [Key]),
        invalid(Message)
    ).

boolean_field(Body, Key, Value) :-
    get_dict(Key, Body, Value),
    (   memberchk(Value, [true, false])
    ->  true
    ;   format(string(Message), "~w doit être un booléen", [Key]),
        invalid(Message)
    ).

answer_field(Body, Answer) :-
    string_field(Body, answer, Text),
    (   member(Answer, [yes, probably, unknown, probably_not, no]),
        atom_string(Answer, Text)
    ->  true
    ;   invalid("answer doit valoir yes, probably, unknown, probably_not ou no")
    ).

invalid(Message) :-
    throw(api_error(invalid_request, Message)).

                 /*******************************
                 *           RÉPONSES           *
                 *******************************/

%   Le corps est calculé en entier avant d'écrire quoi que ce soit : une
%   erreur ne peut pas produire une réponse à moitié écrite.
respond(Request, _, _) :-
    memberchk(method(options), Request),
    !,
    write_cors_headers(Request),
    format("Access-Control-Allow-Methods: GET, POST~n"),
    format("Access-Control-Allow-Headers: Content-Type~n"),
    format("Status: 204~n~n").
respond(Request, Status, Goal) :-
    catch(( call(Goal, Body) -> true ; throw(goal_failed(Goal)) ),
          Error, true),
    (   var(Error)
    ->  reply(Request, Status, Body)
    ;   error_response(Error, ErrorStatus, Code, Message),
        reply(Request, ErrorStatus, _{code: Code, message: Message})
    ).

reply(Request, Status, Body) :-
    write_cors_headers(Request),
    reply_json_dict(Body, [status(Status)]).

error_response(api_error(Code, Message), Status, Code, Message) :-
    error_status(Code, Status),
    !.
error_response(Error, 500, internal_error, "Erreur interne du serveur") :-
    print_message(error, api_failure(Error)).

error_status(invalid_request, 400).
error_status(not_found,       404).
error_status(conflict,        409).
error_status(too_many_games,  503).

%   library(http/http_cors) écrit toutes les origines sur une même ligne, ce
%   que les navigateurs refusent : on ne renvoie que l'origine reconnue.
write_cors_headers(Request) :-
    format("Vary: Origin~n"),
    (   memberchk(origin(Origin), Request),
        setting(allowed_origins, Origins),
        memberchk(Origin, Origins)
    ->  format("Access-Control-Allow-Origin: ~w~n", [Origin])
    ;   true
    ).

:- multifile prolog:message//1.

prolog:message(api_failure(Error)) -->
    [ 'Erreur interne de l\'API : ~p'-[Error] ].
