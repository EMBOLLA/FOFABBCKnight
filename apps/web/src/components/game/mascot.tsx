"use client";

import {
  Alignment,
  Fit,
  Layout,
  RuntimeLoader,
  useRive,
  useStateMachineInput,
} from "@rive-app/react-canvas";
import { useEffect } from "react";
import { MOOD, type Mood } from "@/lib/game/speech";
import { useReducedMotion } from "@/lib/use-reduced-motion";

// Copiés par scripts/copy-rive-wasm.mjs : aucun appel à un CDN.
RuntimeLoader.setWasmUrl("/rive/rive.wasm");

const MACHINE = "Keysha";
const LAYOUT = new Layout({ fit: Fit.Contain, alignment: Alignment.Center });

/** Temps laissé à une pose pour s'installer avant de figer l'animation. */
const SETTLE_MS = 500;

type MascotProps = { mood: Mood; talking: boolean };

export function Mascot({ mood, talking }: MascotProps): React.JSX.Element {
  const reducedMotion = useReducedMotion();
  const { rive, RiveComponent } = useRive({
    src: "/mascot/keysha.riv",
    stateMachine: MACHINE,
    layout: LAYOUT,
    autoplay: true,
  });
  const moodInput = useStateMachineInput(rive, MACHINE, "mood", MOOD.idle);
  const talkingInput = useStateMachineInput(rive, MACHINE, "talking", false);

  /* eslint-disable react-hooks/immutability -- les entrées Rive se pilotent par affectation */
  useEffect(() => {
    if (moodInput) moodInput.value = MOOD[mood];
  }, [moodInput, mood]);

  useEffect(() => {
    if (talkingInput) talkingInput.value = talking;
  }, [talkingInput, talking]);
  /* eslint-enable react-hooks/immutability */

  useEffect(() => {
    if (!rive) return;
    rive.play(MACHINE);
    if (!reducedMotion) return;
    const timer = setTimeout(() => rive.pause(MACHINE), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [rive, reducedMotion, mood]);

  return <RiveComponent className="size-full" role="img" aria-label="Keysha, la mascotte" />;
}
