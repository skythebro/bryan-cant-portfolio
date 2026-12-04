import * as THREE from "three";
import { assetPath } from "@/lib/paths";

export const palette = {
  void: "#100e0c",
  slab: "#191512",
  edge: "#26221f",
  line: "#3c3733",
  text: "#f5f1ec",
  textMuted: "#b0aaa3",
  amber: "#f5b75b",
  amberDim: "#90692f",
} as const;

export const fonts = {
  sans: assetPath("/world/fonts/Geist-Medium.ttf"),
  sansBold: assetPath("/world/fonts/Geist-SemiBold.ttf"),
  mono: assetPath("/world/fonts/GeistMono-Medium.ttf"),
};

// Shared uniforms every glowing thing reads, so the Vanilla switch and the flicker
// are one write per frame instead of one per material.
// Hub fog, applied by hand in the custom shaders (three's fog chunks convert the
// colour a second time in ShaderMaterials, which lit the horizon grey).
export const fogUniforms = {
  uFogColor: { value: new THREE.Color(palette.void) },
  uFogDensity: { value: 0.03 },
};
const fogGlsl = /* glsl */ `
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  vec3 applyFog(vec3 col, float depth) {
    float f = 1.0 - exp(-uFogDensity * uFogDensity * depth * depth);
    return mix(col, uFogColor, clamp(f, 0.0, 1.0));
  }
`;

export const glowUniforms = {
  uTime: { value: 0 },
  uOpen: { value: 1 }, // 0 = everything sealed (Vanilla), 1 = cuts open
  uBoost: { value: 1 }, // extra glow when there is no bloom (phones, low quality)
};

let glowTexture: THREE.Texture | null = null;
// Soft radial gradient used for fake light: floor pools, halos around cuts, blob shadow.
export function getGlowTexture(): THREE.Texture {
  if (glowTexture) return glowTexture;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.55)");
  g.addColorStop(0.6, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowTexture = new THREE.CanvasTexture(canvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  return glowTexture;
}

let ringTexture: THREE.Texture | null = null;
// Like the glow, but hollow in the middle: light around a cut without washing over it.
export function getRingTexture(): THREE.Texture {
  if (ringTexture) return ringTexture;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,0)");
  g.addColorStop(0.3, "rgba(255,255,255,0.15)");
  g.addColorStop(0.42, "rgba(255,255,255,0.6)");
  g.addColorStop(0.7, "rgba(255,255,255,0.14)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  ringTexture = new THREE.CanvasTexture(canvas);
  ringTexture.colorSpace = THREE.SRGBColorSpace;
  return ringTexture;
}

// Glow sprites and the bright rims: unlit colour (optionally through a gradient
// texture), faded by the shared uOpen uniform so the Vanilla switch can seal everything.
export function makeOpenMaterial(color: string, strength: number, opts: { map?: THREE.Texture; additive?: boolean; flicker?: boolean } = {}) {
  const additive = !!opts.additive;
  return new THREE.ShaderMaterial({
    uniforms: {
      ...fogUniforms,
      uOpen: glowUniforms.uOpen,
      uTime: glowUniforms.uTime,
      uColor: { value: new THREE.Color(color).multiplyScalar(strength) },
      uMap: { value: opts.map ?? null },
      uHasMap: { value: opts.map ? 1 : 0 },
      uFlicker: { value: opts.flicker === false ? 0 : 1 },
      uFade: { value: 0.03 },
      uBoost: glowUniforms.uBoost,
    },
    transparent: additive,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: !additive,
    // Additive light must fade to nothing with distance, not to the fog colour
    // (that would paint the fog colour over the whole quad), so it does its own fade.
    toneMapped: false,
    defines: additive ? { ADDITIVE: "" } : {},
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      ${fogGlsl}
      uniform float uOpen;
      uniform float uTime;
      uniform vec3 uColor;
      uniform sampler2D uMap;
      uniform float uHasMap;
      uniform float uFlicker;
      uniform float uFade;
      uniform float uBoost;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        float a = uHasMap > 0.5 ? texture2D(uMap, vUv).a : 1.0;
        float f = mix(1.0, 0.94 + 0.06 * sin(uTime * 1.7), uFlicker);
        vec3 col = uColor * a * f * uOpen;
        #ifdef ADDITIVE
          col *= exp(-uFade * uFade * vDepth * vDepth) * uBoost;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        #else
          gl_FragColor = vec4(applyFog(col, vDepth), 1.0);
          #include <colorspace_fragment>
        #endif
      }
    `,
  });
}

export function makeGlowMaterial(color: string, strength: number, ring = false) {
  return makeOpenMaterial(color, strength, { map: ring ? getRingTexture() : getGlowTexture(), additive: true });
}

// The inside of a cut. Through it you see a glimpse of the game (a screenshot placed a
// few metres behind the slab, so it shifts with parallax as you move), washed in amber
// light that gets brighter towards the rim. Without a screenshot it is plain light.
export function makeCutMaterial(color: string, intensity: number, size: [number, number], peek?: string) {
  const uniforms = {
    ...fogUniforms,
    uTime: glowUniforms.uTime,
    uOpen: glowUniforms.uOpen,
    uColor: { value: new THREE.Color(color) },
    uIntensity: { value: intensity },
    uSize: { value: new THREE.Vector2(size[0], size[1]) },
    uMap: { value: null as THREE.Texture | null },
    uHasMap: { value: 0 },
  };
  if (peek) {
    new THREE.TextureLoader().load(peek, (t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      uniforms.uMap.value = t;
      uniforms.uHasMap.value = 1;
    });
  }
  return new THREE.ShaderMaterial({
    uniforms,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      varying vec3 vViewObj;
      varying float vDepth;
      void main() {
        vPos = position.xy;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec3 dirWorld = world.xyz - cameraPosition;
        vViewObj = transpose(mat3(modelMatrix)) * dirWorld; // object space (no scale on slabs)
        vec4 mvPosition = viewMatrix * world;
        vDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      ${fogGlsl}
      varying float vDepth;
      uniform float uTime;
      uniform float uOpen;
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform vec2 uSize;
      uniform sampler2D uMap;
      uniform float uHasMap;
      varying vec2 vPos;
      varying vec3 vViewObj;
      void main() {
        vec2 p = vPos / (uSize * 0.5);
        p.y = p.y - 1.0;                          // -1..1 across the cut
        float d = length(p * vec2(1.0, 0.8));
        float flicker = 0.93 + 0.04 * sin(uTime * 2.3) + 0.03 * sin(uTime * 7.1 + vPos.y * 3.0);
        vec3 hot = vec3(1.0, 0.93, 0.80);
        vec3 light = mix(hot, uColor, smoothstep(0.0, 0.95, d)) * uIntensity;

        vec3 col = light;
        if (uHasMap > 0.5) {
          // Picture 3.5 m behind the face, bigger than the cut so moving around reveals more.
          vec3 dir = normalize(vViewObj);
          float depth = 3.5;
          vec2 hit = vPos + dir.xy * (depth / max(0.15, -dir.z));
          vec2 picSize = vec2(uSize.x * 2.4, uSize.y * 1.7);
          vec2 uv = vec2(hit.x / picSize.x + 0.5, (hit.y - uSize.y * 0.5) / picSize.y + 0.5);
          vec3 tex = texture2D(uMap, clamp(uv, 0.0, 1.0)).rgb;
          // Warm the picture a little, then let the light pour in from the rim.
          vec3 game = tex * vec3(1.08, 1.0, 0.9) * 0.95;
          float rim = smoothstep(0.72, 1.12, d);
          col = mix(game, light, rim * 0.9) + uColor * 0.04;
        }
        vec3 sealed = vec3(0.016, 0.013, 0.011); // about the slab colour
        gl_FragColor = vec4(applyFog(mix(sealed, col * flicker, uOpen), vDepth), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

// Floor: dark plane, thin 2 m grid that fades with distance from the centre.
export function makeFloorMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      ...fogUniforms,
      uBase: { value: new THREE.Color(palette.slab).multiplyScalar(0.75) },
      uLine: { value: new THREE.Color(palette.line) },
      uOpen: glowUniforms.uOpen,
    },
    extensions: { derivatives: true } as never,
    vertexShader: /* glsl */ `
      varying vec2 vWorld;
      varying float vDepth;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xz;
        vec4 mvPosition = viewMatrix * world;
        vDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      ${fogGlsl}
      varying float vDepth;
      uniform vec3 uBase;
      uniform vec3 uLine;
      uniform float uOpen;
      varying vec2 vWorld;
      float gridLine(vec2 p, float spacing, float width) {
        vec2 w = fwidth(p / spacing);
        vec2 g = abs(fract(p / spacing - 0.5) - 0.5) / w;
        float line = 1.0 - clamp(min(g.x, g.y) / width, 0.0, 1.0);
        // Far away the lines get denser than a pixel and average into grey haze: fade them.
        return line * (1.0 - smoothstep(0.12, 0.45, max(w.x, w.y)));
      }
      void main() {
        float fade = 1.0 - smoothstep(14.0, 34.0, length(vWorld));
        float line = gridLine(vWorld, 2.0, 1.0) * 0.32 * fade * mix(0.25, 1.0, uOpen);
        vec3 col = mix(uBase, uLine, line);
        gl_FragColor = vec4(applyFog(col, vDepth), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}

// An irregular, hand-cut-looking outline sitting on the floor (y from 0 to h).
export function cutShape(seed: number, w: number, h: number, grow = 0): THREE.Shape {
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const pts: THREE.Vector2[] = [];
  const hw = w / 2 + grow;
  const top = h + grow;
  // Floor edge, then up the right side, across the top, down the left side.
  pts.push(new THREE.Vector2(-hw - grow * 0.2, 0));
  pts.push(new THREE.Vector2(hw + grow * 0.2, 0));
  const steps = 5;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    pts.push(new THREE.Vector2(hw + (rand() - 0.5) * 0.18 * w - t * t * 0.12 * w, t * top * 0.92));
  }
  pts.push(new THREE.Vector2(hw * 0.35 + (rand() - 0.5) * 0.1, top + (rand() - 0.5) * 0.12));
  pts.push(new THREE.Vector2(-hw * 0.3 + (rand() - 0.5) * 0.1, top * 0.97 + (rand() - 0.5) * 0.12));
  for (let i = steps; i >= 1; i--) {
    const t = i / steps;
    pts.push(new THREE.Vector2(-hw + (rand() - 0.5) * 0.18 * w + t * t * 0.1 * w, t * top * 0.9));
  }
  return new THREE.Shape(pts);
}
