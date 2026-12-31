/* Address of a model. The fingerprint of the file (from vite.config.js) is part of it, so browsers may keep
   a model for good and still fetch the new one after a change. */
export const modelUrl = (name) => `/models/${name}.glb?v=${__MODELS__[name]}`;
