:- module(test_api, []).

:- use_module(library(plunit)).
:- use_module(library(http/http_client)).
:- use_module(library(http/http_json)).
:- use_module(library(http/http_open)).
:- use_module(library(yaml)).
:- use_module('../src/api').
:- use_module('../src/knowledge').

:- dynamic server_port/1.

start :-
    start_server(Port),
    assertz(server_port(Port)).

stop :-
    retract(server_port(Port)),
    stop_server(Port).

url(Path, Url) :-
    server_port(Port),
    format(atom(Url), 'http://localhost:~d/api/v1/~w', [Port, Path]).

get(Path, Status, Body) :-
    url(Path, Url),
    http_get(Url, Body, [status_code(Status), json_object(dict)]).

post(Path, Data, Status, Body) :-
    url(Path, Url),
    http_post(Url, Data, Body, [status_code(Status), json_object(dict)]).

new_game(Game) :-
    post(games, json(_{}), 201, Game).

post_game(Game, Action, Data, Status, Body) :-
    format(atom(Path), 'games/~w/~w', [Game.gameId, Action]),
    post(Path, json(Data), Status, Body).

%   Joue par HTTP en répondant selon la base ; garde chaque état traversé.
play(Character, State, [State|States]) :-
    (   State.status == "asking"
    ->  atom_string(Question, State.question.id),
        yes_probability(Character, Question, P),
        (   P >= 0.6 -> Answer = "yes"
        ;   P =< 0.4 -> Answer = "no"
        ;   Answer = "unknown"
        ),
        post_game(State, answers,
                  _{questionId: State.question.id, answer: Answer}, 200, Next),
        play(Character, Next, States)
    ;   State.status == "guessing"
    ->  atom_string(Guess, State.guess.characterId),
        ( Guess == Character -> Correct = true ; Correct = false ),
        post_game(State, guesses,
                  _{characterId: State.guess.characterId, correct: Correct},
                  200, Next),
        play(Character, Next, States)
    ;   States = []
    ).

contract_schemas(Schemas) :-
    module_property(test_api, file(File)),
    file_directory_name(File, Dir),
    atom_concat(Dir, '/../../../contracts/openapi.yaml', Path),
    yaml_read(Path, Contract),
    Schemas = Contract.components.schemas.

%   Vérifie type, const, enum, champs requis et champs en trop.
conforms(Schemas, Schema, Value) :-
    (   get_dict('$ref', Schema, Ref)
    ->  split_string(Ref, "/", "", Parts),
        last(Parts, Last),
        atom_string(Name, Last),
        conforms(Schemas, Schemas.get(Name), Value)
    ;   forall(get_dict(const, Schema, Const), Const == Value),
        forall(get_dict(enum, Schema, Enum), memberchk(Value, Enum)),
        atom_string(Type, Schema.type),
        has_type(Type, Schemas, Schema, Value)
    ).

has_type(null, _, _, null).
has_type(string, _, _, Value) :- string(Value).
has_type(integer, _, _, Value) :- integer(Value).
has_type(number, _, _, Value) :- number(Value).
has_type(object, Schemas, Schema, Value) :-
    is_dict(Value),
    dict_pairs(Value, _, Pairs),
    forall(member(Key-Field, Pairs),
           conforms(Schemas, Schema.properties.get(Key), Field)),
    forall(( member(Required, Schema.required), atom_string(Key, Required) ),
           get_dict(Key, Value, _)).

state_conforms(Schemas, State) :-
    member(Status-Name, [ "asking"-'AskingState', "guessing"-'GuessingState',
                          "won"-'WonState', "lost"-'LostState' ]),
    Status == State.status,
    !,
    conforms(Schemas, Schemas.get(Name), State).

preflight(Origin, Status, Allowed) :-
    url(games, Url),
    http_open(Url, Stream,
              [ method(options), status_code(Status),
                request_header('Origin'=Origin),
                header(access_control_allow_origin, Allowed)
              ]),
    close(Stream).

:- begin_tests(api, [setup(start), cleanup(stop)]).

test(health, Status-Value == 200-"ok") :-
    get(health, Status, Body),
    get_dict(status, Body, Value).

test(game_can_be_won, Name == "Gandalf") :-
    new_game(Game),
    play(gandalf, Game, States),
    last(States, End),
    End.status == "won",
    Name = End.guess.name.

test(states_match_contract, [forall(member(Character, [gandalf, personnage_absent]))]) :-
    contract_schemas(Schemas),
    new_game(Game),
    play(Character, Game, States),
    forall(member(State, States), state_conforms(Schemas, State)).

test(game_can_be_resumed, Same == Game) :-
    new_game(Game),
    format(atom(Path), 'games/~w', [Game.gameId]),
    get(Path, 200, Same).

test(same_answer_twice, Status-Code == 409-"conflict") :-
    new_game(Game),
    Data = _{questionId: Game.question.id, answer: "yes"},
    post_game(Game, answers, Data, 200, _),
    post_game(Game, answers, Data, Status, Body),
    Code = Body.code.

test(guess_too_early, Status == 409) :-
    new_game(Game),
    post_game(Game, guesses, _{characterId: "mario", correct: true}, Status, _).

test(unknown_paths, [forall(member(Path, ['games/absente', nulle_part])),
                     true(Status-Code == 404-"not_found")]) :-
    get(Path, Status, Body),
    Code = Body.code.

test(invalid_bodies,
     [ forall(member(Data,
                     [ json(_{}),
                       json([1, 2]),
                       json(_{questionId: "fictif", answer: "peut-etre"}),
                       json(_{questionId: 3, answer: "yes"}),
                       json(_{questionId: "fictif", answer: "yes", extra: 1}),
                       string("application/json", "{pas du json"),
                       string("text/plain", "{}")
                     ])),
       true(Status-Code == 400-"invalid_request")
     ]) :-
    new_game(Game),
    format(atom(Path), 'games/~w/answers', [Game.gameId]),
    post(Path, Data, Status, Body),
    Code = Body.code.

test(string_is_not_boolean, Status == 400) :-
    new_game(Game),
    post_game(Game, guesses, _{characterId: "mario", correct: "true"}, Status, _).

test(body_too_large, Status == 400) :-
    new_game(Game),
    length(Codes, 5000),
    maplist(=(0'a), Codes),
    string_codes(Long, Codes),
    post_game(Game, answers, _{questionId: Long, answer: "yes"}, Status, _).

test(errors_match_contract) :-
    contract_schemas(Schemas),
    get('games/absente', 404, Body),
    conforms(Schemas, Schemas.'Error', Body).

test(known_origin, Status-Allowed == 204-'http://localhost:5173') :-
    preflight('http://localhost:5173', Status, Allowed).

test(unknown_origin, Allowed == '') :-
    preflight('http://exemple.test', _, Allowed).

:- end_tests(api).
