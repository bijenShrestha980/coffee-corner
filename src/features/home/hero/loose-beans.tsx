"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import { InstancedBufferAttribute, type InstancedMesh, MathUtils, Object3D, type ShaderMaterial } from "three";

import { createLooseBeanMaterial } from "./bean-shaders";

export type PointerState = { x: number; y: number; active: boolean };

/** Repeatable pseudo-random numbers, so the arrangement is composed once and never surprises. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

const REACH = 170;

/** Coffee beans falling slowly past. They move aside for the pointer and tumble as they go. */
export function LooseBeans({ count, pointer }: { count: number; pointer: RefObject<PointerState> }) {
  const mesh = useRef<InstancedMesh>(null);
  const { width, height } = useThree((state) => state.size);
  const material = useMemo(() => createLooseBeanMaterial(), []);
  const dummy = useMemo(() => new Object3D(), []);
  const beans = useRef<ReturnType<typeof createBeans>>([]);
  const fade = useRef(0);

  useEffect(() => {
    beans.current = createBeans(count, width, height);
    const roast = new Float32Array(beans.current.map((bean) => bean.roast));
    mesh.current?.geometry.setAttribute("aRoast", new InstancedBufferAttribute(roast, 1));
  }, [count, width, height]);

  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const target = mesh.current;
    if (!target) return;
    const step = Math.min(delta, 0.05);
    fade.current = Math.min(1, fade.current + step * 0.8);
    (target.material as ShaderMaterial).uniforms.uFade!.value = fade.current;

    beans.current.forEach((bean, i) => {
      if (pointer.current.active) {
        const dx = bean.x - pointer.current.x;
        const dy = bean.y - pointer.current.y;
        const distance = Math.hypot(dx, dy) || 1;
        if (distance < REACH) {
          const push = (1 - distance / REACH) * 1500 * step;
          bean.vx += (dx / distance) * push;
          bean.vy += (dy / distance) * push;
          bean.spin = Math.min(bean.spin + push * 0.012, 5);
        }
      }
      // Pushed beans drift home again, which keeps them clear of the text.
      bean.vx = MathUtils.damp(bean.vx, (bean.home - bean.x) * 0.35, 2.2, step);
      bean.vy = MathUtils.damp(bean.vy, -bean.fall, 2.2, step);
      bean.spin = MathUtils.damp(bean.spin, 0.25, 1.2, step);
      bean.x += bean.vx * step;
      bean.y += bean.vy * step;
      bean.angle += bean.spin * step;

      const edge = bean.size * 2;
      if (bean.y < -height / 2 - edge) bean.y = height / 2 + edge;
      if (bean.y > height / 2 + edge * 2) bean.y = -height / 2 - edge;

      dummy.position.set(bean.x, bean.y, bean.z);
      dummy.rotation.set(bean.tilt + bean.angle * 0.7, bean.tilt * 2 + bean.angle, bean.lean);
      dummy.scale.set(bean.size * 0.7, bean.size, bean.size * 0.55);
      dummy.updateMatrix();
      target.setMatrixAt(i, dummy.matrix);
    });
    target.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} material={material} frustumCulled={false}>
      <sphereGeometry args={[1, 28, 20]} />
    </instancedMesh>
  );
}

function createBeans(count: number, width: number, height: number) {
  const random = seeded(33);
  const unit = MathUtils.clamp(width / 1440, 0.6, 1.15);
  return Array.from({ length: count }, (_, i) => {
    // About a third pass in front of the large bean; those are bigger and faster.
    const near = i % 3 === 0;
    const size = (near ? 30 + random() * 24 : 11 + random() * 15) * unit;
    // Beans keep to the right, beside the headline and not behind it.
    const left = width < 700 ? 0.2 : near ? 0.02 : -0.1;
    const x = (left + random() * (0.52 - left)) * width;
    const fall = near ? 20 + random() * 14 : 7 + random() * 9;
    return {
      x,
      home: x,
      y: ((i + random()) / count - 0.5) * height * 1.1,
      z: near ? 900 : -900,
      vx: 0,
      vy: -fall,
      fall,
      size,
      spin: 0.25,
      angle: random() * 6,
      tilt: random() * 3,
      lean: (random() - 0.5) * 3,
      roast: random(),
    };
  });
}
