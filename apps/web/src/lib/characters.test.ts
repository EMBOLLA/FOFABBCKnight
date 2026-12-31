import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import data from "../data/characters.json";

const root = new URL("../../", import.meta.url);

describe("personnages", () => {
  it("correspondent à la base du serveur", () => {
    const base = readFileSync(new URL("../server/data/characters.pl", root), "utf8");
    const expected = [...base.matchAll(/^character\((\w+), "(.+)"\)\./gm)].map(
      ([, id, name]) => ({ id, name }),
    );
    expect(data.map(({ id, name }) => ({ id, name }))).toEqual(expected);
  });

  it.each(data)("$id a une image et un crédit", ({ image, credit }) => {
    expect(existsSync(new URL(`public${image}`, root))).toBe(true);
    expect(credit.author).not.toBe("");
    expect(credit.license).not.toBe("");
    expect(credit.source).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
  });
});
