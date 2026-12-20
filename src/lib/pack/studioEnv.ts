import * as THREE from "three";

/**
 * Generates a realistic commercial photography softbox environment map (PMREM)
 * so cans, tins, glossy laminated pouches, and glass bottles show crisp elongated
 * softbox reflections instead of muddy flat ambient bounce.
 */
export function createCommercialStudioEnv(
  renderer: THREE.WebGLRenderer
): THREE.Texture {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1f242c);

  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    colorHex: number,
    intensity: number
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(colorHex).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // Overhead diffused silk scrim
  addSoftbox(14, 14, [0, 9, 0], [0, 0, 0], 0xffffff, 1.55);

  // Key vertical stripbox (front-right warm white) — gives packaging sharp curved edge highlights
  addSoftbox(2.4, 12, [7.5, 2.2, 6.2], [0, 1.2, 0], 0xfff7ec, 2.8);

  // Subtle fill softbox (front-left cool daylight)
  addSoftbox(5.5, 9, [-8.5, 2.6, 5.2], [0, 1.2, 0], 0xeef4ff, 1.25);

  // Crisp narrow rim strip (back-left) — separates dark pouches, glass & bottles from background
  addSoftbox(2.2, 13, [-6.5, 3.0, -7.2], [0, 1.2, 0], 0xffffff, 2.5);

  // Subtle rear-right kicker
  addSoftbox(2.6, 10, [6.8, 2.5, -6.8], [0, 1.2, 0], 0xfff3de, 1.6);

  // Soft neutral bounce floor
  addSoftbox(24, 24, [0, -5, 0], [0, 0, 0], 0x6b7280, 0.45);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(envScene, 0.03).texture;

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (obj.material instanceof THREE.Material) obj.material.dispose();
    }
  });
  pmrem.dispose();

  return envTex;
}

/**
 * Generates a subtle seamless studio cyclorama radial vignette texture so both
 * live viewport AND native 2048px PNG exports look like a real photo sweep.
 */
export function createStudioBackdropTexture(
  centerHex: string,
  edgeHex: string
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.42,
      size * 0.05,
      size * 0.5,
      size * 0.5,
      size * 0.72
    );
    grad.addColorStop(0, centerHex);
    grad.addColorStop(0.55, centerHex);
    grad.addColorStop(1, edgeHex);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a smooth radial alpha falloff texture for the studio floor so it
 * dissolves cleanly into the radial cyclorama backdrop without a hard horizon line.
 */
export function createFloorFadeAlphaTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.06,
      size * 0.5,
      size * 0.5,
      size * 0.48
    );
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.28, "#f0f0f0");
    grad.addColorStop(0.55, "#606060");
    grad.addColorStop(0.85, "#080808");
    grad.addColorStop(1, "#000000");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

