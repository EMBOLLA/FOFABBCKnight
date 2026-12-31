"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import {
  type Answer,
  type ApiFailure,
  type ApiResult,
  createGame,
  type GameState,
  readGame,
  resolveGuess,
  submitAnswer,
} from "@/lib/api/client";

const STORAGE_KEY = "keyshanator:game";

/** L'API locale répond en quelques millisecondes : on laisse Keysha réfléchir. */
const THINKING_MS = 650;

export type Session = {
  game: GameState | null;
  pending: boolean;
  failure: ApiFailure | null;
  lastAnswer: Answer | null;
  refused: boolean;
};

type Action =
  | { type: "sent"; answer?: Answer; refused?: boolean }
  | { type: "received"; game: GameState }
  | { type: "failed"; failure: ApiFailure }
  | { type: "reset" };

const INITIAL: Session = {
  game: null,
  pending: false,
  failure: null,
  lastAnswer: null,
  refused: false,
};

function reduce(session: Session, action: Action): Session {
  switch (action.type) {
    case "sent":
      return {
        ...session,
        pending: true,
        failure: null,
        lastAnswer: action.answer ?? null,
        refused: action.refused ?? false,
      };
    case "received":
      return { ...session, game: action.game, pending: false, failure: null };
    case "failed":
      return {
        ...session,
        pending: false,
        failure: action.failure,
        game: action.failure === "not_found" ? null : session.game,
      };
    case "reset":
      return INITIAL;
  }
}

export type GameControls = {
  session: Session;
  start: () => void;
  answer: (answer: Answer) => void;
  resolve: (correct: boolean) => void;
  retry: () => void;
  quit: () => void;
};

export function useGame(): GameControls {
  const [session, dispatch] = useReducer(reduce, INITIAL);
  const busy = useRef(false);
  const { game } = session;

  const run = useCallback(
    async (request: () => Promise<ApiResult>, sent: Omit<Action & { type: "sent" }, "type"> = {}) => {
      if (busy.current) return;
      busy.current = true;
      dispatch({ type: "sent", ...sent });
      const [result] = await Promise.all([request(), wait(THINKING_MS)]);
      busy.current = false;
      if (result.ok) {
        remember(result.game);
        dispatch({ type: "received", game: result.game });
      } else {
        if (result.failure === "not_found") forget();
        dispatch({ type: "failed", failure: result.failure });
      }
    },
    [],
  );

  // Reprend la partie en cours après un rechargement de la page.
  useEffect(() => {
    const gameId = recall();
    if (!gameId) return;
    let cancelled = false;
    void readGame(gameId).then((result) => {
      if (cancelled || busy.current) return;
      if (result.ok) dispatch({ type: "received", game: result.game });
      else if (result.failure === "not_found") forget();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const start = useCallback(() => void run(createGame), [run]);

  const answer = useCallback(
    (value: Answer) => {
      if (game?.status !== "asking") return;
      void run(
        () => settle(game.gameId, submitAnswer(game.gameId, { questionId: game.question.id, answer: value })),
        { answer: value },
      );
    },
    [game, run],
  );

  const resolve = useCallback(
    (correct: boolean) => {
      if (game?.status !== "guessing") return;
      void run(
        () => settle(game.gameId, resolveGuess(game.gameId, { characterId: game.guess.characterId, correct })),
        { refused: !correct },
      );
    },
    [game, run],
  );

  const retry = useCallback(() => {
    void run(game ? () => readGame(game.gameId) : createGame);
  }, [game, run]);

  const quit = useCallback(() => {
    if (busy.current) return;
    forget();
    dispatch({ type: "reset" });
  }, []);

  return { session, start, answer, resolve, retry, quit };
}

/** Sur un conflit, le serveur a déjà avancé : son état fait foi. */
async function settle(gameId: string, request: Promise<ApiResult>): Promise<ApiResult> {
  const result = await request;
  return !result.ok && result.failure === "conflict" ? readGame(gameId) : result;
}

function wait(ms: number): Promise<void> {
  return new Promise((done) => setTimeout(done, ms));
}

/* Le stockage peut être bloqué par le navigateur : le jeu marche sans. */

function remember(game: GameState): void {
  try {
    if (game.status === "won" || game.status === "lost") forget();
    else sessionStorage.setItem(STORAGE_KEY, game.gameId);
  } catch {}
}

function recall(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function forget(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {}
}
