"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import type { Answer } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const ANSWERS: readonly { value: Answer; label: string; className?: string }[] = [
  { value: "yes", label: "Oui", className: "sm:col-span-3" },
  { value: "no", label: "Non", className: "sm:col-span-3" },
  { value: "probably", label: "Plutôt oui", className: "sm:col-span-2" },
  { value: "probably_not", label: "Plutôt non", className: "sm:col-span-2" },
  { value: "unknown", label: "Je ne sais pas", className: "col-span-2" },
];

type AnswerPadProps = { disabled: boolean; onAnswer: (answer: Answer) => void };

export function AnswerPad({ disabled, onAnswer }: AnswerPadProps): React.JSX.Element {
  useEffect(() => {
    if (disabled) return;
    const onKey = (event: KeyboardEvent): void => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector("[role=dialog]")) return;
      const choice = ANSWERS[Number(event.key) - 1];
      if (choice) onAnswer(choice.value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [disabled, onAnswer]);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
      {ANSWERS.map(({ value, label, className }, index) => (
        <Button
          key={value}
          size="xl"
          variant={index < 2 ? "default" : "secondary"}
          disabled={disabled}
          onClick={() => onAnswer(value)}
          className={cn("w-full", index > 1 && "px-3 text-base", className)}
        >
          {label}
          <kbd aria-hidden className="hidden font-sans text-sm font-normal opacity-60 lg:inline">
            {index + 1}
          </kbd>
        </Button>
      ))}
    </div>
  );
}
