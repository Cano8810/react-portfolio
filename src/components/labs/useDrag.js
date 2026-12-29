import { useCallback, useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const hit = new THREE.Vector3();

/* Drags an object over a horizontal plane. The camera stays still meanwhile, and on touch
   screens the page does not scroll as long as a part is held. */
export default function useDrag() {
  const { gl, camera, get } = useThree();
  const stop = useRef(null);

  useEffect(() => {
    const el = gl.domElement;
    const hold = (event) => { if (stop.current) event.preventDefault(); };
    el.addEventListener('touchstart', hold, { passive: false });
    return () => { el.removeEventListener('touchstart', hold); stop.current?.(); };
  }, [gl]);

  return useCallback((event, { height = 0, onMove, onEnd }) => {
    event.stopPropagation();
    stop.current?.();
    const { controls } = get();
    if (controls) controls.enabled = false;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -height);
    const move = (e) => {
      const box = gl.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) onMove(hit, e);
    };
    const finish = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (controls) controls.enabled = true;
      stop.current = null;
      onEnd?.();
    };
    stop.current = finish;
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }, [gl, camera, get]);
}
