"use client";

import { useEffect, useState } from "react";
import type { Speech } from "@/lib/game/speech";
import { useReducedMotion } from "@/lib/use-reduced-motion";

const LETTER_MS = 22;

type SpeechBubbleProps = {
  speech: Speech;
  /** Appelé quand Keysha commence ou finit de parler. */
  onTalking: (talking: boolean) => void;
};

/** À monter avec une `key` propre à chaque phrase : le texte repart de zéro. */
export function SpeechBubble({ speech, onTalking }: SpeechBubbleProps): React.JSX.Element {
  const { aside, text } = speech;
  const reducedMotion = useReducedMotion();
  const [typed, setTyped] = useState(0);
  const shown = reducedMotion ? text.length : typed;

  useEffect(() => {
    if (reducedMotion) return;
    onTalking(true);
    const timer = setInterval(() => {
      setTyped((count) => {
        if (count >= text.length) clearInterval(timer);
        return Math.min(count + 1, text.length);
      });
    }, LETTER_MS);
    const end = setTimeout(() => onTalking(false), text.length * LETTER_MS);
    return () => {
      clearInterval(timer);
      clearTimeout(end);
      onTalking(false);
    };
  }, [text, reducedMotion, onTalking]);

  return (
    <div className="relative rounded-3xl bg-bubble px-6 py-5 text-bubble-foreground shadow-[0_10px_0_0_#0b1a15] sm:px-8 sm:py-7">
      <span
        aria-hidden
        className="absolute -top-2.5 left-1/2 size-6 -translate-x-1/2 rotate-45 rounded-sm bg-bubble lg:top-1/2 lg:-left-2.5 lg:translate-x-0 lg:-translate-y-1/2"
      />
      {aside && <p className="mb-1.5 font-semibold text-[#b23a2a]">{aside}</p>}
      <p className="text-2xl leading-snug font-bold text-balance sm:text-3xl" aria-hidden>
        {text.slice(0, shown)}
        <span className="opacity-0">{text.slice(shown)}</span>
      </p>
      <p className="sr-only" role="status">
        {aside} {text}
      </p>
    </div>
  );
}
