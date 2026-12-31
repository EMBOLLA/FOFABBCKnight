/**
 * Dessine et anime Keysha, la mascotte, puis écrit public/mascot/keysha.riv.
 *
 * Usage : pnpm mascot
 * Le fichier s'ouvre aussi avec n'importe quel lecteur Rive.
 *
 * Machine à états « Keysha » :
 *   mood (nombre) : 0 attente, 1 réflexion, 2 proposition, 3 victoire, 4 défaite
 *   talking (booléen) : la bouche parle
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { Scene } from "./scene.mjs";

const CORAL = "#ff8262";
const CORAL_DEEP = "#e2503c";
const CORAL_DARK = "#a8322a";
const BRASS = "#f3bd4e";
const BRASS_DEEP = "#cf8a24";
const INK = "#14211d";
const WHITE = "#fffaf0";

const scene = new Scene("Keysha", 500, 500);

/* ---------- Dessin, du fond vers l'avant ---------- */

const shadow = scene.group("ombre", { x: 250, y: 458 });
scene.shape(shadow, "ombre", {}, [{ ellipse: [190, 26] }], { fill: "#00000047" });

const body = scene.group("corps", { x: 250, y: 265 });

const arm = (side) => {
  const shoulder = scene.group(`bras-${side}`, { x: 108 * side, y: 20 }, body);
  scene.shape(shoulder, "bras", { x: 22 * side, y: 26, rotation: -0.55 * side },
    [{ ellipse: [44, 78] }], { fill: CORAL_DEEP });
  return shoulder;
};
const armLeft = arm(-1);
const armRight = arm(1);

const curl = scene.group("meche", { x: 0, y: -130 }, body);
scene.shape(curl, "meche", {}, [{
  points: [
    [-26, 12, 0, 20, -34, -22],
    [22, -56, -14, -58, 4, -40],
    [28, 12, 34, -14, 10, 20],
  ],
}], { fill: CORAL_DEEP });

scene.shape(body, "silhouette", {}, [{
  points: [
    [0, -140, -74, -140, 74, -140],
    [124, -8, 124, -88, 124, 42],
    [114, 124, 120, 88, 106, 160],
    [40, 126, 54, 158, 28, 162],
    [-40, 126, -28, 162, -54, 158],
    [-114, 124, -106, 160, -120, 88],
    [-124, -8, -124, 42, -124, -88],
  ],
}], { fill: { line: [-40, -140, 40, 150], stops: [[0, "#ffa07f"], [0.45, CORAL], [1, CORAL_DEEP]] } });
scene.shape(body, "reflet", { x: -66, y: -92, rotation: -0.75 },
  [{ ellipse: [54, 22] }], { fill: "#ffffff59" });

const plate = scene.group("serrure", { x: 0, y: 92 }, body);
scene.shape(plate, "plaque", {}, [{ ellipse: [66, 66] }],
  { fill: { line: [-20, -33, 20, 33], stops: [[0, "#ffd98a"], [1, BRASS_DEEP]] } });
scene.shape(plate, "trou", {}, [
  { ellipse: [22, 22, 0, -8] },
  { points: [[-5, -4], [5, -4], [10, 20], [-10, 20]] },
], { fill: INK });

for (const side of [-1, 1]) {
  scene.shape(body, "joue", { x: 88 * side, y: 6 }, [{ ellipse: [36, 20] }],
    { fill: "#ff4f5e73" });
}

const eyes = scene.group("yeux", { y: -38 }, body);
const eyesOpen = scene.group("yeux-ouverts", {}, eyes);
const pupils = [-1, 1].map((side) => {
  const eye = scene.group("oeil", { x: 46 * side }, eyesOpen);
  scene.shape(eye, "blanc", {}, [{ ellipse: [66, 78] }], { fill: WHITE });
  const pupil = scene.group("pupille", {}, eye);
  scene.shape(pupil, "iris", {}, [{ ellipse: [38, 46] }], { fill: INK });
  scene.shape(pupil, "eclat", { x: 7, y: -11 }, [{ ellipse: [14, 14] }], { fill: WHITE });
  scene.shape(pupil, "eclat", { x: -7, y: 10 }, [{ ellipse: [7, 7] }], { fill: "#fffaf0b3" });
  return pupil;
});
const eyesHappy = scene.group("yeux-rieurs", { opacity: 0 }, eyes);
for (const side of [-1, 1]) {
  scene.shape(eyesHappy, "arc", { x: 46 * side, y: 8 }, [{
    closed: false,
    points: [[-27, 8, -27, 8, -18, -26], [27, 8, 18, -26]],
  }], { stroke: INK, thickness: 11 });
}

const brows = [-1, 1].map((side) => {
  const brow = scene.group("sourcil", { x: 48 * side, y: -92 }, body);
  scene.shape(brow, "sourcil", {}, [{
    closed: false,
    points: [[-20, 3, -20, 3, -10, -7], [20, 3, 10, -7]],
  }], { stroke: CORAL_DARK, thickness: 9 });
  return brow;
});

const mouth = scene.group("bouche", { y: 24 }, body);
const expressions = scene.group("expressions", {}, mouth);
const smile = scene.group("sourire", {}, expressions);
scene.shape(smile, "arc", {}, [{
  closed: false,
  points: [[-20, -4, -20, -4, -11, 14], [20, -4, 11, 14]],
}], { stroke: INK, thickness: 8 });
const grin = scene.group("rire", { opacity: 0 }, expressions);
scene.shape(grin, "bouche", {}, [{
  points: [[-31, -10, -28, 38, -14, -5], [31, -10, 14, -5, 28, 38]],
}], { fill: INK });
scene.shape(grin, "langue", { y: 15 }, [{ ellipse: [30, 16] }], { fill: "#ff5d6c" });
const pout = scene.group("moue", { opacity: 0 }, expressions);
scene.shape(pout, "arc", {}, [{
  closed: false,
  points: [[-17, 10, -17, 10, -9, -7], [17, 10, 9, -7]],
}], { stroke: INK, thickness: 8 });
const small = scene.group("petite-bouche", { opacity: 0 }, expressions);
scene.shape(small, "arc", { x: 8 }, [{
  closed: false,
  points: [[-11, 3, -11, 3, -3, -3], [11, 0, 5, 5]],
}], { stroke: INK, thickness: 8 });

const speech = scene.group("parole", { opacity: 0 }, mouth);
scene.shape(speech, "bouche", {}, [{ ellipse: [42, 34] }], { fill: INK });
scene.shape(speech, "langue", { y: 8 }, [{ ellipse: [24, 12] }], { fill: "#ff5d6c" });

const tear = scene.group("larme", { x: 62, y: 4, opacity: 0 }, body);
scene.shape(tear, "goutte", {}, [{
  points: [[0, -15], [9, 5, 9, -4, 9, 12], [0, 14, 6, 14, -6, 14], [-9, 5, -9, 12, -9, -4]],
}], { fill: "#9fe3ff" });

const key = scene.group("cle", { x: 408, y: 150 });
scene.shape(key, "panneton", {}, [
  { rect: [14, 74, 0, 34, 6] },
  { rect: [24, 12, 14, 48, 3] },
  { rect: [18, 12, 11, 66, 3] },
], { fill: BRASS_DEEP });
scene.shape(key, "anneau", { y: -22 }, [{ ellipse: [46, 46] }], { stroke: BRASS, thickness: 15 });

const STAR_POINTS = [
  [0, -20, -3, -7, 3, -7], [20, 0, 7, -3, 7, 3],
  [0, 20, 3, 7, -3, 7], [-20, 0, -7, 3, -7, -3],
];
const stars = [[82, 120, 1], [418, 330, 0.8], [74, 318, 0.7], [330, 58, 0.65]].map(
  ([x, y, size]) => {
    const star = scene.group("etoile", { x, y, opacity: 0 });
    scene.shape(star, "etoile", { scaleX: size, scaleY: size },
      [{ points: STAR_POINTS }], { fill: BRASS });
    return star;
  },
);

/* ---------- Animations ---------- */

const still = (value) => [[0, value]];
/** Va de `a` à `b` puis revient, `times` fois sur `duration` images. */
const wave = (a, b, duration, times = 1) => {
  const half = duration / (times * 2);
  return Array.from({ length: times * 2 + 1 }, (_, i) => [
    Math.round(i * half),
    i % 2 ? b : a,
  ]);
};

/**
 * Rive garde la dernière valeur d'une propriété que la nouvelle animation
 * n'anime pas. Chaque humeur part donc de cette pose complète.
 */
const REST = {
  bodyY: still(265), bodyRotation: still(0), bodyScaleX: still(1), bodyScaleY: still(1),
  shadowScale: still(1), curl: still(0),
  armLeft: still(0), armRight: still(0),
  gazeX: still(0), gazeY: still(0),
  browY: still(-92), browTilt: still(0),
  happy: still(0), smile: still(1), grin: still(0), pout: still(0), small: still(0),
  tear: still(0), tearY: still(4),
  keyX: still(408), keyY: still(150), keyRotation: still(0.35), keyOpacity: still(1),
  plate: still(1), stars: still(0), starScale: still(1),
};

const mood = (name, duration, changes) => {
  const pose = { ...REST, ...changes };
  scene.animation(name, duration, [
    [body, "y", pose.bodyY],
    [body, "rotation", pose.bodyRotation],
    [body, "scaleX", pose.bodyScaleX],
    [body, "scaleY", pose.bodyScaleY],
    [shadow, "scaleX", pose.shadowScale],
    [curl, "rotation", pose.curl],
    [armLeft, "rotation", pose.armLeft],
    [armRight, "rotation", pose.armRight],
    ...pupils.flatMap((pupil) => [
      [pupil, "x", pose.gazeX],
      [pupil, "y", pose.gazeY],
    ]),
    ...brows.flatMap((brow, index) => [
      [brow, "y", pose.browY],
      [brow, "rotation", pose.browTilt.map(([frame, value]) => [frame, index ? value : -value])],
    ]),
    [eyesOpen, "opacity", pose.happy.map(([frame, value]) => [frame, 1 - value])],
    [eyesHappy, "opacity", pose.happy],
    [smile, "opacity", pose.smile],
    [grin, "opacity", pose.grin],
    [pout, "opacity", pose.pout],
    [small, "opacity", pose.small],
    [tear, "opacity", pose.tear],
    [tear, "y", pose.tearY],
    [key, "x", pose.keyX],
    [key, "y", pose.keyY],
    [key, "rotation", pose.keyRotation],
    [key, "opacity", pose.keyOpacity],
    [plate, "scaleX", pose.plate],
    [plate, "scaleY", pose.plate],
    ...stars.flatMap((star, index) => [
      [star, "opacity", pose.stars],
      [star, "scaleX", index % 2 ? pose.starScale : invert(pose.starScale)],
      [star, "scaleY", index % 2 ? pose.starScale : invert(pose.starScale)],
    ]),
  ]);
};
const invert = (frames) => frames.map(([frame, value]) => [frame, 2 - value]);

mood("attente", 180, {
  bodyY: wave(265, 251, 180),
  shadowScale: wave(1, 0.9, 180),
  curl: wave(-0.06, 0.1, 180),
  armLeft: wave(0, 0.14, 180),
  armRight: wave(0, -0.14, 180),
  keyY: wave(150, 134, 180),
  keyRotation: wave(0.25, 0.45, 180),
});
mood("reflexion", 120, {
  bodyY: wave(262, 256, 120),
  bodyRotation: wave(-0.05, 0.05, 120),
  gazeX: wave(4, 12, 120),
  gazeY: still(-13),
  browY: still(-101),
  browTilt: still(-0.16),
  smile: still(0),
  small: still(1),
  armRight: still(-1.9),
  curl: wave(-0.18, 0.18, 120, 2),
  keyX: still(400),
  keyY: still(110),
  keyRotation: [[0, 0.35], [120, 0.35 + Math.PI * 2]],
});
mood("proposition", 90, {
  bodyY: wave(258, 246, 90),
  bodyScaleX: wave(1.03, 1.06, 90),
  bodyScaleY: wave(1.03, 1.06, 90),
  browY: still(-106),
  grin: still(1),
  smile: still(0),
  armLeft: wave(1.3, 1.6, 90),
  armRight: wave(-1.3, -1.6, 90),
  keyY: wave(150, 128, 90),
  plate: wave(1, 1.22, 90),
  stars: wave(0, 0.8, 90),
  starScale: wave(0.6, 1.2, 90),
});
mood("victoire", 72, {
  bodyY: wave(272, 196, 72),
  bodyRotation: [[0, -0.09], [36, 0.09], [72, -0.09]],
  bodyScaleX: wave(1.08, 0.97, 72),
  bodyScaleY: wave(0.92, 1.05, 72),
  shadowScale: wave(1.08, 0.62, 72),
  curl: wave(-0.3, 0.3, 72),
  happy: still(1),
  browY: still(-100),
  grin: still(1),
  smile: still(0),
  armLeft: wave(2, 2.6, 72, 2),
  armRight: wave(-2, -2.6, 72, 2),
  keyY: wave(150, 92, 72),
  keyRotation: [[0, 0.35], [72, 0.35 + Math.PI * 2]],
  plate: wave(1, 1.15, 72),
  stars: still(1),
  starScale: wave(0.55, 1.45, 72),
});
mood("defaite", 180, {
  bodyY: wave(282, 278, 180),
  bodyScaleX: still(1.04),
  bodyScaleY: wave(0.93, 0.95, 180),
  shadowScale: still(1.08),
  curl: still(0.55),
  gazeY: still(12),
  browTilt: still(0.38),
  smile: still(0),
  pout: still(1),
  armLeft: still(-0.35),
  armRight: still(0.35),
  tear: [[0, 0], [30, 1], [110, 1], [150, 0], [180, 0]],
  tearY: [[0, 0], [30, 4], [150, 74], [180, 74]],
  keyX: still(412),
  keyY: still(400),
  keyRotation: still(1.75),
});

scene.animation("clignement", 240, [
  [eyes, "scaleY", [[0, 1], [150, 1], [156, 0.06], [163, 1], [240, 1]]],
]);
scene.animation("silence", 60, [
  [speech, "opacity", still(0)],
  [speech, "scaleY", still(0.4)],
  [expressions, "opacity", still(1)],
]);
scene.animation("parole", 48, [
  [speech, "opacity", still(1)],
  [speech, "scaleY", [[0, 0.35], [7, 1], [14, 0.5], [22, 1.1], [30, 0.4], [38, 0.85], [48, 0.35]]],
  [expressions, "opacity", still(0)],
]);

/* ---------- Écriture ---------- */

const riv = scene.build("Keysha", { mood: 0, talking: false }, [
  {
    name: "humeur",
    states: ["attente", "reflexion", "proposition", "victoire", "defaite"].map(
      (animation, value) => ({ animation, when: ["mood", value] }),
    ),
  },
  { name: "clignement", states: [{ animation: "clignement" }] },
  {
    name: "parole",
    states: [
      { animation: "silence", when: ["talking", false] },
      { animation: "parole", when: ["talking", true] },
    ],
  },
]);

const folder = new URL("../../public/mascot/", import.meta.url);
mkdirSync(folder, { recursive: true });
writeFileSync(new URL("keysha.riv", folder), riv);
console.log(`public/mascot/keysha.riv : ${riv.length} octets`);
