"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { exhibits, facingCenter } from "@/lib/world/layout";
import { cutSize } from "./Exhibit";
import { glowUniforms } from "./materials";

const PER_CUT = 48;

// Dust drifting out of every open cut and catching the light. One draw call for the
// whole hall; all motion happens in the vertex shader.
export function Motes() {
  const { geometry, material } = useMemo(() => {
    const open = exhibits.filter((e) => e.state === "open");
    const n = open.length * PER_CUT;
    const origin = new Float32Array(n * 3);
    const dir = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    let k = 0;
    let s = 1;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    for (const e of open) {
      const rot = facingCenter(e.position);
      const [cw, ch] = cutSize(e);
      const nx = Math.sin(rot);
      const nz = Math.cos(rot);
      const tx = Math.cos(rot);
      const tz = -Math.sin(rot);
      for (let i = 0; i < PER_CUT; i++) {
        const lx = (rand() - 0.5) * cw * 0.9;
        const ly = rand() * ch * 0.9 + 0.1;
        origin[k * 3] = e.position[0] + tx * lx + nx * 0.62;
        origin[k * 3 + 1] = ly;
        origin[k * 3 + 2] = e.position[1] + tz * lx + nz * 0.62;
        // Out of the cut, spreading a little sideways, slowly rising.
        const spread = (rand() - 0.5) * 0.8;
        dir[k * 3] = nx * (0.5 + rand() * 0.6) + tx * spread;
        dir[k * 3 + 1] = 0.08 + rand() * 0.18;
        dir[k * 3 + 2] = nz * (0.5 + rand() * 0.6) + tz * spread;
        seed[k] = rand();
        k++;
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(origin, 3));
    geometry.setAttribute("aDir", new THREE.BufferAttribute(dir, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: glowUniforms.uTime,
        uOpen: glowUniforms.uOpen,
        uPixel: { value: Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
      vertexShader: /* glsl */ `
        attribute vec3 aDir;
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixel;
        varying float vFade;
        void main() {
          float life = fract(uTime * (0.05 + aSeed * 0.05) + aSeed * 13.0);
          vec3 p = position + aDir * life * 6.0;
          p.x += sin(uTime * 0.7 + aSeed * 40.0) * 0.15 * life;
          p.y += sin(uTime * 0.5 + aSeed * 20.0) * 0.1;
          vFade = smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.55, 1.0, life));
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((2.0 + aSeed * 3.0) * uPixel * (8.0 / max(-mv.z, 0.5)), 1.0, 24.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpen;
        varying float vFade;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vFade * uOpen;
          gl_FragColor = vec4(vec3(1.0, 0.78, 0.42) * a * 0.9, 1.0);
          #include <colorspace_fragment>
        }
      `,
    });
    return { geometry, material };
  }, []);

  return <points geometry={geometry} material={material} frustumCulled={false} />;
}
