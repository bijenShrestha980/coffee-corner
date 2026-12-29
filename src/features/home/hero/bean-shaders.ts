import { Color, ShaderMaterial } from "three";

import { BEAN_ELLIPSE, BEAN_VIEWBOX } from "@/components/brand/bean-paths";

import { RADII } from "./bean-geometry";

const vertexShader = /* glsl */ `
  varying vec3 vLocal;
  varying vec3 vNormal2;
  void main() {
    vLocal = position;
    vNormal2 = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// uLight goes from 0 (exactly the flat logo colour) to 1 (lit), so the swap from SVG to 3D is not visible.
const fragmentShader = /* glsl */ `
  uniform vec3 uBase;
  uniform vec3 uShade;
  uniform vec3 uGlow;
  uniform float uLight;
  uniform float uSheen;
  uniform sampler2D uCut;
  uniform bool uHasCut;
  uniform vec2 uRadii;
  uniform vec2 uCentre;
  uniform vec2 uView;
  varying vec3 vLocal;
  varying vec3 vNormal2;

  void main() {
    // Sampled for every fragment: derivatives are undefined inside a branch on some GPUs.
    vec2 p = vec2(vLocal.x * uRadii.x + uCentre.x, uCentre.y - vLocal.y * uRadii.y) / uView;
    float cut = texture2D(uCut, vec2(p.x, 1.0 - p.y)).r;
    float w = max(fwidth(cut), 0.001);
    float open = smoothstep(0.5 - w, 0.5 + w, cut);
    float alpha = uHasCut && vLocal.z > 0.0 ? 1.0 - open : 1.0;
    if (alpha < 0.02) discard;
    vec3 n = normalize(gl_FrontFacing ? vNormal2 : -vNormal2);
    vec3 l = normalize(vec3(-0.45, 0.65, 0.75));
    float d = dot(n, l) * 0.5 + 0.5;
    vec3 lit = mix(uShade, uBase, smoothstep(0.12, 0.78, d));
    lit = mix(lit, uGlow, smoothstep(0.72, 1.0, d) * 0.45);
    vec3 h = normalize(l + vec3(0.0, 0.0, 1.0));
    lit += uSheen * pow(max(dot(n, h), 0.0), 48.0);
    gl_FragColor = vec4(mix(uBase, lit, uLight), alpha);
    #include <colorspace_fragment>
  }
`;

export function createSurface(base: string, shade: string, glow: string, sheen: number) {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    alphaToCoverage: true,
    uniforms: {
      uBase: { value: new Color(base) },
      uShade: { value: new Color(shade) },
      uGlow: { value: new Color(glow) },
      uSheen: { value: sheen },
      uLight: { value: 0 },
      uCut: { value: null },
      uHasCut: { value: false },
      uRadii: { value: [RADII[0], RADII[1]] },
      uCentre: { value: [BEAN_ELLIPSE.cx, BEAN_ELLIPSE.cy] },
      uView: { value: [BEAN_VIEWBOX.width, BEAN_VIEWBOX.height] },
    },
  });
}

/** Loose beans: one draw call, each with its own roast. The creased side is flattened like a real bean. */
export function createLooseBeanMaterial() {
  return new ShaderMaterial({
    uniforms: {
      uDark: { value: new Color("#65443d") },
      uLightRoast: { value: new Color("#90633a") },
      uShade: { value: new Color("#2f110d") },
      uGlow: { value: new Color("#b9987b") },
      uFade: { value: 0 },
      uGround: { value: new Color("#431b16") },
    },
    vertexShader: /* glsl */ `
      attribute float aRoast;
      varying vec3 vLocal;
      varying vec3 vNormal2;
      varying float vRoast;
      void main() {
        vLocal = position;
        vRoast = aRoast;
        vec3 shaped = position;
        shaped.z *= position.z < 0.0 ? 0.5 : 1.0;
        mat3 im = mat3(instanceMatrix);
        vec3 bent = normal / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2]));
        vNormal2 = normalize(normalMatrix * im * bent);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(shaped, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uDark;
      uniform vec3 uLightRoast;
      uniform vec3 uShade;
      uniform vec3 uGlow;
      uniform vec3 uGround;
      uniform float uFade;
      varying vec3 vLocal;
      varying vec3 vNormal2;
      varying float vRoast;
      void main() {
        vec3 n = normalize(vNormal2);
        vec3 l = normalize(vec3(-0.45, 0.65, 0.75));
        float d = dot(n, l) * 0.5 + 0.5;
        vec3 base = mix(uDark, uLightRoast, vRoast);
        vec3 lit = mix(uShade, base, smoothstep(0.1, 0.8, d));
        lit = mix(lit, uGlow, smoothstep(0.82, 1.0, d) * 0.5);
        float crease = abs(vLocal.x - 0.14 * sin(vLocal.y * 3.2));
        float side = step(vLocal.z, 0.0);
        lit = mix(lit, uShade, side * (1.0 - smoothstep(0.05, 0.12, crease)) * 0.9);
        gl_FragColor = vec4(mix(uGround, lit, uFade), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
