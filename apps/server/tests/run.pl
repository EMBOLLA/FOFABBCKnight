/** <module> Lance tous les fichiers test_*.pl de ce dossier

Usage : swipl apps/server/tests/run.pl
Le code de sortie est non nul si un test échoue.
*/

:- use_module(library(plunit)).

:- initialization(main, main).

main :-
    source_file(main, File),
    file_directory_name(File, Dir),
    atom_concat(Dir, '/test_*.pl', Pattern),
    expand_file_name(Pattern, Files),
    Files = [_|_],
    load_files(Files, []),
    run_tests.
