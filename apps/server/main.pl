/** <module> Point d'entrée du serveur

Usage : swipl apps/server/main.pl

Variables d'environnement :
  - KEYSHANATOR_PORT : port, 8080 par défaut
  - KEYSHANATOR_ORIGINS : origines web autorisées, séparées par des virgules,
    http://localhost:5173 par défaut
*/

:- use_module(library(settings)).
:- use_module(src/api).
:- use_module(src/knowledge).

:- initialization(main, main).

main :-
    check_knowledge,
    configure_origins,
    configured_port(Port),
    start_server(Port),
    format("Keyshanator : http://localhost:~d/api/v1/health~n", [Port]),
    thread_get_message(stop).

configured_port(Port) :-
    getenv('KEYSHANATOR_PORT', Value),
    !,
    (   catch(atom_number(Value, Port), _, fail),
        integer(Port),
        between(1, 65535, Port)
    ->  true
    ;   format(user_error, "KEYSHANATOR_PORT invalide : ~w~n", [Value]),
        halt(1)
    ).
configured_port(8080).

configure_origins :-
    getenv('KEYSHANATOR_ORIGINS', Value),
    !,
    split_string(Value, ",", " ", Parts),
    findall(Origin,
            ( member(Part, Parts), Part \== "", atom_string(Origin, Part) ),
            Origins),
    set_setting(api:allowed_origins, Origins).
configure_origins.
