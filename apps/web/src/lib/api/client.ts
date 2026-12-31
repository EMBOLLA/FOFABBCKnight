import type { components, operations } from "./schema";

type Schemas = components["schemas"];
export type GameState = Schemas["GameState"];
export type Answer = Schemas["Answer"];
type ErrorCode = Schemas["Error"]["code"];
type Body<Operation extends keyof operations> = operations[Operation] extends {
  requestBody: { content: { "application/json": infer Content } };
}
  ? Content
  : never;

/** `offline` : le serveur ne répond pas, ou pas avec le format attendu. */
export type ApiFailure = ErrorCode | "offline";

export type ApiResult =
  | { ok: true; game: GameState }
  | { ok: false; failure: ApiFailure };

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api/v1";
const TIMEOUT_MS = 8000;

/** Les réponses suivent contracts/openapi.yaml ; les tests du serveur le garantissent. */
async function send(path: string, init: RequestInit = {}): Promise<ApiResult> {
  try {
    const response = await fetch(BASE_URL + path, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (response.ok) {
      const game = (await response.json()) as GameState;
      return { ok: true, game };
    }
    const error = (await response.json()) as Partial<Schemas["Error"]>;
    return { ok: false, failure: error.code ?? "offline" };
  } catch {
    return { ok: false, failure: "offline" };
  }
}

function post(path: string, body: object): Promise<ApiResult> {
  return send(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function createGame(): Promise<ApiResult> {
  return send("/games", { method: "POST" });
}

export function readGame(gameId: string): Promise<ApiResult> {
  return send(`/games/${encodeURIComponent(gameId)}`);
}

export function submitAnswer(gameId: string, body: Body<"submitAnswer">): Promise<ApiResult> {
  return post(`/games/${encodeURIComponent(gameId)}/answers`, body);
}

export function resolveGuess(gameId: string, body: Body<"resolveGuess">): Promise<ApiResult> {
  return post(`/games/${encodeURIComponent(gameId)}/guesses`, body);
}
