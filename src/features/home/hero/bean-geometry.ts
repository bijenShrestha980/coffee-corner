import { BufferGeometry, CanvasTexture, Float32BufferAttribute } from "three";

import { BEAN_CUT, BEAN_ELLIPSE, BEAN_VIEWBOX } from "@/components/brand/bean-paths";

export const RADII = [BEAN_ELLIPSE.rx, BEAN_ELLIPSE.ry, 92] as const;
/** The milk surface sits this far down inside the cut. */
export const INNER = 0.93;

/** White where the cut is. The outer shell discards those fragments on its front half. */
export function createCutTexture() {
  const scale = 4;
  const canvas = document.createElement("canvas");
  canvas.width = BEAN_VIEWBOX.width * scale;
  canvas.height = BEAN_VIEWBOX.height * scale;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.scale(scale, scale);
    context.fillStyle = "#fff";
    context.fill(new Path2D(BEAN_CUT));
  }
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

/** The side walls of the cut, joining the outer shell to the milk surface. */
export function createCutWalls() {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", BEAN_CUT);
  const length = path.getTotalLength();
  const steps = 420;
  const [a, b, c] = RADII;

  const depth = (x: number, y: number, k: number) => {
    const inside = 1 - ((x / a) ** 2 + (y / b) ** 2) / k ** 2;
    return inside > 0 ? k * c * Math.sqrt(inside) : 0;
  };

  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const p = path.getPointAtLength((length * i) / steps);
    const x = p.x - BEAN_ELLIPSE.cx;
    const y = BEAN_ELLIPSE.cy - p.y;
    return { x, y, inside: (x / a) ** 2 + (y / b) ** 2 < 1 };
  });

  const positions: number[] = [];
  for (let i = 0; i < steps; i++) {
    const p = points[i];
    const q = points[i + 1];
    if (!p || !q || !p.inside || !q.inside) continue;
    const po = [p.x, p.y, depth(p.x, p.y, 1)];
    const pi = [p.x, p.y, depth(p.x, p.y, INNER)];
    const qo = [q.x, q.y, depth(q.x, q.y, 1)];
    const qi = [q.x, q.y, depth(q.x, q.y, INNER)];
    positions.push(...po, ...pi, ...qo, ...qo, ...pi, ...qi);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}
