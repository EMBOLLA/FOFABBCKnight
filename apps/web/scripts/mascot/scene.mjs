import { RivWriter, propertyKey } from "./riv-writer.mjs";

const FPS = 60;
const LOOP = 1;
const CUBIC = 2;
const EQUAL = 0;
const NOT_EQUAL = 1;

/** "#rrggbb" ou "#rrggbbaa" vers l'entier ARGB de Rive. */
const argb = (hex) => {
  const alpha = hex.length === 9 ? hex.slice(7) : "ff";
  return parseInt(alpha + hex.slice(1, 7), 16);
};

/**
 * Décrit un plan de travail Rive et l'écrit en .riv.
 *
 * Rive dessine le premier objet au-dessus. Ici on déclare du fond vers
 * l'avant, comme en SVG ; l'ordre est inversé à l'écriture.
 */
export class Scene {
  #root;
  #animations = [];
  #ease = { type: "easeInterpolator", props: {}, children: [] };

  constructor(name, width, height) {
    this.#root = { type: "artboard", props: { name, width, height }, children: [] };
  }

  group(name, props = {}, parent = this.#root) {
    return this.#add(parent, "node", { name, ...props });
  }

  /** `paint` : { fill, stroke, thickness }, où fill est une couleur ou un dégradé. */
  shape(parent, name, props, paths, paint) {
    const shape = this.#add(parent, "shape", { name, ...props });
    for (const path of paths) this.#path(shape, path);
    if (paint.fill) this.#color(this.#add(shape, "fill"), paint.fill);
    if (paint.stroke) {
      const stroke = this.#add(shape, "stroke", {
        thickness: paint.thickness,
        cap: 1,
        join: 1,
      });
      this.#color(stroke, paint.stroke);
    }
    return shape;
  }

  /** `tracks` : liste de [objet, propriété, [[image, valeur], …]]. */
  animation(name, duration, tracks) {
    this.#animations.push({ name, duration, tracks });
  }

  /**
   * `layers` : { name, states: [{ animation, when }], } ; la première entrée
   * est l'état initial et `when` vaut [entrée, valeur].
   */
  build(machineName, inputs, layers) {
    const writer = new RivWriter();
    writer.object("backboard");
    const ids = this.#writeObjects(writer);
    for (const animation of this.#animations) {
      this.#writeAnimation(writer, animation, ids);
    }
    this.#writeMachine(writer, machineName, inputs, layers);
    return writer.toBuffer();
  }

  #add(parent, type, props = {}) {
    const node = { type, props, children: [] };
    parent.children.push(node);
    return node;
  }

  #path(shape, path) {
    if (path.ellipse) {
      const [pathWidth, pathHeight, x = 0, y = 0] = path.ellipse;
      this.#add(shape, "ellipse", { x, y, pathWidth, pathHeight });
    } else if (path.rect) {
      const [pathWidth, pathHeight, x = 0, y = 0, cornerRadius = 0] = path.rect;
      this.#add(shape, "rectangle", { x, y, pathWidth, pathHeight, cornerRadius });
    } else {
      const points = this.#add(shape, "pointsPath", { isClosed: path.closed ?? true });
      for (const [x, y, inX = x, inY = y, outX = x, outY = y] of path.points) {
        this.#add(points, "cubicVertex", {
          vertexX: x,
          vertexY: y,
          inRotation: Math.atan2(inY - y, inX - x),
          inDistance: Math.hypot(inX - x, inY - y),
          outRotation: Math.atan2(outY - y, outX - x),
          outDistance: Math.hypot(outX - x, outY - y),
        });
      }
    }
  }

  #color(paint, color) {
    if (typeof color === "string") {
      this.#add(paint, "solidColor", { colorValue: argb(color) });
      return;
    }
    const [gradientStartX, gradientStartY, gradientEndX, gradientEndY] = color.line;
    const gradient = this.#add(paint, color.radial ? "radialGradient" : "linearGradient", {
      gradientStartX,
      gradientStartY,
      gradientEndX,
      gradientEndY,
    });
    color.stops.forEach(([stopPosition, stop]) => {
      this.#add(gradient, "gradientStop", { stopPosition, stopColor: argb(stop) });
    });
  }

  #writeObjects(writer) {
    const ids = new Map();
    const visit = (node, parent) => {
      const parentId = parent && ids.get(parent);
      ids.set(node, ids.size);
      writer.object(node.type, { ...node.props, parentId });
      const drawables = node.children.filter(isDrawable).reverse();
      const others = node.children.filter((child) => !isDrawable(child));
      for (const child of [...others, ...drawables]) visit(child, node);
    };
    visit(this.#root);
    ids.set(this.#ease, ids.size);
    writer.object("easeInterpolator", { easeX1: 0.42, easeY1: 0, easeX2: 0.58, easeY2: 1 });
    return ids;
  }

  #writeAnimation(writer, { name, duration, tracks }, ids) {
    writer.object("linearAnimation", {
      animationName: name,
      fps: FPS,
      duration,
      loopValue: LOOP,
    });
    const byObject = Map.groupBy(tracks, ([target]) => target);
    for (const [target, targetTracks] of byObject) {
      writer.object("keyedObject", { objectId: ids.get(target) });
      for (const [, property, frames] of targetTracks) {
        writer.object("keyedProperty", { propertyKey: propertyKey(property) });
        for (const [frame, value] of frames) {
          writer.object("keyFrameDouble", {
            frame,
            interpolationType: CUBIC,
            interpolatorId: ids.get(this.#ease),
            value,
          });
        }
      }
    }
  }

  #writeMachine(writer, name, inputs, layers) {
    writer.object("stateMachine", { animationName: name });
    const inputNames = Object.keys(inputs);
    for (const [inputName, initial] of Object.entries(inputs)) {
      if (typeof initial === "boolean") {
        writer.object("boolInput", { inputName, boolValue: initial });
      } else {
        writer.object("numberInput", { inputName, numberValue: initial });
      }
    }
    for (const { name: inputName, states } of layers) {
      writer.object("layer", { inputName });
      writer.object("anyState");
      for (const [index, { when }] of states.entries()) {
        if (!when) continue;
        const [input, value] = when;
        writer.object("transition", {
          stateToId: index + 3,
          transitionDuration: 220,
        });
        const inputId = inputNames.indexOf(input);
        if (typeof value === "boolean") {
          writer.object("boolCondition", { inputId, opValue: value ? EQUAL : NOT_EQUAL });
        } else {
          writer.object("numberCondition", { inputId, opValue: EQUAL, conditionValue: value });
        }
      }
      writer.object("entryState");
      writer.object("transition", { stateToId: 3 });
      writer.object("exitState");
      for (const { animation } of states) {
        const animationId = this.#animations.findIndex((item) => item.name === animation);
        if (animationId < 0) throw new Error(`Animation inconnue : ${animation}`);
        writer.object("animationState", { animationId });
      }
    }
  }
}

const isDrawable = (node) => node.type === "node" || node.type === "shape";
