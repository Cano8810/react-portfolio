import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/* Prepares a scene before it is drawn: the shaders in the background, meanwhile one texture per frame.
   The first picture waits for both. Drawn any earlier, the whole page would stand still until they are done. */
export default function WarmUp() {
  const { gl, scene, camera, invalidate } = useThree();
  const ready = useRef(false);

  useEffect(() => {
    const textures = new Set();
    scene.traverse(({ material }) => [material].flat().forEach((one) => {
      if (one) Object.values(one).forEach((value) => { if (value?.isTexture && value.image) textures.add(value); });
    }));
    let frame = 0;
    let alive = true;
    const show = () => {
      if (!alive || ready.current) return;
      ready.current = true;
      // One picture that nobody sees hands all shapes to the graphics card, also those outside the view
      const culled = [];
      scene.traverse((node) => { if (node.frustumCulled) { culled.push(node); node.frustumCulled = false; } });
      gl.render(scene, camera);
      culled.forEach((node) => { node.frustumCulled = true; });
      gl.clear();
      invalidate();
    };
    const queue = [...textures];
    const uploads = new Promise((resolve) => {
      const next = () => {
        const texture = queue.shift();
        if (!texture) { resolve(); return; }
        gl.initTexture(texture);
        frame = requestAnimationFrame(next);
      };
      frame = requestAnimationFrame(next);
    });
    Promise.all([gl.compileAsync(scene, camera), uploads]).then(show, show);
    const late = window.setTimeout(show, 4000);
    return () => { alive = false; cancelAnimationFrame(frame); window.clearTimeout(late); };
  }, [gl, scene, camera, invalidate]);

  // With a priority above 0 this replaces the drawing of the canvas
  useFrame(() => { if (ready.current) gl.render(scene, camera); }, 1);
  return null;
}
