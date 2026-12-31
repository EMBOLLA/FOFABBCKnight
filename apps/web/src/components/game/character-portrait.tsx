import Image from "next/image";
import type { Character } from "@/lib/characters";
import { cn } from "@/lib/utils";

type CharacterPortraitProps = {
  character: Character;
  className?: string;
  sizes: string;
  eager?: boolean;
};

export function CharacterPortrait({
  character,
  className,
  sizes,
  eager = false,
}: CharacterPortraitProps): React.JSX.Element {
  return (
    <div className={cn("relative aspect-4/5 overflow-hidden rounded-2xl bg-muted", className)}>
      <Image
        src={character.image}
        alt={character.name}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        className="object-cover"
      />
    </div>
  );
}

export function CharacterCredit({ character }: { character: Character }): React.JSX.Element {
  const { author, license, licenseUrl, source } = character.credit;
  return (
    <p className="text-xs leading-snug text-muted-foreground">
      <a className="underline underline-offset-2 hover:text-foreground" href={source} target="_blank" rel="noreferrer">
        Image
      </a>{" "}
      : {author},{" "}
      {licenseUrl ? (
        <a className="underline underline-offset-2 hover:text-foreground" href={licenseUrl} target="_blank" rel="noreferrer">
          {license}
        </a>
      ) : (
        license
      )}
      , recadrée
    </p>
  );
}
