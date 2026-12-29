import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

/* Prepares a scene before it comes into view: one texture per frame, then the shaders in the background.
   Otherwise the first visible picture has to do all of it at once and the page stutters. */
export default function WarmUp() {
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    const textures = new Set();
    scene.traverse(({ material }) => [material].flat().forEach((one) => {
      if (one) Object.values(one).forEach((value) => { if (value?.isTexture && value.image) textures.add(value); });
    }));
    const queue = [...textures];
    let frame = 0;
    let alive = true;
    const next = () => {
      const texture = queue.shift();
      if (texture) {
        gl.initTexture(texture);
        frame = requestAnimationFrame(next);
        return;
      }
      gl.compileAsync(scene, camera).then(() => { if (alive) invalidate(); }).catch(() => {});
    };
    frame = requestAnimationFrame(next);
    return () => { alive = false; cancelAnimationFrame(frame); };
  }, [gl, scene, camera, invalidate]);
  return null;
}
