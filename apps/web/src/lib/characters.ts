import data from "@/data/characters.json";

export type Character = {
  id: string;
  name: string;
  image: string;
  credit: {
    author: string;
    license: string;
    licenseUrl: string | null;
    source: string;
  };
};

/** Mêmes personnages que apps/server/data/characters.pl ; un test le vérifie. */
export const characters: readonly Character[] = data;

const byId = new Map(characters.map((character) => [character.id, character]));

export function findCharacter(id: string): Character | undefined {
  return byId.get(id);
}
