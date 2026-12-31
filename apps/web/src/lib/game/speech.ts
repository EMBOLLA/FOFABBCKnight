import type { Answer, ApiFailure, GameState } from "@/lib/api/client";

/** Valeurs de l'entrée `mood` de la machine à états Rive (scripts/mascot). */
export const MOOD = {
  idle: 0,
  thinking: 1,
  guessing: 2,
  won: 3,
  lost: 4,
} as const;

export type Mood = keyof typeof MOOD;

export type Speech = {
  mood: Mood;
  /** Petite réaction affichée au-dessus de la phrase principale. */
  aside?: string;
  text: string;
};

const REACTIONS: Record<Answer, readonly string[]> = {
  yes: ["Ah, ça m'aide !", "Je m'en doutais.", "Clic, un cran de moins !"],
  probably: ["Je vois l'idée.", "On va dire oui, à peu près."],
  unknown: ["Pas grave, j'ai d'autres clés.", "Bon, on contourne."],
  probably_not: ["Hmm, plutôt non, donc.", "Je le note au crayon."],
  no: ["Bon, mauvaise clé.", "D'accord, on écarte.", "Très bien, on tourne la page."],
};

const FAILURES: Record<ApiFailure, string> = {
  offline: "Je n'arrive pas à joindre mon cerveau. Vérifie que le serveur Prolog est lancé, puis réessaie.",
  not_found: "Cette partie a expiré, je l'ai oubliée. On en recommence une ?",
  too_many_games: "Trop de joueurs à la fois ! Laisse-moi une minute et réessaie.",
  conflict: "On s'est emmêlé les pinceaux. Réessaie.",
  invalid_request: "Je n'ai pas compris cette réponse. On recommence ?",
  internal_error: "J'ai eu un trou de mémoire. Réessaie.",
};

export const GREETING: Speech = {
  mood: "idle",
  aside: "Salut, moi c'est Keysha.",
  text: "Pense à un personnage, réel ou fictif. Je trouve toujours la bonne clé… enfin, presque.",
};

const THINKING: Speech = { mood: "thinking", text: "Laisse-moi réfléchir…" };

type Context = {
  game: GameState | null;
  pending: boolean;
  failure: ApiFailure | null;
  lastAnswer: Answer | null;
  /** Vrai si le joueur vient de refuser une proposition. */
  refused: boolean;
};

export function speechFor(context: Context): Speech {
  const { game, pending, failure } = context;
  if (failure) return { mood: "lost", text: FAILURES[failure] };
  if (pending) return THINKING;
  if (!game) return GREETING;

  switch (game.status) {
    case "asking":
      return {
        mood: "idle",
        aside: asideFor(context, game.questionsAsked),
        text: game.question.text,
      };
    case "guessing":
      return {
        mood: "guessing",
        aside: "J'ai trouvé la clé !",
        text: `Tu penses à ${game.guess.name}, c'est ça ?`,
      };
    case "won":
      return {
        mood: "won",
        aside: "Et voilà !",
        text: `C'était ${game.guess.name}. ${questionCount(game.questionsAsked)}, qui dit mieux ?`,
      };
    case "lost":
      return {
        mood: "lost",
        aside: "Bravo, tu m'as eue.",
        text: "Aucune de mes clés n'ouvre celui-là. Tu me laisses une revanche ?",
      };
  }
}

function asideFor({ lastAnswer, refused }: Context, asked: number): string | undefined {
  if (refused) return "Raté ! Je cherche encore.";
  if (!lastAnswer) return asked === 0 ? "C'est parti !" : undefined;
  const lines = REACTIONS[lastAnswer];
  return lines[asked % lines.length];
}

function questionCount(count: number): string {
  return count > 1 ? `${count} questions` : `${count} question`;
}
