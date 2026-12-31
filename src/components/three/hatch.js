import * as THREE from 'three';

/* Hatching at 45 degrees, as on a technical drawing */
export function hatchTexture(base, line) {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = line;
  ctx.lineWidth = 5;
  for (let i = -size; i <= size * 2; i += size) {
    ctx.beginPath();
    ctx.moveTo(i - 8, size + 8);
    ctx.lineTo(i + size + 8, -8);
    ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / 7, 1 / 7);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
