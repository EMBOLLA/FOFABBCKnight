:- module(api, [start_server/1, stop_server/1]).

/** <module> API HTTP de Keyshanator

Routes décrites dans contracts/openapi.yaml.
*/

:- use_module(library(http/http_dispatch)).
:- use_module(library(http/http_json)).
:- use_module(library(http/thread_httpd)).

:- http_handler('/api/v1/health', health, [method(get)]).

%!  start_server(?Port:integer) is det.
%
%   Démarre le serveur sur localhost uniquement. Si Port est libre,
%   le système choisit un port disponible et l'unifie avec Port.
start_server(Port) :-
    http_server(http_dispatch, [port(localhost:Port), silent(true)]).

%!  stop_server(+Port:integer) is det.
stop_server(Port) :-
    http_stop_server(localhost:Port, []).

health(_Request) :-
    reply_json_dict(_{status: "ok"}).
