import { useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import useInView from '../../hooks/useInView';
import setUpCanvas from './setUpCanvas';
import WarmUp from './WarmUp';
import KeepUp from './KeepUp';
import { useSharpness } from './quality';

/* Lets touch users keep scrolling the page: only horizontal drags turn the model. */
function TouchScroll() {
  const { gl, invalidate } = useThree();
  useEffect(() => {
    gl.domElement.style.touchAction = 'pan-y';
    invalidate();
  });
  return null;
}

/* Shared canvas for all technical models. Draws only on demand and only while visible.
   The studio light is built from panels, so no HDR file has to be loaded. */
export default function Stage3D({ children, camera, controls = true, controlProps, className, label, shadows = false }) {
  const ref = useRef(null);
  const dpr = useSharpness();
  const inView = useInView(ref, '80px');
  return (
    <div ref={ref} className={className} style={{ position: 'absolute', inset: 0 }} role="img" aria-label={label}>
      <Canvas
        frameloop={inView ? 'demand' : 'never'}
        shadows={shadows ? 'soft' : false}
        dpr={dpr}
        camera={camera}
        onCreated={setUpCanvas}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={shadows ? 0.12 : 0.35} />
        <directionalLight
          position={shadows ? [6.5, 7.5, 6] : [4, 7, 6]}
          color={shadows ? '#ffeed6' : '#ffffff'}
          intensity={shadows ? 3.4 : 1.5}
          castShadow={shadows}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-7.5}
          shadow-camera-right={7.5}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-camera-far={30}
          shadow-normalBias={0.02}
          shadow-radius={2.5}
        />
        <directionalLight position={[-6, 2, -4]} intensity={0.5} />
        <Environment resolution={128} frames={1}>
          <Lightformer intensity={2.6} position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[9, 5, 1]} />
          <Lightformer intensity={1.5} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[7, 3, 1]} />
          <Lightformer intensity={1.8} position={[6, 2, 1]} rotation-y={-Math.PI / 2} scale={[4, 5, 1]} color="#ffe3bd" />
          <Lightformer intensity={0.7} position={[0, 0, 7]} scale={[8, 2, 1]} />
        </Environment>
        {children}
        <WarmUp />
        <KeepUp />
        {controls && <OrbitControls makeDefault enablePan={false} enableZoom={false} enableDamping dampingFactor={0.12} {...controlProps} />}
        <TouchScroll />
      </Canvas>
    </div>
  );
}
