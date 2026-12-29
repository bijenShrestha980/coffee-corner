/**
 * Latte art as mathematical marbling. Every pour is a closed outline. A new pour pushes all earlier outlines
 * outward by exactly its own area, which is what makes real latte art layer into leaves.
 * Coordinates are in cup units: the coffee surface is a circle of radius 1 around 0,0.
 */
export type Tone = "milk" | "crema" | "roast";
export type Pour = { tone: Tone; points: number[] };

const MAX_EDGE = 0.045;
export const MAX_POURS = 260;

function circle(x: number, y: number, radius: number) {
  const steps = Math.max(18, Math.ceil((Math.PI * 2 * radius) / 0.02));
  const points: number[] = [];
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    points.push(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  return points;
}

/** Outlines stretch as they are pushed; extra points keep them smooth. */
function refine(points: number[]) {
  const out: number[] = [];
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i]!;
    const y = points[i + 1]!;
    const nx = points[(i + 2) % points.length]!;
    const ny = points[(i + 3) % points.length]!;
    out.push(x, y);
    if (Math.hypot(nx - x, ny - y) > MAX_EDGE) out.push((x + nx) / 2, (y + ny) / 2);
  }
  return out;
}

export function addPour(pours: Pour[], tone: Tone, x: number, y: number, radius: number): Pour[] {
  const area = radius * radius;
  const moved = pours.map((pour) => {
    const points = pour.points.slice();
    for (let i = 0; i < points.length; i += 2) {
      const dx = points[i]! - x;
      const dy = points[i + 1]! - y;
      const square = Math.max(dx * dx + dy * dy, 1e-6);
      const push = Math.sqrt(1 + area / square);
      points[i] = x + dx * push;
      points[i + 1] = y + dy * push;
    }
    return { tone: pour.tone, points: refine(points) };
  });
  moved.push({ tone, points: circle(x, y, radius) });
  // Outlines pushed completely over the rim can no longer be seen.
  return moved.filter((pour) => pour.points.some((_, i) => i % 2 === 0 && Math.hypot(pour.points[i]!, pour.points[i + 1]!) < 1.05));
}

/** Drags the surface along a short stroke, like a barista's etching pick. */
export function drawThrough(pours: Pour[], x: number, y: number, dx: number, dy: number, width: number): Pour[] {
  const spread = 2 * width * width;
  return pours.map((pour) => {
    const points = pour.points.slice();
    for (let i = 0; i < points.length; i += 2) {
      const ox = points[i]! - x;
      const oy = points[i + 1]! - y;
      const pull = Math.exp(-(ox * ox + oy * oy) / spread);
      points[i] = points[i]! + dx * pull;
      points[i + 1] = points[i + 1]! + dy * pull;
    }
    return { tone: pour.tone, points: refine(points) };
  });
}

export type Step = (pours: Pour[]) => Pour[];

const pour =
  (tone: Tone, x: number, y: number, radius: number): Step =>
  (pours) =>
    addPour(pours, tone, x, y, radius);

const band = (index: number): Tone => (index % 2 ? "crema" : "roast");

/** One movement of a visitor's jug: a band of crema, then milk inside it. */
export function pourStep(x: number, y: number, size: number, index: number): Step {
  return (pours) => addPour(addPour(pours, band(index), x, y, size * 0.85), "milk", x, y, size);
}

/** A straight stroke down the middle of the cup. */
function pullStroke(from: number, to: number, width: number, count: number): Step[] {
  const step = (to - from) / count;
  return Array.from({ length: count }, (_, i): Step => (pours) => drawThrough(pours, 0, from + step * i, 0, step, width));
}

/** Side-to-side sweeps while moving back across the cup, a drop at the top, then one stroke through all of it. */
export function rosetta(): Step[] {
  const steps: Step[] = [];
  const rows = 9;
  const drops = [-1, -0.5, 0, 0.5, 1];
  for (let row = 0; row < rows; row++) {
    const t = row / (rows - 1);
    const reach = 0.34 * (1 - t * 0.7);
    const direction = row % 2 ? 1 : -1;
    for (const tone of [band(row), "milk"] as const) {
      for (const drop of drops) {
        const x = drop * reach * direction;
        steps.push(pour(tone, x, 0.5 - t * 0.72 - Math.abs(x) * 0.25, 0.06));
      }
    }
  }
  for (let i = 0; i < 3; i++) steps.push(pour("milk", 0, -0.36, 0.1));
  return [...steps, ...pullStroke(-0.95, 0.9, 0.03, 40)];
}

/** Milk poured in one place, a notch at the top and a tail at the bottom. */
export function heart(): Step[] {
  const steps: Step[] = [];
  for (let i = 0; i < 3; i++) steps.push(pour(band(i), 0, 0, 0.13), pour("milk", 0, 0, 0.2));
  for (let i = 0; i < 4; i++) steps.push(pour("milk", -0.13, -0.1, 0.14), pour("milk", 0.13, -0.1, 0.14));
  return [...steps, ...pullStroke(-0.72, -0.3, 0.11, 24), ...pullStroke(0.3, 0.8, 0.1, 24)];
}
