import { describe, expect, it } from "vitest";
import type { GameState } from "../api/client";
import { GREETING, speechFor } from "./speech";

const base = { gameId: "partie", questionsAsked: 6, maxQuestions: 25 };
const asking: GameState = {
  ...base,
  status: "asking",
  question: { id: "fictif", text: "Ton personnage est-il fictif ?" },
  guess: null,
};
const guess = { characterId: "gandalf", name: "Gandalf", confidence: 0.9 };
const quiet = { pending: false, failure: null, lastAnswer: null, refused: false };

describe("speechFor", () => {
  it("accueille le joueur hors partie", () => {
    expect(speechFor({ ...quiet, game: null })).toBe(GREETING);
  });

  it("pose la question du serveur en réagissant à la réponse", () => {
    const speech = speechFor({ ...quiet, game: asking, lastAnswer: "yes" });
    expect(speech).toMatchObject({ mood: "idle", text: "Ton personnage est-il fictif ?" });
    expect(speech.aside).toBeTruthy();
  });

  it("réfléchit pendant l'attente", () => {
    expect(speechFor({ ...quiet, game: asking, pending: true }).mood).toBe("thinking");
  });

  it.each([
    [{ ...base, status: "guessing", question: null, guess }, "guessing"],
    [{ ...base, status: "won", question: null, guess }, "won"],
    [{ ...base, status: "lost", question: null, guess: null }, "lost"],
  ] satisfies [GameState, string][])("adapte son humeur (%#)", (game, mood) => {
    expect(speechFor({ ...quiet, game }).mood).toBe(mood);
  });

  it("explique une panne avant tout le reste", () => {
    const speech = speechFor({ ...quiet, game: asking, failure: "offline" });
    expect(speech.mood).toBe("lost");
    expect(speech.text).toContain("Prolog");
  });
});
