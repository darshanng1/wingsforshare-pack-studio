import * as THREE from "three";
import {
  MATERIAL_FINISHES,
  type MaterialFinishId,
  type TemplateId,
} from "./industryCatalog";
import { createCrimpTexture, createWoodLidTexture } from "./textures";

export type { TemplateId, MaterialFinishId };

export interface PackDimensionsMm {
  widthMm: number;
  heightMm: number;
  depthMm: number;
}

export interface BuildTemplateParams {
  accentHex: string;
  finishId?: MaterialFinishId;
  dimensions?: PackDimensionsMm;
  labelTexture: THREE.CanvasTexture;
  backLabelTexture?: THREE.CanvasTexture;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
}

export interface BuiltTemplate {
  group: THREE.Group;
  tintableMaterials: THREE.MeshStandardMaterial[];
  labelMaterials: THREE.MeshStandardMaterial[];
  backLabelMaterials: THREE.MeshStandardMaterial[];
  shadowScale: number;
  bounds: { width: number; height: number; depth: number };
}

function getFinishProps(finishId: MaterialFinishId = "matte") {
  return (
    MATERIAL_FINISHES.find((f) => f.id === finishId) || MATERIAL_FINISHES[0]
  );
}

function makeLabelMat(texture: THREE.CanvasTexture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.72,
    metalness: 0.02,
    envMapIntensity: 0.28,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

function makeBodyMat(
  accentHex: string,
  finishId: MaterialFinishId = "matte",
  doubleSide = false
): THREE.MeshStandardMaterial {
  const f = getFinishProps(finishId);
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: f.roughness,
    metalness: f.metalness,
    envMapIntensity: Math.max(0.32, f.envMapIntensity * 1.1),
    side: doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
}

/**
 * Normalizes real physical millimeters (W × H × D mm) into hero studio units
 * while preserving the EXACT physical W:H:D aspect ratio!
 */
function normDims(
  dims: PackDimensionsMm | undefined,
  fallback: PackDimensionsMm,
  targetMax = 2.4
) {
  const wMm = Math.max(15, Math.min(600, dims?.widthMm || fallback.widthMm));
  const hMm = Math.max(15, Math.min(600, dims?.heightMm || fallback.heightMm));
  const dMm = Math.max(8, Math.min(600, dims?.depthMm || fallback.depthMm));
  const maxDim = Math.max(wMm, hMm, dMm, 1);
  const scale = targetMax / maxDim;
  return {
    w: wMm * scale,
    h: hMm * scale,
    d: dMm * scale,
    s: scale,
    wMm,
    hMm,
    dMm,
  };
}

/**
 * Helper to mount BOTH front (+Z) and back (-Z) curved wrap labels flush on a cylinder/cone.
 */
function addCylWrapLabels(
  group: THREE.Group,
  rTop: number,
  rBot: number,
  height: number,
  yCenter: number,
  frontTex: THREE.CanvasTexture,
  backTex: THREE.CanvasTexture,
  arcFraction = 0.88,
  renderOrder = 3
): { frontMat: THREE.MeshStandardMaterial; backMat: THREE.MeshStandardMaterial } {
  const arc = Math.PI * Math.max(0.5, Math.min(0.96, arcFraction));
  const offset = 0.005;

  const frontMat = makeLabelMat(frontTex);
  const frontMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      rTop + offset,
      rBot + offset,
      height,
      48,
      1,
      true,
      -arc / 2,
      arc
    ),
    frontMat
  );
  frontMesh.position.y = yCenter;
  frontMesh.renderOrder = renderOrder;
  group.add(frontMesh);

  const backMat = makeLabelMat(backTex);
  const backMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(
      rTop + offset,
      rBot + offset,
      height,
      48,
      1,
      true,
      Math.PI - arc / 2,
      arc
    ),
    backMat
  );
  backMesh.position.y = yCenter;
  backMesh.renderOrder = renderOrder;
  group.add(backMesh);

  return { frontMat, backMat };
}

const BRASS_MAT_PROPS = { color: 0xc8a35a, roughness: 0.24, metalness: 0.92 };
const STEEL_MAT_PROPS = { color: 0xd4d8de, roughness: 0.2, metalness: 0.94 };
const DARK_MAT_PROPS = { color: 0x181c24, roughness: 0.48, metalness: 0.14 };

export function disposeGroupResources(group: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  group.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
      geometries.add(child.geometry);
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => materials.add(m));
      } else if (child.material) {
        materials.add(child.material);
      }
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => {
    if ("map" in m && m.map instanceof THREE.Texture && m.userData?.ownsMap) {
      m.map.dispose();
    }
    if ("bumpMap" in m && m.bumpMap instanceof THREE.Texture && m.userData?.ownsMap) {
      m.bumpMap.dispose();
    }
    m.dispose();
  });
}

/* -------------------------------------------------------------------------- */
/* 1. STAND-UP ZIPPER POUCH (PARAMETRIC W × H × D mm)                         */
/* -------------------------------------------------------------------------- */
function pouchHalfDepth(uNorm: number, vNorm: number, maxHalfD: number): number {
  const u = Math.max(-1, Math.min(1, uNorm));
  const v = Math.max(0, Math.min(1, vNorm));
  const widthFalloff = Math.cos(u * Math.PI * 0.5);
  const edgePinch = Math.pow(Math.max(0, widthFalloff), 0.72);
  const heightEnvelope =
    v < 0.84
      ? Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, v / 0.84), 1.85)), 0.78) *
        (0.62 + 0.38 * Math.sin(Math.min(1, v / 0.35) * Math.PI * 0.5))
      : 0.03;
  const belly = Math.sin(Math.min(1, v / 0.86) * Math.PI) * 0.22;
  return 0.014 + maxHalfD * (0.82 * heightEnvelope + belly * 0.6) * edgePinch;
}

function buildPouchSurfacePanel(
  width: number,
  height: number,
  yBottom: number,
  maxHalfD: number,
  side: 1 | -1,
  uMin: number,
  uMax: number,
  vMin: number,
  vMax: number,
  offset: number,
  segX = 28,
  segY = 28
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segX, segY);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const tx = px / Math.max(0.001, width / 2);
    const ty = (py + height / 2) / Math.max(0.001, height);
    const uNorm = uMin + ((tx + 1) / 2) * (uMax - uMin);
    const vNorm = vMin + ty * (vMax - vMin);
    pos.setZ(i, pouchHalfDepth(uNorm, vNorm, maxHalfD) + offset);
  }
  geo.translate(0, yBottom + height / 2, 0);
  if (side === -1) geo.rotateY(Math.PI);
  geo.computeVertexNormals();
  return geo;
}

function buildStandUpPouch(params: BuildTemplateParams): BuiltTemplate {
  const { w, h, d } = normDims(params.dimensions, { widthMm: 160, heightMm: 230, depthMm: 80 }, 2.42);
  const halfD = d * 0.5;
  const group = new THREE.Group();
  const accentColor = new THREE.Color(params.accentHex);

  const bodyMat = makeBodyMat(params.accentHex, params.finishId, true);
  const frontShell = new THREE.Mesh(
    buildPouchSurfacePanel(w, h, 0, halfD, 1, -1, 1, 0, 1, 0, 36, 38),
    bodyMat
  );
  frontShell.castShadow = true;
  frontShell.receiveShadow = true;
  group.add(frontShell);

  const backShell = new THREE.Mesh(
    buildPouchSurfacePanel(w, h, 0, halfD, -1, -1, 1, 0, 1, 0, 36, 38),
    bodyMat
  );
  backShell.castShadow = true;
  backShell.receiveShadow = true;
  group.add(backShell);

  const baseGeo = new THREE.CylinderGeometry(w * 0.45, w * 0.41, Math.max(0.06, h * 0.036), 36);
  baseGeo.scale(1, 1, Math.max(0.28, (d * 0.68) / w));
  const gussetMat = makeBodyMat(params.accentHex, params.finishId);
  gussetMat.color.copy(accentColor).multiplyScalar(0.72);
  const baseMesh = new THREE.Mesh(baseGeo, gussetMat);
  baseMesh.position.y = Math.max(0.03, h * 0.018);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  const crimpTex = createCrimpTexture(params.maxAnisotropy);
  const crimpMat = new THREE.MeshStandardMaterial({
    color: accentColor.clone().multiplyScalar(0.78),
    bumpMap: crimpTex,
    bumpScale: 0.022,
    roughness: params.finishId === "gloss" ? 0.24 : 0.48,
    metalness: params.finishId === "foil" ? 0.42 : 0.08,
  });
  crimpMat.userData.ownsMap = true;

  const topSealH = h * 0.068;
  const topSeal = new THREE.Mesh(new THREE.BoxGeometry(w + 0.008, topSealH, 0.026), crimpMat);
  topSeal.position.y = h - topSealH / 2;
  topSeal.castShadow = true;
  group.add(topSeal);

  const sideSealW = Math.max(0.042, w * 0.036);
  const sideSealGeo = new THREE.BoxGeometry(sideSealW, h - topSealH * 0.5, 0.022);
  [-1, 1].forEach((s) => {
    const ss = new THREE.Mesh(sideSealGeo, crimpMat);
    ss.position.set(s * (w / 2 - sideSealW * 0.42), h / 2 + topSealH * 0.22, 0);
    group.add(ss);
  });

  // Subtle recessed V tear-notches inside the top side-seal margins
  const notchMat = new THREE.MeshStandardMaterial({
    color: 0x111514,
    roughness: 0.85,
    metalness: 0,
  });
  const notchGeo = new THREE.BoxGeometry(0.032, 0.018, 0.032);
  [-1, 1].forEach((s) => {
    const n = new THREE.Mesh(notchGeo, notchMat);
    n.position.set(s * (w / 2 - 0.004), h - topSealH - 0.05, 0);
    n.rotation.z = s * 0.28;
    group.add(n);
  });

  // Color-matched embossed double-track press-to-close zipper on BOTH Front & Back
  const zipMat = new THREE.MeshStandardMaterial({
    color: accentColor.clone().multiplyScalar(0.58),
    roughness: 0.46,
    metalness: 0.06,
  });
  const zipY = h - topSealH - 0.115;
  const zipW = w - sideSealW * 1.9;
  const zipRidgeGeo = new THREE.BoxGeometry(zipW, 0.011, 0.012);
  [1, -1].forEach((side) => {
    const zBase = side * (pouchHalfDepth(0, zipY / h, halfD) + 0.006);
    const upper = new THREE.Mesh(zipRidgeGeo, zipMat);
    upper.position.set(0, zipY + 0.011, zBase);
    group.add(upper);
    const lower = new THREE.Mesh(zipRidgeGeo, zipMat);
    lower.position.set(0, zipY - 0.011, zBase);
    group.add(lower);
  });

  // Micro-molded color-matched degassing valve flush IN FRONT of the full-bleed print (0.012 offset)
  const valveY = h * 0.84;
  const valveR = Math.min(0.056, w * 0.036);
  const valveZ = pouchHalfDepth(0, valveY / h, halfD) + 0.018;
  const valveFlangeMat = new THREE.MeshStandardMaterial({
    color: accentColor.clone().multiplyScalar(0.88),
    roughness: 0.44,
    metalness: 0.06,
  });
  const valveRingMat = new THREE.MeshStandardMaterial({
    color: accentColor.clone().multiplyScalar(0.55),
    roughness: 0.55,
    metalness: 0.04,
  });
  const valve = new THREE.Mesh(
    new THREE.CylinderGeometry(valveR, valveR * 1.03, 0.014, 32),
    valveFlangeMat
  );
  valve.rotation.x = Math.PI / 2 - 0.04;
  valve.position.set(0, valveY, valveZ);
  valve.renderOrder = 4;
  group.add(valve);

  const valveRing = new THREE.Mesh(
    new THREE.TorusGeometry(valveR * 0.62, valveR * 0.08, 12, 32),
    valveRingMat
  );
  valveRing.position.set(0, valveY, valveZ + 0.006);
  valveRing.renderOrder = 5;
  group.add(valveRing);

  const valveCore = new THREE.Mesh(
    new THREE.CylinderGeometry(valveR * 0.22, valveR * 0.22, 0.016, 20),
    valveRingMat
  );
  valveCore.rotation.x = Math.PI / 2 - 0.04;
  valveCore.position.set(0, valveY, valveZ + 0.003);
  valveCore.renderOrder = 5;
  group.add(valveCore);

  // Full-bleed edge-to-edge laminated print right inside the heat seals (NO sticker borders, ZERO z-fighting!)
  const lw = w - sideSealW * 1.05;
  const lh = h - topSealH * 0.96;
  const ly = h * 0.012;
  const frontLabelMat = makeLabelMat(params.labelTexture);
  const frontPrint = new THREE.Mesh(
    buildPouchSurfacePanel(lw, lh, ly, halfD, 1, -lw / w, lw / w, ly / h, (ly + lh) / h, 0.012, 36, 38),
    frontLabelMat
  );
  frontPrint.receiveShadow = true;
  frontPrint.renderOrder = 2;
  group.add(frontPrint);

  const backLabelMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  const backPrint = new THREE.Mesh(
    buildPouchSurfacePanel(lw, lh, ly, halfD, -1, -lw / w, lw / w, ly / h, (ly + lh) / h, 0.012, 36, 38),
    backLabelMat
  );
  backPrint.receiveShadow = true;
  backPrint.renderOrder = 2;
  group.add(backPrint);

  return {
    group,
    tintableMaterials: [bodyMat, gussetMat, crimpMat],
    labelMaterials: [frontLabelMat],
    backLabelMaterials: [backLabelMat],
    shadowScale: Math.max(2.1, w * 1.75),
    bounds: { width: w, height: h, depth: d },
  };
}

/* -------------------------------------------------------------------------- */
/* 2. CHOCOLATE BAR HORIZONTAL FLOW WRAP (NEW!)                               */
/* -------------------------------------------------------------------------- */
function buildChocolateBar(params: BuildTemplateParams): BuiltTemplate {
  const { w, h, d } = normDims(params.dimensions, { widthMm: 160, heightMm: 78, depthMm: 16 }, 2.6);
  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId ?? "foil", true);

  const bodyW = w * 0.82;
  const finW = (w - bodyW) * 0.5;
  const halfD = Math.max(0.08, d * 0.5);
  const yCenter = h * 0.5 + 0.14;

  const buildBarShell = (
    side: 1 | -1,
    offset = 0,
    sw = bodyW,
    sh = h,
    refW = bodyW,
    refH = h
  ) => {
    const geo = new THREE.PlaneGeometry(sw, sh, 32, 20);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const tx = Math.max(-1, Math.min(1, pos.getX(i) / (refW / 2)));
      const ty = Math.max(-1, Math.min(1, pos.getY(i) / (refH / 2)));
      // Classic rectangular molded chocolate bar with soft pillow shoulders
      const edgeX = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(tx), 6)), 0.35);
      const edgeY = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(ty), 5)), 0.35);
      pos.setZ(i, 0.01 + halfD * edgeX * edgeY + offset);
    }
    geo.translate(0, yCenter, 0);
    if (side === -1) geo.rotateY(Math.PI);
    geo.computeVertexNormals();
    return geo;
  };

  const front = new THREE.Mesh(buildBarShell(1), bodyMat);
  front.castShadow = true;
  front.receiveShadow = true;
  group.add(front);

  const back = new THREE.Mesh(buildBarShell(-1), bodyMat);
  back.castShadow = true;
  back.receiveShadow = true;
  group.add(back);

  const crimpTex = createCrimpTexture(params.maxAnisotropy);
  const crimpMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.accentHex).multiplyScalar(1.08),
    bumpMap: crimpTex,
    bumpScale: 0.025,
    roughness: 0.28,
    metalness: 0.58,
    envMapIntensity: 0.9,
  });
  crimpMat.userData.ownsMap = true;

  // Left & Right serrated flow-wrap crimp fins
  [-1, 1].forEach((s) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(finW + 0.02, h * 0.96, 0.026), crimpMat);
    fin.position.set(s * (bodyW / 2 + finW / 2 - 0.01), yCenter, 0);
    fin.castShadow = true;
    group.add(fin);
  });

  // Horizontal back fin seal flap
  const rearFin = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.02, h * 0.14, 0.024), crimpMat);
  rearFin.position.set(0, yCenter, -halfD - 0.016);
  group.add(rearFin);

  const frontLabelMat = makeLabelMat(params.labelTexture);
  group.add(
    new THREE.Mesh(
      buildBarShell(1, 0.008, bodyW * 0.92, h * 0.88, bodyW, h),
      frontLabelMat
    )
  );

  const backLabelMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  group.add(
    new THREE.Mesh(
      buildBarShell(-1, 0.008, bodyW * 0.92, h * 0.88, bodyW, h),
      backLabelMat
    )
  );

  return {
    group,
    tintableMaterials: [bodyMat, crimpMat],
    labelMaterials: [frontLabelMat],
    backLabelMaterials: [backLabelMat],
    shadowScale: Math.max(2.4, w * 1.15),
    bounds: { width: w, height: yCenter + h / 2, depth: d },
  };
}

/* -------------------------------------------------------------------------- */
/* 3. PILLOW SACHET / PACKET (PARAMETRIC W × H × D mm)                        */
/* -------------------------------------------------------------------------- */
function buildSachet(params: BuildTemplateParams): BuiltTemplate {
  const { w, h, d } = normDims(params.dimensions, { widthMm: 95, heightMm: 130, depthMm: 24 }, 2.28);
  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId, true);
  const crimpH = Math.max(0.11, h * 0.068);
  const innerH = h - crimpH * 2;
  const halfD = Math.max(0.09, d * 0.52);

  const buildShell = (
    side: 1 | -1,
    scaleOff = 0,
    sw = w,
    sh = innerH,
    refW = w,
    refH = innerH
  ) => {
    const geo = new THREE.PlaneGeometry(sw, sh, 28, 28);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const tx = Math.max(-1, Math.min(1, pos.getX(i) / Math.max(0.001, refW / 2)));
      const ty = Math.max(-1, Math.min(1, pos.getY(i) / Math.max(0.001, refH / 2)));
      const bulge = Math.cos(tx * Math.PI * 0.5) * Math.cos(ty * Math.PI * 0.5);
      pos.setZ(i, 0.01 + Math.pow(Math.max(0, bulge), 0.7) * halfD + scaleOff);
    }
    geo.translate(0, h * 0.5, 0);
    if (side === -1) geo.rotateY(Math.PI);
    geo.computeVertexNormals();
    return geo;
  };

  const front = new THREE.Mesh(buildShell(1), bodyMat);
  front.castShadow = true;
  group.add(front);
  const back = new THREE.Mesh(buildShell(-1), bodyMat);
  back.castShadow = true;
  group.add(back);

  const crimpTex = createCrimpTexture(params.maxAnisotropy);
  const crimpMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.accentHex).multiplyScalar(0.95),
    bumpMap: crimpTex,
    bumpScale: 0.022,
    roughness: 0.36,
    metalness: 0.28,
  });
  crimpMat.userData.ownsMap = true;

  const topCrimp = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, crimpH, 0.03), crimpMat);
  topCrimp.position.y = h - crimpH / 2;
  group.add(topCrimp);

  const botCrimp = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, crimpH, 0.03), crimpMat);
  botCrimp.position.y = crimpH / 2;
  botCrimp.castShadow = true;
  group.add(botCrimp);

  const fin = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.08, w * 0.06), innerH + 0.04, 0.024), crimpMat);
  fin.position.set(0, h / 2, -halfD - 0.014);
  group.add(fin);

  const frontLabelMat = makeLabelMat(params.labelTexture);
  group.add(
    new THREE.Mesh(
      buildShell(1, 0.008, w * 0.88, innerH * 0.88, w, innerH),
      frontLabelMat
    )
  );

  const backLabelMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  group.add(
    new THREE.Mesh(
      buildShell(-1, 0.008, w * 0.88, innerH * 0.88, w, innerH),
      backLabelMat
    )
  );

  return {
    group,
    tintableMaterials: [bodyMat, crimpMat],
    labelMaterials: [frontLabelMat],
    backLabelMaterials: [backLabelMat],
    shadowScale: Math.max(1.8, w * 1.4),
    bounds: { width: w, height: h, depth: d },
  };
}

/* -------------------------------------------------------------------------- */
/* 4. DROPPER SERUM BOTTLE (PARAMETRIC Ø × H mm + FRONT & BACK WRAP)          */
/* -------------------------------------------------------------------------- */
function buildSerumBottle(params: BuildTemplateParams): BuiltTemplate {
  const { w: diam, h } = normDims(params.dimensions, { widthMm: 38, heightMm: 112, depthMm: 38 }, 2.75);
  const r = Math.min(0.85, Math.max(0.38, diam * 0.52));
  const bodyH = h * 0.56;
  const shoulderY = bodyH + h * 0.14;
  const neckY = shoulderY + h * 0.1;

  const group = new THREE.Group();
  const accentColor = new THREE.Color(params.accentHex);

  const outerProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(r * 0.9, 0.0),
    new THREE.Vector2(r, 0.08),
    new THREE.Vector2(r, bodyH),
    new THREE.Vector2(r * 0.92, bodyH + h * 0.06),
    new THREE.Vector2(r * 0.48, shoulderY),
    new THREE.Vector2(r * 0.42, neckY),
    new THREE.Vector2(r * 0.36, neckY),
  ];
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: accentColor,
    roughness: 0.14,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transmission: params.isSoftwareGl ? 0 : 0.68,
    thickness: 0.6,
    ior: 1.52,
    transparent: true,
    opacity: params.isSoftwareGl ? 0.85 : 0.96,
    attenuationColor: accentColor,
    attenuationDistance: 1.2,
  });
  const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(outerProfile, 48), bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyMesh.renderOrder = 2;
  group.add(bodyMesh);

  const liquidMat = new THREE.MeshStandardMaterial({
    color: accentColor.clone().multiplyScalar(0.72),
    roughness: 0.25,
    metalness: 0.05,
  });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.84, r * 0.84, bodyH * 0.9, 36), liquidMat);
  liquid.position.y = bodyH * 0.5;
  group.add(liquid);

  const baseRing = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.92, r * 0.88, 0.1, 40),
    new THREE.MeshStandardMaterial(STEEL_MAT_PROPS)
  );
  baseRing.position.y = 0.05;
  group.add(baseRing);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.48, r * 0.52, 0.18, 40),
    new THREE.MeshStandardMaterial(STEEL_MAT_PROPS)
  );
  collar.position.y = shoulderY + 0.08;
  collar.castShadow = true;
  group.add(collar);

  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.5, r * 0.48, 0.28, 36),
    new THREE.MeshStandardMaterial(DARK_MAT_PROPS)
  );
  cap.position.y = neckY + 0.08;
  cap.castShadow = true;
  cap.userData.animPart = "lid";
  group.add(cap);

  const trimRing = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.45, 0.022, 16, 40),
    new THREE.MeshStandardMaterial(BRASS_MAT_PROPS)
  );
  trimRing.rotation.x = Math.PI / 2;
  trimRing.position.y = neckY + 0.22;
  trimRing.userData.animPart = "lid";
  group.add(trimRing);

  const bulbProfile = [
    new THREE.Vector2(0.0, neckY + 0.62),
    new THREE.Vector2(r * 0.22, neckY + 0.58),
    new THREE.Vector2(r * 0.31, neckY + 0.46),
    new THREE.Vector2(r * 0.31, neckY + 0.22),
    new THREE.Vector2(r * 0.4, neckY + 0.18),
  ];
  const bulb = new THREE.Mesh(
    new THREE.LatheGeometry(bulbProfile, 32),
    new THREE.MeshStandardMaterial({ color: 0x1f2430, roughness: 0.78, metalness: 0.02 })
  );
  bulb.castShadow = true;
  group.add(bulb);

  const { frontMat, backMat } = addCylWrapLabels(
    group,
    r,
    r,
    bodyH * 0.72,
    bodyH * 0.52,
    params.labelTexture,
    params.backLabelTexture ?? params.labelTexture,
    0.86
  );

  return {
    group,
    tintableMaterials: [bodyMat, liquidMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(1.8, r * 3.1),
    bounds: { width: r * 2, height: neckY + 0.62, depth: r * 2 },
  };
}

/* -------------------------------------------------------------------------- */
/* 5. PUMP LOTION BOTTLE (PARAMETRIC Ø × H mm + FRONT & BACK WRAP)            */
/* -------------------------------------------------------------------------- */
function buildPumpBottle(params: BuildTemplateParams): BuiltTemplate {
  const { w: diam, h } = normDims(params.dimensions, { widthMm: 68, heightMm: 188, depthMm: 68 }, 2.75);
  const r = Math.min(0.9, Math.max(0.42, diam * 0.52));
  const bodyH = h * 0.64;

  const group = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(r * 0.92, 0.0),
    new THREE.Vector2(r, 0.08),
    new THREE.Vector2(r, bodyH),
    new THREE.Vector2(r * 0.9, bodyH + 0.2),
    new THREE.Vector2(r * 0.45, bodyH + 0.34),
    new THREE.Vector2(r * 0.42, bodyH + 0.46),
  ];
  const bodyMat = makeBodyMat(params.accentHex, params.finishId);
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.46, r * 0.49, 0.22, 36),
    new THREE.MeshStandardMaterial(BRASS_MAT_PROPS)
  );
  collar.position.y = bodyH + 0.42;
  group.add(collar);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.16, r * 0.16, 0.28, 24),
    new THREE.MeshStandardMaterial(STEEL_MAT_PROPS)
  );
  stem.position.y = bodyH + 0.66;
  group.add(stem);

  const headMat = new THREE.MeshStandardMaterial(DARK_MAT_PROPS);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.32, r * 0.32, 0.13, 32), headMat);
  head.position.y = bodyH + 0.8;
  head.castShadow = true;
  group.add(head);

  const spout = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, 0.1, r * 0.85), headMat);
  spout.position.set(0, bodyH + 0.8, r * 0.4);
  spout.castShadow = true;
  group.add(spout);

  const { frontMat, backMat } = addCylWrapLabels(
    group,
    r,
    r,
    bodyH * 0.72,
    bodyH * 0.52,
    params.labelTexture,
    params.backLabelTexture ?? params.labelTexture,
    0.88
  );

  return {
    group,
    tintableMaterials: [bodyMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(2.0, r * 3.0),
    bounds: { width: r * 2, height: bodyH + 0.86, depth: r * 2 },
  };
}

/* -------------------------------------------------------------------------- */
/* 6. CERAMIC / HONEY JAR (PARAMETRIC Ø × H mm + FRONT & BACK WRAP)           */
/* -------------------------------------------------------------------------- */
function buildCoffeeJar(params: BuildTemplateParams): BuiltTemplate {
  const { w: diam, h } = normDims(params.dimensions, { widthMm: 105, heightMm: 140, depthMm: 105 }, 2.35);
  const r = Math.min(1.05, Math.max(0.5, diam * 0.5));
  const bodyH = h * 0.74;

  const group = new THREE.Group();
  const jarProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(r * 0.88, 0.0),
    new THREE.Vector2(r * 0.98, 0.14),
    new THREE.Vector2(r, bodyH * 0.86),
    new THREE.Vector2(r * 0.95, bodyH),
    new THREE.Vector2(r * 0.82, bodyH + 0.12),
    new THREE.Vector2(r * 0.82, bodyH + 0.2),
    new THREE.Vector2(r * 0.74, bodyH + 0.2),
  ];
  const bodyMat = makeBodyMat(params.accentHex, params.finishId);
  const bodyMesh = new THREE.Mesh(new THREE.LatheGeometry(jarProfile, 48), bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  group.add(bodyMesh);

  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.91, r * 0.86, 0.11, 40),
    new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.82, metalness: 0.02 })
  );
  foot.position.y = 0.055;
  group.add(foot);

  const woodTex = createWoodLidTexture(params.maxAnisotropy);
  const lidMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.64,
    metalness: 0.03,
  });
  lidMat.userData.ownsMap = true;

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.87, r * 0.85, 0.22, 48), lidMat);
  lid.position.y = bodyH + 0.24;
  lid.castShadow = true;
  lid.userData.animPart = "lid";
  group.add(lid);

  const knobProfile = [
    new THREE.Vector2(0.0, bodyH + 0.62),
    new THREE.Vector2(r * 0.22, bodyH + 0.6),
    new THREE.Vector2(r * 0.28, bodyH + 0.5),
    new THREE.Vector2(r * 0.19, bodyH + 0.4),
    new THREE.Vector2(r * 0.19, bodyH + 0.34),
  ];
  const knob = new THREE.Mesh(new THREE.LatheGeometry(knobProfile, 32), lidMat);
  knob.castShadow = true;
  knob.userData.animPart = "lid";
  group.add(knob);

  const band = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.86, 0.022, 16, 48),
    new THREE.MeshStandardMaterial(BRASS_MAT_PROPS)
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = bodyH + 0.13;
  group.add(band);

  const { frontMat, backMat } = addCylWrapLabels(
    group,
    r,
    r * 0.99,
    bodyH * 0.58,
    bodyH * 0.48,
    params.labelTexture,
    params.backLabelTexture ?? params.labelTexture,
    0.88
  );

  return {
    group,
    tintableMaterials: [bodyMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(2.2, r * 2.9),
    bounds: { width: r * 2, height: bodyH + 0.62, depth: r * 2 },
  };
}

/* -------------------------------------------------------------------------- */
/* 7. CYLINDRICAL TEA / BOOST / METAL CANISTER (PARAMETRIC Ø × H mm)          */
/* -------------------------------------------------------------------------- */
function buildTeaTin(params: BuildTemplateParams): BuiltTemplate {
  const { w: diam, h } = normDims(params.dimensions, { widthMm: 85, heightMm: 135, depthMm: 85 }, 2.35);
  const r = Math.min(1.05, Math.max(0.45, diam * 0.5));
  const bodyH = h * 0.88;
  const lidH = Math.max(0.24, h * 0.18);

  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, bodyH, 56), bodyMat);
  body.position.y = bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const steelMat = new THREE.MeshStandardMaterial(STEEL_MAT_PROPS);
  const botRim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, 0.032, 16, 56), steelMat);
  botRim.rotation.x = Math.PI / 2;
  botRim.position.y = 0.032;
  group.add(botRim);

  const lidMat = makeBodyMat(params.accentHex, params.finishId);
  lidMat.color.copy(new THREE.Color(params.accentHex)).multiplyScalar(0.86);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.03, r * 1.03, lidH, 56), lidMat);
  lid.position.y = bodyH + lidH * 0.18;
  lid.castShadow = true;
  lid.userData.animPart = "lid";
  group.add(lid);

  const lidRing = new THREE.Mesh(
    new THREE.TorusGeometry(r * 1.03, 0.02, 14, 56),
    new THREE.MeshStandardMaterial(BRASS_MAT_PROPS)
  );
  lidRing.rotation.x = Math.PI / 2;
  lidRing.position.y = bodyH - lidH * 0.32;
  lidRing.userData.animPart = "lid";
  group.add(lidRing);

  const topBead = new THREE.Mesh(
    new THREE.SphereGeometry(Math.min(0.11, r * 0.14), 24, 16),
    new THREE.MeshStandardMaterial(BRASS_MAT_PROPS)
  );
  topBead.position.y = bodyH + lidH * 0.72;
  topBead.userData.animPart = "lid";
  group.add(topBead);

  const { frontMat, backMat } = addCylWrapLabels(
    group,
    r,
    r,
    bodyH * 0.7,
    bodyH * 0.44,
    params.labelTexture,
    params.backLabelTexture ?? params.labelTexture,
    0.9
  );

  return {
    group,
    tintableMaterials: [bodyMat, lidMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(2.0, r * 2.9),
    bounds: { width: r * 2.06, height: bodyH + lidH * 0.82, depth: r * 2.06 },
  };
}

/* -------------------------------------------------------------------------- */
/* 8. BEVERAGE ALUMINUM CAN (PARAMETRIC Ø × H mm + FULL FRONT & BACK SLEEVE)  */
/* -------------------------------------------------------------------------- */
function buildBeverageCan(params: BuildTemplateParams): BuiltTemplate {
  const { w: diam, h } = normDims(params.dimensions, { widthMm: 66, heightMm: 115, depthMm: 66 }, 2.3);
  const r = Math.min(0.95, Math.max(0.42, diam * 0.5));
  const sleeveH = h * 0.72;

  const group = new THREE.Group();
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(r * 0.74, 0.0),
    new THREE.Vector2(r * 0.9, h * 0.05),
    new THREE.Vector2(r, h * 0.12),
    new THREE.Vector2(r, h * 0.86),
    new THREE.Vector2(r * 0.84, h * 0.98),
    new THREE.Vector2(r * 0.84, h),
    new THREE.Vector2(r * 0.75, h * 0.985),
    new THREE.Vector2(0.0, h * 0.985),
  ];
  const bodyMat = makeBodyMat(params.accentHex, params.finishId ?? "foil");
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 56), bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const alumMat = new THREE.MeshStandardMaterial(STEEL_MAT_PROPS);
  const topChime = new THREE.Mesh(new THREE.TorusGeometry(r * 0.82, 0.028, 16, 56), alumMat);
  topChime.rotation.x = Math.PI / 2;
  topChime.position.y = h;
  group.add(topChime);

  const botChime = new THREE.Mesh(new THREE.TorusGeometry(r * 0.78, 0.025, 16, 56), alumMat);
  botChime.rotation.x = Math.PI / 2;
  botChime.position.y = 0.025;
  group.add(botChime);

  const tab = new THREE.Mesh(new THREE.BoxGeometry(r * 0.28, 0.022, r * 0.52), alumMat);
  tab.position.set(0, h, r * 0.08);
  group.add(tab);

  const { frontMat, backMat } = addCylWrapLabels(
    group,
    r,
    r,
    sleeveH,
    h * 0.49,
    params.labelTexture,
    params.backLabelTexture ?? params.labelTexture,
    0.92
  );

  return {
    group,
    tintableMaterials: [bodyMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(1.8, r * 3.0),
    bounds: { width: r * 2, height: h + 0.03, depth: r * 2 },
  };
}

/* -------------------------------------------------------------------------- */
/* 9. TELESCOPING GIFT BOX (PARAMETRIC W × H × D mm + FRONT/TOP/BACK PRINT)   */
/* -------------------------------------------------------------------------- */
function buildGiftBox(params: BuildTemplateParams): BuiltTemplate {
  const { w, h, d } = normDims(params.dimensions, { widthMm: 190, heightMm: 155, depthMm: 135 }, 2.15);
  const group = new THREE.Group();
  const boxMat = makeBodyMat(params.accentHex, params.finishId);
  const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat);
  baseMesh.position.y = h / 2;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.98, 0.07, d * 0.98),
    new THREE.MeshStandardMaterial(DARK_MAT_PROPS)
  );
  plinth.position.y = 0.035;
  group.add(plinth);

  const lidH = Math.max(0.26, h * 0.27);
  const lidMat = makeBodyMat(params.accentHex, params.finishId);
  lidMat.color.copy(new THREE.Color(params.accentHex)).multiplyScalar(0.88);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, lidH, d + 0.1), lidMat);
  lid.position.y = h + lidH * 0.14;
  lid.castShadow = true;
  lid.receiveShadow = true;
  lid.userData.animPart = "lid";
  group.add(lid);

  const brassMat = new THREE.MeshStandardMaterial(BRASS_MAT_PROPS);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, 0.04, d + 0.03), brassMat);
  trim.position.y = h - lidH * 0.36;
  trim.userData.animPart = "lid";
  group.add(trim);

  const ribbonX = w * 0.3;
  const ribbonV = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(0.12, w * 0.09), h + lidH * 0.65, d + 0.13),
    new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.36, metalness: 0.15 })
  );
  ribbonV.position.set(ribbonX, (h + lidH * 0.65) / 2, 0);
  ribbonV.castShadow = true;
  group.add(ribbonV);

  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.055, 32), brassMat);
  seal.position.set(ribbonX, h + lidH * 0.66, 0);
  group.add(seal);

  const frontMat = makeLabelMat(params.labelTexture);
  const frontW = w * 0.56;
  const frontH = Math.min(h * 0.44, frontW * 0.52);
  const frontLabel = new THREE.Mesh(new THREE.PlaneGeometry(frontW, frontH), frontMat);
  frontLabel.position.set(-w * 0.12, h * 0.46, d / 2 + 0.005);
  group.add(frontLabel);

  const topLabel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.5, d * 0.38), frontMat);
  topLabel.rotation.x = -Math.PI / 2;
  topLabel.position.set(-w * 0.14, h + lidH * 0.65 + 0.004, 0);
  group.add(topLabel);

  const backMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  const backLabel = new THREE.Mesh(new THREE.PlaneGeometry(frontW, frontH), backMat);
  backLabel.rotation.y = Math.PI;
  backLabel.position.set(w * 0.12, h * 0.46, -d / 2 - 0.005);
  group.add(backLabel);

  return {
    group,
    tintableMaterials: [boxMat, lidMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(2.6, Math.max(w, d) * 1.55),
    bounds: { width: w + 0.1, height: h + lidH * 0.7, depth: d + 0.1 },
  };
}

/* -------------------------------------------------------------------------- */
/* 10. TUCK-END RETAIL CARTON (TOOTHPASTE / PHARMA / MASALA)                  */
/* -------------------------------------------------------------------------- */
function buildRetailCarton(params: BuildTemplateParams): BuiltTemplate {
  const { w, h, d } = normDims(params.dimensions, { widthMm: 85, heightMm: 145, depthMm: 45 }, 2.35);
  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId);
  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  box.position.y = h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  group.add(box);

  const seamMat = new THREE.MeshStandardMaterial(BRASS_MAT_PROPS);
  const topSeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, 0.016, d + 0.012), seamMat);
  topSeam.position.y = h - 0.06;
  group.add(topSeam);

  const botSeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.012, 0.016, d + 0.012), seamMat);
  botSeam.position.y = 0.06;
  group.add(botSeam);

  const frontMat = makeLabelMat(params.labelTexture);
  const frontLabel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.88), frontMat);
  frontLabel.position.set(0, h / 2, d / 2 + 0.004);
  group.add(frontLabel);

  const backMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  const backLabel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.92, h * 0.88), backMat);
  backLabel.rotation.y = Math.PI;
  backLabel.position.set(0, h / 2, -d / 2 - 0.004);
  group.add(backLabel);

  return {
    group,
    tintableMaterials: [bodyMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(1.8, Math.max(w, d) * 1.65),
    bounds: { width: w, height: h, depth: d },
  };
}

/* -------------------------------------------------------------------------- */
/* 11. HEXAGONAL AGARBATTI / INCENSE BOX (FRONT + BACK PANELS)                */
/* -------------------------------------------------------------------------- */
function buildHexBox(params: BuildTemplateParams): BuiltTemplate {
  const { w: diam, h } = normDims(params.dimensions, { widthMm: 42, heightMm: 235, depthMm: 42 }, 2.55);
  const r = Math.min(0.85, Math.max(0.32, diam * 0.56));
  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), bodyMat);
  body.position.y = h / 2;
  body.rotation.y = Math.PI / 6;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const brassMat = new THREE.MeshStandardMaterial(BRASS_MAT_PROPS);
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.015, r + 0.015, 0.14, 6), brassMat);
  topCap.position.y = h - 0.05;
  topCap.rotation.y = Math.PI / 6;
  group.add(topCap);

  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.015, r + 0.015, 0.12, 6), brassMat);
  botCap.position.y = 0.06;
  botCap.rotation.y = Math.PI / 6;
  group.add(botCap);

  const faceDist = r * Math.cos(Math.PI / 6) + 0.005;
  const faceW = r * 0.92;
  const faceH = h * 0.72;

  const frontMat = makeLabelMat(params.labelTexture);
  const frontLabel = new THREE.Mesh(new THREE.PlaneGeometry(faceW, faceH), frontMat);
  frontLabel.position.set(0, h / 2, faceDist);
  group.add(frontLabel);

  const backMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  const backLabel = new THREE.Mesh(new THREE.PlaneGeometry(faceW, faceH), backMat);
  backLabel.rotation.y = Math.PI;
  backLabel.position.set(0, h / 2, -faceDist);
  group.add(backLabel);

  return {
    group,
    tintableMaterials: [bodyMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(1.5, r * 3.1),
    bounds: { width: r * 2, height: h, depth: r * 2 },
  };
}

/* -------------------------------------------------------------------------- */
/* 12. PROTEIN / SUPPLEMENT TUB (PARAMETRIC Ø × H mm + FRONT & BACK WRAP)     */
/* -------------------------------------------------------------------------- */
function buildProteinTub(params: BuildTemplateParams): BuiltTemplate {
  const { w: diam, h } = normDims(params.dimensions, { widthMm: 120, heightMm: 185, depthMm: 120 }, 2.38);
  const r = Math.min(1.05, Math.max(0.55, diam * 0.54));
  const bodyH = h * 0.74;

  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.94, bodyH, 56), bodyMat);
  body.position.y = bodyH / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const shoulder = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.84, r, h * 0.11, 56),
    bodyMat
  );
  shoulder.position.y = bodyH + h * 0.055;
  group.add(shoulder);

  const lidH = h * 0.16;
  const lidMat = new THREE.MeshStandardMaterial(DARK_MAT_PROPS);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.91, r * 0.91, lidH, 40), lidMat);
  lid.position.y = bodyH + h * 0.11 + lidH / 2;
  lid.castShadow = true;
  group.add(lid);

  const tamperBand = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 0.92, r * 0.92, 0.07, 48),
    new THREE.MeshStandardMaterial(BRASS_MAT_PROPS)
  );
  tamperBand.position.y = bodyH + h * 0.11;
  group.add(tamperBand);

  // Tapered front & back wrap label matching exact cone slope!
  const yCenter = bodyH * 0.52;
  const labelH = bodyH * 0.72;
  const rAtBottom = r * (0.94 + 0.06 * ((yCenter - labelH / 2) / bodyH));
  const rAtTop = r * (0.94 + 0.06 * ((yCenter + labelH / 2) / bodyH));

  const { frontMat, backMat } = addCylWrapLabels(
    group,
    rAtTop,
    rAtBottom,
    labelH,
    yCenter,
    params.labelTexture,
    params.backLabelTexture ?? params.labelTexture,
    0.9
  );

  return {
    group,
    tintableMaterials: [bodyMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(2.3, r * 2.9),
    bounds: { width: r * 2, height: bodyH + h * 0.11 + lidH, depth: r * 2 },
  };
}

/* -------------------------------------------------------------------------- */
/* 13. SQUEEZE COSMETIC / TOOTHPASTE TUBE (ZERO FLOATING — FLUSH CURVED SKIN!)*/
/* -------------------------------------------------------------------------- */
function evalTubeRadii(
  t: number,
  capR: number,
  topHalfW: number
): { rx: number; rz: number } {
  const ct = Math.max(0, Math.min(1, t));
  // Smooth S-curve transition from round neck (capR) to flat wide crimped tail (topHalfW × 0.026)
  const ease = ct * ct * (3 - 2 * ct);
  const rx = THREE.MathUtils.lerp(capR, topHalfW, ease);
  const rz = THREE.MathUtils.lerp(capR, 0.028, Math.pow(ct, 0.85));
  return { rx, rz };
}

function buildTubeLoftGeometry(
  bodyH: number,
  yBottom: number,
  capR: number,
  topHalfW: number,
  angleStart: number,
  angleEnd: number,
  tStart: number,
  tEnd: number,
  normalOffset: number,
  segU = 36,
  segV = 28
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1, 1, segU, segV);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i); // 0 -> 1 left to right
    const v = uv.getY(i); // 0 -> 1 bottom to top
    const angle = angleStart + u * (angleEnd - angleStart);
    const t = tStart + v * (tEnd - tStart);
    const { rx, rz } = evalTubeRadii(t, capR, topHalfW);

    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    // Exact outward radial offset proportional to ellipse normal
    const nx = sinA / Math.max(0.01, rx);
    const nz = cosA / Math.max(0.01, rz);
    const nLen = Math.hypot(nx, nz) || 1;

    const px = rx * sinA + (nx / nLen) * normalOffset;
    const pz = rz * cosA + (nz / nLen) * normalOffset;
    const py = yBottom + t * bodyH;
    pos.setXYZ(i, px, py, pz);
  }

  geo.computeVertexNormals();
  return geo;
}

function buildCosmeticTube(params: BuildTemplateParams): BuiltTemplate {
  const { w, h, d } = normDims(params.dimensions, { widthMm: 50, heightMm: 160, depthMm: 34 }, 2.55);
  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId, true);

  const capH = Math.max(0.28, h * 0.16);
  const crimpH = Math.max(0.11, h * 0.06);
  const bodyH = h - capH - crimpH;
  const capR = Math.max(0.22, Math.min(d * 0.56, w * 0.36));
  const topHalfW = Math.max(capR * 1.18, w * 0.56);

  // Flip-top cap sitting flat at y = 0
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(capR, capR * 1.04, capH, 40),
    new THREE.MeshStandardMaterial(DARK_MAT_PROPS)
  );
  cap.position.y = capH / 2;
  cap.castShadow = true;
  group.add(cap);

  // Subtle brass shoulder collar ring
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(capR * 1.01, 0.016, 12, 40),
    new THREE.MeshStandardMaterial(BRASS_MAT_PROPS)
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = capH;
  group.add(collar);

  // Full 360° parametric squeeze-tube body
  const bodyGeo = buildTubeLoftGeometry(
    bodyH,
    capH,
    capR,
    topHalfW,
    -Math.PI,
    Math.PI,
    0,
    1,
    0,
    48,
    30
  );
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Crimped heat-seal tail at exact top width
  const crimpTex = createCrimpTexture(params.maxAnisotropy);
  const crimpMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(params.accentHex).multiplyScalar(0.88),
    bumpMap: crimpTex,
    bumpScale: 0.022,
    roughness: 0.35,
    metalness: 0.3,
  });
  crimpMat.userData.ownsMap = true;
  const crimp = new THREE.Mesh(new THREE.BoxGeometry(topHalfW * 2.02, crimpH, 0.058), crimpMat);
  crimp.position.y = capH + bodyH + crimpH / 2 - 0.005;
  crimp.castShadow = true;
  group.add(crimp);

  // EXACT FLUSH CURVED FRONT & BACK PRINT SKINS (0.004mm along exact ellipse normal — ZERO floating!)
  const halfArc = Math.PI * 0.44;
  const frontMat = makeLabelMat(params.labelTexture);
  const frontSkin = new THREE.Mesh(
    buildTubeLoftGeometry(
      bodyH,
      capH,
      capR,
      topHalfW,
      -halfArc,
      halfArc,
      0.06,
      0.94,
      0.005,
      34,
      26
    ),
    frontMat
  );
  frontSkin.renderOrder = 3;
  group.add(frontSkin);

  const backMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  const backSkin = new THREE.Mesh(
    buildTubeLoftGeometry(
      bodyH,
      capH,
      capR,
      topHalfW,
      Math.PI - halfArc,
      Math.PI + halfArc,
      0.06,
      0.94,
      0.005,
      34,
      26
    ),
    backMat
  );
  backSkin.renderOrder = 3;
  group.add(backSkin);

  return {
    group,
    tintableMaterials: [bodyMat, crimpMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(1.6, topHalfW * 2.6),
    bounds: { width: topHalfW * 2, height: h, depth: capR * 2 },
  };
}

/* -------------------------------------------------------------------------- */
/* 14. E-COMMERCE CORRUGATED MAILER BOX (PARAMETRIC W × H × D + BACK PRINT)   */
/* -------------------------------------------------------------------------- */
function buildMailerBox(params: BuildTemplateParams): BuiltTemplate {
  const { w, h, d } = normDims(params.dimensions, { widthMm: 260, heightMm: 90, depthMm: 180 }, 2.45);
  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId ?? "kraft");

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  base.position.y = h / 2;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, h, -d / 2);
  lidGroup.rotation.x = -0.34;

  const lidT = 0.065;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, lidT, d + 0.04), bodyMat);
  lid.position.set(0, lidT / 2, d / 2);
  lid.castShadow = true;
  lidGroup.add(lid);

  const flap = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, Math.max(0.24, h * 0.4), 0.05), bodyMat);
  flap.position.set(0, -Math.max(0.11, h * 0.18), d + 0.02);
  lidGroup.add(flap);

  const frontMat = makeLabelMat(params.labelTexture);
  const innerPrint = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, d * 0.52), frontMat);
  innerPrint.rotation.x = Math.PI / 2;
  innerPrint.position.set(0, -0.004, d / 2);
  lidGroup.add(innerPrint);

  const outerPrint = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.74, d * 0.54), frontMat);
  outerPrint.rotation.x = -Math.PI / 2;
  outerPrint.position.set(0, lidT + 0.004, d / 2);
  lidGroup.add(outerPrint);

  group.add(lidGroup);

  const frontSeal = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.42, h * 0.55), frontMat);
  frontSeal.position.set(0, h / 2, d / 2 + 0.005);
  group.add(frontSeal);

  const backMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  const backLabel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.62, h * 0.62), backMat);
  backLabel.rotation.y = Math.PI;
  backLabel.position.set(0, h / 2, -d / 2 - 0.005);
  group.add(backLabel);

  return {
    group,
    tintableMaterials: [bodyMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(2.6, Math.max(w, d) * 1.45),
    bounds: { width: w + 0.04, height: h + 0.55, depth: d + 0.04 },
  };
}

/* -------------------------------------------------------------------------- */
/* 15. RETAIL BOUTIQUE CARRY BAG (PARAMETRIC W × H × D + BACK PRINT)          */
/* -------------------------------------------------------------------------- */
function buildCarryBag(params: BuildTemplateParams): BuiltTemplate {
  const { w, h, d } = normDims(params.dimensions, { widthMm: 220, heightMm: 280, depthMm: 100 }, 2.25);
  const group = new THREE.Group();
  const bodyMat = makeBodyMat(params.accentHex, params.finishId);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bodyMat);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  const cuffH = Math.max(0.18, h * 0.11);
  const cuffMat = makeBodyMat(params.accentHex, params.finishId);
  cuffMat.color.copy(new THREE.Color(params.accentHex)).multiplyScalar(0.84);
  const cuff = new THREE.Mesh(new THREE.BoxGeometry(w + 0.03, cuffH, d + 0.03), cuffMat);
  cuff.position.y = h - cuffH * 0.45;
  group.add(cuff);

  const brassMat = new THREE.MeshStandardMaterial(BRASS_MAT_PROPS);
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.85, metalness: 0.0 });
  const handleR = Math.min(0.38, w * 0.22);
  [-d / 2 - 0.004, d / 2 + 0.004].forEach((z) => {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(handleR, 0.032, 12, 32, Math.PI), ropeMat);
    handle.position.set(0, h - 0.04, z);
    handle.castShadow = true;
    group.add(handle);

    [-handleR, handleR].forEach((x) => {
      const eyelet = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 10, 24), brassMat);
      eyelet.position.set(x, h - cuffH * 0.5, z + (z > 0 ? 0.016 : -0.016));
      group.add(eyelet);
    });
  });

  const frontMat = makeLabelMat(params.labelTexture);
  const frontLabel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, h * 0.48), frontMat);
  frontLabel.position.set(0, h * 0.46, d / 2 + 0.005);
  group.add(frontLabel);

  const backMat = makeLabelMat(params.backLabelTexture ?? params.labelTexture);
  const backLabel = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, h * 0.48), backMat);
  backLabel.rotation.y = Math.PI;
  backLabel.position.set(0, h * 0.46, -d / 2 - 0.005);
  group.add(backLabel);

  return {
    group,
    tintableMaterials: [bodyMat, cuffMat],
    labelMaterials: [frontMat],
    backLabelMaterials: [backMat],
    shadowScale: Math.max(2.2, w * 1.5),
    bounds: { width: w + 0.03, height: h + handleR, depth: d + 0.03 },
  };
}

export function buildTemplate(
  id: TemplateId,
  params: BuildTemplateParams
): BuiltTemplate {
  switch (id) {
    case "pouch":
      return buildStandUpPouch(params);
    case "bar":
      return buildChocolateBar(params);
    case "sachet":
      return buildSachet(params);
    case "bottle":
      return buildSerumBottle(params);
    case "pump":
      return buildPumpBottle(params);
    case "jar":
      return buildCoffeeJar(params);
    case "tin":
      return buildTeaTin(params);
    case "can":
      return buildBeverageCan(params);
    case "box":
      return buildGiftBox(params);
    case "carton":
      return buildRetailCarton(params);
    case "hexbox":
      return buildHexBox(params);
    case "tub":
      return buildProteinTub(params);
    case "tube":
      return buildCosmeticTube(params);
    case "mailer":
      return buildMailerBox(params);
    case "bag":
      return buildCarryBag(params);
    default:
      return buildStandUpPouch(params);
  }
}

/**
 * Adds crisp physical millimeter dimension caliper lines around the active 3D object
 * when the user toggles Guides ON.
 */
export function buildDimensionCaliper(bounds: {
  width: number;
  height: number;
  depth: number;
}): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.85 });
  const pad = 0.22;
  const hw = bounds.width / 2;
  const hd = bounds.depth / 2;

  const addSeg = (p1: [number, number, number], p2: [number, number, number]) => {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...p1),
      new THREE.Vector3(...p2),
    ]);
    g.add(new THREE.Line(geo, mat));
  };

  // Width bracket on front floor
  const wz = hd + pad;
  addSeg([-hw, 0.02, wz], [hw, 0.02, wz]);
  addSeg([-hw, 0.02, wz - 0.08], [-hw, 0.02, wz + 0.08]);
  addSeg([hw, 0.02, wz - 0.08], [hw, 0.02, wz + 0.08]);

  // Height bracket on right side
  const hx = hw + pad;
  addSeg([hx, 0.02, 0], [hx, bounds.height, 0]);
  addSeg([hx - 0.08, 0.02, 0], [hx + 0.08, 0.02, 0]);
  addSeg([hx - 0.08, bounds.height, 0], [hx + 0.08, bounds.height, 0]);

  return g;
}
