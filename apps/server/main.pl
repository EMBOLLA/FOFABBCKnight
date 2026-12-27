/** <module> Point d'entrée du serveur

Usage : swipl apps/server/main.pl
Le port se règle avec KEYSHANATOR_PORT (8080 par défaut).
*/

:- use_module(src/api).
:- use_module(src/knowledge).

:- initialization(main, main).

main :-
    check_knowledge,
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
