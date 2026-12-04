"use client";

import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";

// Desktop only: a bloom that only catches the amber (everything else stays under the
// threshold) and a light vignette. Phones get the baked glow sprites instead.
// No tone mapping anywhere: the hall is dark by design, and tone curves crushed the
// near-black background and the fog into different shades.
export function Effects() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom mipmapBlur luminanceThreshold={0.95} luminanceSmoothing={0.2} intensity={1.0} radius={0.72} />
      <Vignette offset={0.32} darkness={0.55} />
    </EffectComposer>
  );
}
