"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { GameState } from "@/lib/api/client";
import { findCharacter } from "@/lib/characters";
import { speechFor } from "@/lib/game/speech";
import { type GameControls, useGame } from "@/lib/game/use-game";
import { AnswerPad } from "./answer-pad";
import { CharacterCredit, CharacterPortrait } from "./character-portrait";
import { CharactersDialog } from "./characters-dialog";
import { Mascot } from "./mascot";
import { SpeechBubble } from "./speech-bubble";

export function Game(): React.JSX.Element {
  const controls = useGame();
  const { session, quit } = controls;
  const { game, pending } = session;
  const [talking, setTalking] = useState(false);
  const speech = speechFor(session);
  const inProgress = game?.status === "asking" || game?.status === "guessing";

  return (
    <div className="flex min-h-dvh flex-col bg-[radial-gradient(60rem_40rem_at_30%_45%,#24503f,transparent)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
        <h1 className="text-xl font-extrabold tracking-tight">Keyshanator</h1>
        <nav className="flex items-center gap-1">
          {inProgress && (
            <Button variant="ghost" size="lg" onClick={quit} disabled={pending}>
              Abandonner
            </Button>
          )}
          <CharactersDialog />
        </nav>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 content-start items-center gap-4 px-4 pb-10 sm:px-8 lg:grid-cols-[5fr_6fr] lg:content-center lg:gap-10">
        <div className="mx-auto aspect-square w-full max-w-[min(17rem,36dvh)] lg:max-w-[min(100%,75dvh)]">
          <Mascot mood={speech.mood} talking={talking} />
        </div>
        <div className="space-y-6">
          <SpeechBubble key={speechKey(game, speech.text)} speech={speech} onTalking={setTalking} />
          <Actions {...controls} />
        </div>
      </main>
    </div>
  );
}

/** Une même phrase peut revenir plus tard : le numéro de question la distingue. */
function speechKey(game: GameState | null, text: string): string {
  return `${game?.questionsAsked ?? "accueil"}-${text}`;
}

function Actions(controls: GameControls): React.JSX.Element | null {
  const { session, start, answer, resolve, retry } = controls;
  const { game, pending, failure } = session;

  if (failure) {
    return (
      <Button size="xl" onClick={retry}>
        {failure === "not_found" ? "Nouvelle partie" : "Réessayer"}
      </Button>
    );
  }
  if (!game) {
    return (
      <Button size="xl" onClick={start} disabled={pending}>
        J&apos;ai mon personnage
      </Button>
    );
  }

  switch (game.status) {
    case "asking":
      return (
        <div className="space-y-6">
          <AnswerPad disabled={pending} onAnswer={answer} />
          <QuestionProgress asked={game.questionsAsked} max={game.maxQuestions} />
        </div>
      );
    case "guessing":
      return (
        <GuessCard characterId={game.guess.characterId} confidence={game.guess.confidence}>
          <div className="grid grid-cols-2 gap-3">
            <Button size="xl" disabled={pending} onClick={() => resolve(true)}>
              Oui !
            </Button>
            <Button size="xl" variant="secondary" disabled={pending} onClick={() => resolve(false)}>
              Non
            </Button>
          </div>
        </GuessCard>
      );
    case "won":
      return (
        <GuessCard characterId={game.guess.characterId}>
          <Button size="xl" disabled={pending} onClick={start}>
            Rejouer
          </Button>
        </GuessCard>
      );
    case "lost":
      return (
        <Button size="xl" disabled={pending} onClick={start}>
          Revanche
        </Button>
      );
  }
}

type GuessCardProps = {
  characterId: string;
  confidence?: number;
  children: React.ReactNode;
};

function GuessCard({ characterId, confidence, children }: GuessCardProps): React.JSX.Element {
  const character = findCharacter(characterId);
  return (
    <div className="flex items-end gap-5">
      {character && (
        <CharacterPortrait
          character={character}
          sizes="(min-width: 640px) 208px, 40vw"
          className="w-2/5 max-w-52 shrink-0 animate-in duration-500 zoom-in-90 fade-in"
          eager
        />
      )}
      <div className="min-w-0 flex-1 space-y-4">
        {confidence !== undefined && (
          <p className="text-lg">
            Sûre à <strong className="text-primary">{Math.round(confidence * 100)} %</strong>
          </p>
        )}
        {children}
        {character && <CharacterCredit character={character} />}
      </div>
    </div>
  );
}

function QuestionProgress({ asked, max }: { asked: number; max: number }): React.JSX.Element {
  return (
    <div className="space-y-2 text-sm text-muted-foreground">
      <p>
        Question {asked + 1} sur {max} maximum
      </p>
      <Progress value={(asked / max) * 100} aria-label="Questions posées" />
    </div>
  );
}
