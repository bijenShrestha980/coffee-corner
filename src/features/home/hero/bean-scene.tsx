"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { type RefObject, useEffect, useMemo, useRef } from "react";
import { DoubleSide, type Group, MathUtils } from "three";

import { BEAN_VIEWBOX } from "@/components/brand/bean-paths";

import { createCutTexture, createCutWalls, INNER, RADII } from "./bean-geometry";
import { createSurface } from "./bean-shaders";
import { LooseBeans, type PointerState } from "./loose-beans";

/** Matches the CSS rotation of the flat bean. */
const LEAN = MathUtils.degToRad(-9);
const TURN = Math.PI * 2;

/** `moved` is the total horizontal distance since the drag began, in pixels. */
export type DragState = { active: boolean; moved: number };

type SceneProps = {
  running: boolean;
  /** The element holding the flat bean. The 3D bean is placed exactly over it. */
  box: RefObject<HTMLDivElement | null>;
  drag: RefObject<DragState>;
  onReady: () => void;
};

function createParts() {
  const cut = createCutTexture();
  const shell = createSurface("#845228", "#53302a", "#aa8464", 0.05);
  shell.uniforms.uCut!.value = cut;
  shell.uniforms.uHasCut!.value = true;
  const milk = createSurface("#ffffff", "#c5ac94", "#ffffff", 0);
  const wall = createSurface("#65443d", "#431b16", "#845228", 0);
  wall.side = DoubleSide;
  const walls = createCutWalls();
  return { shell, milk, wall, walls, dispose: () => [cut, shell, milk, wall, walls].forEach((item) => item.dispose()) };
}

function LogoBean({ box, drag, pointer, onReady }: Omit<SceneProps, "running"> & { pointer: RefObject<PointerState> }) {
  const place = useRef<Group>(null);
  const turn = useRef<Group>(null);
  const parts = useMemo(() => createParts(), []);
  const state = useRef({ elapsed: 0, frames: 0, angle: 0, velocity: 0, dragged: 0, sway: 0, nod: 0 });
  const { width, height } = useThree((root) => root.size);

  useEffect(() => () => parts.dispose(), [parts]);

  // One world unit is one CSS pixel, so the flat artwork's layout box gives the position and size.
  useEffect(() => {
    const element = box.current;
    if (!element || !place.current) return;
    const x = element.offsetLeft + element.offsetWidth / 2 - width / 2;
    const y = height / 2 - element.offsetTop - element.offsetHeight / 2;
    place.current.position.set(x, y, 0);
    place.current.scale.setScalar(element.offsetWidth / BEAN_VIEWBOX.width);
  }, [box, width, height]);

  useFrame((_, delta) => {
    const s = state.current;
    s.frames += 1;
    if (s.frames === 3) onReady();
    if (s.frames < 3 || !turn.current) return;

    const step = Math.min(delta, 0.05);
    s.elapsed += step;
    const settle = MathUtils.smoothstep(s.elapsed, 0.3, 2.2);
    for (const item of [parts.shell, parts.milk, parts.wall]) item.uniforms.uLight!.value = settle;

    if (drag.current.active) {
      const { moved } = drag.current;
      s.velocity = MathUtils.damp(s.velocity, ((moved - s.dragged) * 0.009) / step, 18, step);
      s.dragged = moved;
    } else {
      s.dragged = 0;
      // After a spin, coast to a stop with the cut facing forward again.
      const rest = Math.round((s.angle + s.velocity * 0.25) / TURN) * TURN;
      s.velocity += ((rest - s.angle) * 5 - s.velocity * 2.4) * step;
    }
    s.angle += s.velocity * step;

    const look = pointer.current.active ? pointer.current : { x: 0, y: 0 };
    s.sway = MathUtils.damp(s.sway, settle * (Math.sin(s.elapsed * 0.45) * 0.3 + (look.x / width) * 0.55), 3, step);
    s.nod = MathUtils.damp(s.nod, settle * (Math.sin(s.elapsed * 0.3) * 0.06 - (look.y / height) * 0.24), 3, step);
    turn.current.rotation.set(s.nod, s.angle + s.sway, 0);
  });

  return (
    <group ref={place} rotation={[0, 0, LEAN]}>
      <group ref={turn}>
        <mesh scale={[...RADII]} material={parts.shell}>
          <sphereGeometry args={[1, 96, 72]} />
        </mesh>
        <mesh scale={[RADII[0] * INNER, RADII[1] * INNER, RADII[2] * INNER]} material={parts.milk}>
          <sphereGeometry args={[1, 72, 56]} />
        </mesh>
        <mesh geometry={parts.walls} material={parts.wall} />
      </group>
    </group>
  );
}

function Scene(props: Omit<SceneProps, "running">) {
  const pointer = useRef<PointerState>({ x: 0, y: 0, active: false });
  const canvas = useThree((root) => root.gl.domElement);
  const width = useThree((root) => root.size.width);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left - bounds.width / 2;
      const y = bounds.top + bounds.height / 2 - event.clientY;
      pointer.current = { x, y, active: Math.abs(y) < bounds.height / 2 };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [canvas]);

  return (
    <>
      <LogoBean {...props} pointer={pointer} />
      <LooseBeans count={width < 700 ? 12 : 27} pointer={pointer} />
    </>
  );
}

export default function BeanScene({ running, ...props }: SceneProps) {
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 1500], near: 1, far: 3000, zoom: 1 }}
      dpr={[1, 1.5]}
      frameloop={running ? "always" : "never"}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      resize={{ offsetSize: true }}
      style={{ pointerEvents: "none" }}
    >
      <Scene {...props} />
    </Canvas>
  );
}
