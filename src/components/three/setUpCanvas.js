/* When the graphics driver takes a WebGL context away, browsers paint the canvas white. A canvas that
   covers the screen has to disappear until the context is back. For onCreated of a Canvas. */
export default function setUpCanvas({ gl }) {
  // Asking for shader errors makes the page wait for the graphics driver. Only useful while developing.
  gl.debug.checkShaderErrors = import.meta.env.DEV;
  const el = gl.domElement;
  el.addEventListener('webglcontextlost', () => { el.style.display = 'none'; });
  el.addEventListener('webglcontextrestored', () => { el.style.display = 'block'; });
}
