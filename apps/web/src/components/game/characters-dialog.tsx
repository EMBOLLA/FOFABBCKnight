"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { characters } from "@/lib/characters";
import { CharacterCredit, CharacterPortrait } from "./character-portrait";

export function CharactersDialog(): React.JSX.Element {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="ghost" size="lg" />}>Personnages</DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto p-6 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">
            Les {characters.length} personnages que je connais
          </DialogTitle>
          <DialogDescription>
            Choisis-en un en secret, je m&apos;occupe du reste.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
          {characters.map((character) => (
            <li key={character.id} className="space-y-1.5">
              <CharacterPortrait character={character} sizes="(min-width: 640px) 170px, 45vw" />
              <p className="font-semibold">{character.name}</p>
              <CharacterCredit character={character} />
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
