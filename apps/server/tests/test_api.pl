:- module(test_api, []).

:- use_module(library(plunit)).
:- use_module(library(http/http_client)).
:- use_module(library(http/http_json)).
:- use_module('../src/api').

:- begin_tests(api).

test(health, [ setup(start_server(Port)),
               cleanup(stop_server(Port)),
               Status-Value == 200-"ok"
             ]) :-
    format(atom(Url), 'http://localhost:~d/api/v1/health', [Port]),
    http_get(Url, Body, [status_code(Status), json_object(dict)]),
    get_dict(status, Body, Value).

:- end_tests(api).
