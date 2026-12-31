/**
 * Copie le moteur Rive dans public/, pour jouer sans réseau. Par défaut, Rive
 * le télécharge depuis un CDN à l'exécution.
 */
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const fromReact = createRequire(require.resolve("@rive-app/react-canvas"));
const source = dirname(fromReact.resolve("@rive-app/canvas"));
const target = fileURLToPath(new URL("../public/rive/", import.meta.url));

mkdirSync(target, { recursive: true });
for (const file of ["rive.wasm", "rive_fallback.wasm"]) {
  copyFileSync(join(source, file), join(target, file));
}
