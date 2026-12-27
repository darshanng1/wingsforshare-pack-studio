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
  // Bright neutral photography light-tent enclosure — eliminates muddy grey/black shading
  envScene.background = new THREE.Color(0xeae6df);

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

  // Large overhead diffused silk scrim
  addSoftbox(18, 18, [0, 9.5, 0], [0, 0, 0], 0xffffff, 1.35);

  // Broad wrap-around front-right fill + crisp vertical key stripbox for clean cylindrical sheen
  addSoftbox(10, 12, [8.5, 2.5, 6.5], [0, 1.2, 0], 0xfffaf2, 1.15);
  addSoftbox(1.8, 13, [6.2, 2.4, 5.4], [0, 1.2, 0], 0xffffff, 2.35);

  // Broad cool-daylight left fill wall (prevents dark shaded side on bottles, cans & pouches)
  addSoftbox(11, 12, [-9, 2.8, 5.5], [0, 1.2, 0], 0xf3f7ff, 1.05);
  addSoftbox(1.6, 12, [-6.4, 2.2, 4.8], [0, 1.2, 0], 0xffffff, 1.65);

  // Clean rear wrap + twin rim strips to separate silhouettes cleanly on both light & dark sweeps
  addSoftbox(16, 10, [0, 3.2, -9.5], [0, 1.2, 0], 0xf7f5f0, 0.9);
  addSoftbox(2.0, 13, [-6.2, 3.0, -7.2], [0, 1.2, 0], 0xffffff, 1.9);
  addSoftbox(2.2, 12, [6.4, 2.6, -7.0], [0, 1.2, 0], 0xfff6ea, 1.45);

  // Subtle dark negative-fill cards at extreme sides for crisp product contrast (real tabletop trick)
  addSoftbox(2.2, 10, [10.5, 1.8, -1.5], [0, 1.2, 0], 0x56595e, 0.45);
  addSoftbox(2.2, 10, [-10.5, 1.8, -1.5], [0, 1.2, 0], 0x56595e, 0.45);

  // Bright neutral tabletop bounce floor
  addSoftbox(26, 26, [0, -5, 0], [0, 0, 0], 0xdcd7cf, 0.72);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(envScene, 0.025).texture;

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
      size * 0.45,
      size * 0.1,
      size * 0.5,
      size * 0.5,
      size * 0.85
    );
    grad.addColorStop(0, centerHex);
    grad.addColorStop(0.62, centerHex);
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

