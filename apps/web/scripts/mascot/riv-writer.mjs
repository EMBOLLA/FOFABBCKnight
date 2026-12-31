/**
 * Écrit des fichiers .riv (format binaire de Rive, version 7).
 *
 * Un fichier est un en-tête suivi d'objets : clé de type, propriétés, puis 0.
 * Les clés viennent des définitions publiques de rive-app/rive-runtime.
 */

const UINT = "uint";
const FLOAT = "float";
const BOOL = "bool";
const COLOR = "color";
const STRING = "string";

const PROPERTIES = {
  name: [4, STRING],
  parentId: [5, UINT],
  width: [7, FLOAT],
  height: [8, FLOAT],
  x: [13, FLOAT],
  y: [14, FLOAT],
  rotation: [15, FLOAT],
  scaleX: [16, FLOAT],
  scaleY: [17, FLOAT],
  opacity: [18, FLOAT],
  pathWidth: [20, FLOAT],
  pathHeight: [21, FLOAT],
  vertexX: [24, FLOAT],
  vertexY: [25, FLOAT],
  radius: [26, FLOAT],
  cornerRadius: [31, FLOAT],
  isClosed: [32, BOOL],
  gradientStartY: [33, FLOAT],
  gradientEndX: [34, FLOAT],
  gradientEndY: [35, FLOAT],
  colorValue: [37, COLOR],
  stopColor: [38, COLOR],
  stopPosition: [39, FLOAT],
  gradientStartX: [42, FLOAT],
  thickness: [47, FLOAT],
  cap: [48, UINT],
  join: [49, UINT],
  objectId: [51, UINT],
  propertyKey: [53, UINT],
  animationName: [55, STRING],
  fps: [56, UINT],
  duration: [57, UINT],
  loopValue: [59, UINT],
  easeX1: [63, FLOAT],
  easeY1: [64, FLOAT],
  easeX2: [65, FLOAT],
  easeY2: [66, FLOAT],
  frame: [67, UINT],
  interpolationType: [68, UINT],
  interpolatorId: [69, UINT],
  value: [70, FLOAT],
  inRotation: [84, FLOAT],
  inDistance: [85, FLOAT],
  outRotation: [86, FLOAT],
  outDistance: [87, FLOAT],
  inputName: [138, STRING],
  numberValue: [140, FLOAT],
  boolValue: [141, BOOL],
  animationId: [149, UINT],
  stateToId: [151, UINT],
  transitionFlags: [152, UINT],
  inputId: [155, UINT],
  opValue: [156, UINT],
  conditionValue: [157, FLOAT],
  transitionDuration: [158, UINT],
  exitTime: [160, UINT],
};

export const TYPES = {
  artboard: 1,
  node: 2,
  shape: 3,
  ellipse: 4,
  straightVertex: 5,
  cubicVertex: 6,
  rectangle: 7,
  pointsPath: 16,
  radialGradient: 17,
  solidColor: 18,
  gradientStop: 19,
  fill: 20,
  linearGradient: 22,
  backboard: 23,
  stroke: 24,
  keyedObject: 25,
  keyedProperty: 26,
  easeInterpolator: 28,
  keyFrameDouble: 30,
  linearAnimation: 31,
  stateMachine: 53,
  numberInput: 56,
  layer: 57,
  boolInput: 59,
  animationState: 61,
  anyState: 62,
  entryState: 63,
  exitState: 64,
  transition: 65,
  numberCondition: 70,
  boolCondition: 71,
};

export const propertyKey = (name) => PROPERTIES[name][0];

export class RivWriter {
  #bytes = [];

  constructor() {
    this.#bytes.push(...Buffer.from("RIVE"));
    this.#uint(7);
    this.#uint(0);
    this.#uint(0); // identifiant de fichier, inutilisé
    this.#uint(0); // table des propriétés inconnues, vide
  }

  object(type, properties = {}) {
    if (!(type in TYPES)) throw new Error(`Type inconnu : ${type}`);
    this.#uint(TYPES[type]);
    for (const [name, value] of Object.entries(properties)) {
      if (value === undefined) continue;
      if (!(name in PROPERTIES)) throw new Error(`Propriété inconnue : ${name}`);
      const [key, kind] = PROPERTIES[name];
      this.#uint(key);
      this.#write(kind, value);
    }
    this.#uint(0);
  }

  toBuffer() {
    return Buffer.from(this.#bytes);
  }

  #write(kind, value) {
    if (kind === UINT) return this.#uint(value);
    if (kind === BOOL) return void this.#bytes.push(value ? 1 : 0);
    if (kind === STRING) {
      const text = Buffer.from(value, "utf8");
      this.#uint(text.length);
      this.#bytes.push(...text);
      return;
    }
    const buffer = Buffer.alloc(4);
    if (kind === FLOAT) buffer.writeFloatLE(value);
    else buffer.writeUInt32LE(value);
    this.#bytes.push(...buffer);
  }

  #uint(value) {
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(`Entier positif attendu : ${value}`);
    }
    let rest = value;
    do {
      const byte = rest % 128;
      rest = Math.floor(rest / 128);
      this.#bytes.push(rest ? byte | 128 : byte);
    } while (rest);
  }
}
