/* eslint-disable react/no-unknown-property */
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const TARGET_MODEL_SIZE = 11.5;
const START_Y_OFFSET = Math.PI / 2;

function CampusModel() {
  const { scene } = useGLTF('/campus.glb');
  const rootRef = useRef();

  useLayoutEffect(() => {
    if (!rootRef.current) return;

    const box = new THREE.Box3().setFromObject(rootRef.current);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = TARGET_MODEL_SIZE / maxDim;

    rootRef.current.position.x -= center.x;
    rootRef.current.position.y -= box.min.y;
    rootRef.current.position.z -= center.z;
    rootRef.current.scale.setScalar(scale);
  }, []);

  return <primitive ref={rootRef} object={scene} />;
}

function RotatingCampus({ progressRef, requestRenderRef }) {
  const groupRef = useRef();
  const invalidate = useThree((state) => state.invalidate);

  // The canvas only renders on demand; let the scroll handler ask for a frame.
  useEffect(() => {
    requestRenderRef.current = () => invalidate();
    return () => {
      requestRenderRef.current = null;
    };
  }, [invalidate, requestRenderRef]);

  useFrame(() => {
    if (!groupRef.current || progressRef.current === undefined) return;
    const rotationProgress = Math.min(progressRef.current / 0.7, 1);
    const eased = rotationProgress < 0.5
      ? 2 * rotationProgress * rotationProgress
      : 1 - (-2 * rotationProgress + 2) ** 2 / 2;
    groupRef.current.rotation.y = START_Y_OFFSET + eased * Math.PI * 2;
  });

  return (
    <group ref={groupRef}>
      <CampusModel />
    </group>
  );
}

export default function CampusScene({ progressRef, requestRenderRef }) {
  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 8, 5]} intensity={1.2} />
      <directionalLight position={[-3, 4, -2]} intensity={0.4} />
      <RotatingCampus progressRef={progressRef} requestRenderRef={requestRenderRef} />
    </>
  );
}

// Removed preload - model loads on-demand when section is visible
