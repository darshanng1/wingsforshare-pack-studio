"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { OBJExporter } from "three/addons/exporters/OBJExporter.js";
import {
  buildTemplate,
  disposeGroupResources,
  type BuiltTemplate,
} from "./templates";
import {
  createBackPanelTexture,
  createContactShadowTexture,
  createLabelTexture,
  createPaperMicroBumpTexture,
  createPouchFrontTexture,
  type ArtworkFitMode,
  type BackPrintMode,
  type LogoPlateMode,
  type LogoPosition,
  type LabelOptions,
} from "./textures";
import {
  createCommercialStudioEnv,
  createFloorFadeAlphaTexture,
  createStudioBackdropTexture,
} from "./studioEnv";
import { getTemplateMeta, MATERIAL_FINISHES } from "./industryCatalog";
import type { MaterialFinishId, TemplateId } from "./industryCatalog";
import type { LabelDesignStyle } from "./designThemes";
import type { LabelLang } from "./languages";
import { composeLayeredCanvas, type LayeredDesignDoc } from "./designLayers";
import {
  getPhotoArtAsset,
  loadPhotoArtImage,
  type PhotoArtAsset,
  type PhotoArtId,
} from "./photoArtAssets";

export type StageId = "daylight" | "warm" | "podium" | "dark";
export type CameraPresetId = "hero" | "front" | "back" | "top";

export interface PackConfig {
  templateId: TemplateId;
  brandName: string;
  subtitle: string;
  weightText: string;
  finishId: MaterialFinishId;
  designStyle: LabelDesignStyle;
  accentHex: string;
  secondaryHex: string;
  photoId: PhotoArtId | null;
  stage: StageId;
  logoDataUrl: string | null;
  logoPosition?: LogoPosition;
  logoPlate?: LogoPlateMode;
  logoScale?: number;
  logoOffsetY?: number;
  /** Full label artwork uploaded by the client (replaces the generated label). */
  artworkDataUrl?: string | null;
  /** Optional custom back panel artwork uploaded by the client. */
  backArtworkDataUrl?: string | null;
  /** Back panel rendering mode. */
  backMode?: BackPrintMode;
  /** How uploaded front/back artwork fits the label surface. */
  fitMode?: ArtworkFitMode;
  /** Scale multiplier for uploaded artwork (0.5 – 1.6). */
  artScale?: number;
  /** Toggle live bleed & safe-zone print guides on the 3D label. */
  showSafeZones?: boolean;
  /** Render the 3D stage with a transparent background (for cutout previews/PNGs). */
  transparentBg?: boolean;
  /** Optional custom pack size in mm; falls back to template defaults. */
  dimensions?: { widthMm: number; heightMm: number; depthMm: number } | null;
  /** Label typography language (supports English, Kannada, Hindi, Tamil, Telugu). */
  labelLang?: LabelLang;
  /** User-added custom text rows rendered on the label front. */
  extraRows?: string[];
  /** Editable drag-and-drop layered canvas doc (Front + Back). */
  layeredDoc?: LayeredDesignDoc | null;
}

export interface ExportPngOptions {
  width?: number;
  height?: number;
  transparent?: boolean;
  watermark?: boolean;
  filenameSuffix?: string;
}

export type VideoStyleId = "turntable" | "orbit" | "showcase" | "zoom" | "lid-open";

export interface ExportVideoOptions {
  width?: number;
  height?: number;
  durationMs?: number;
  fps?: number;
  style?: VideoStyleId;
  watermark?: boolean;
}

export interface PackStudioHandle {
  exportPng: (options?: ExportPngOptions) => void;
  exportProofSheet: (watermark?: boolean) => void;
  exportGlb: () => Promise<void>;
  exportObj: () => void;
  exportVideo: (options?: ExportVideoOptions) => Promise<{ ext: "mp4" | "webm"; resTag: string }>;
  exportFlatArtwork: (side: "front" | "back", watermark?: boolean) => void;
  captureThumbnail: () => string | null;
  goToPreset: (preset: CameraPresetId) => void;
  zoomBy: (factor: number) => void;
  resetView: () => void;
}

interface PackStudioProps {
  config: PackConfig;
  preset: CameraPresetId;
  spin: boolean;
  onSpinStop?: () => void;
  /** Enable mouse-wheel / pinch zoom (recommended on full-screen /studio view). */
  enableZoom?: boolean;
  /** Optional drag-and-drop image handler directly on the 3D viewport. */
  onArtworkDrop?: (file: File) => void;
}

const PORTRAIT_TEMPLATES = new Set<TemplateId>([
  "pouch",
  "sachet",
  "carton",
  "hexbox",
  "tube",
]);

const STAGES: Record<
  StageId,
  {
    bg: number;
    bgEdge: number;
    css: string;
    floor: number;
    key: number;
    keyIntensity: number;
    fillIntensity: number;
    rimIntensity: number;
    hemi: number;
    exposure: number;
    shadowOpacity: number;
    darkLabel: boolean;
  }
> = {
  daylight: {
    bg: 0xffffff,
    bgEdge: 0xeceae5,
    css: "#f6f5f2",
    floor: 0xf6f5f2,
    key: 0xfffaf2,
    keyIntensity: 1.55,
    fillIntensity: 0.95,
    rimIntensity: 0.85,
    hemi: 1.15,
    exposure: 1.02,
    shadowOpacity: 0.62,
    darkLabel: false,
  },
  warm: {
    bg: 0xfaf1e5,
    bgEdge: 0xe2d1ba,
    css: "#f3e8d8",
    floor: 0xf1e5d4,
    key: 0xffe9cc,
    keyIntensity: 1.6,
    fillIntensity: 0.88,
    rimIntensity: 0.9,
    hemi: 1.05,
    exposure: 1.02,
    shadowOpacity: 0.68,
    darkLabel: false,
  },
  podium: {
    bg: 0xf5f2ec,
    bgEdge: 0xddd7cc,
    css: "#ece8e0",
    floor: 0xeae5dc,
    key: 0xfff8ee,
    keyIntensity: 1.62,
    fillIntensity: 0.9,
    rimIntensity: 0.92,
    hemi: 1.08,
    exposure: 1.02,
    shadowOpacity: 0.72,
    darkLabel: false,
  },
  dark: {
    bg: 0x352f2a,
    bgEdge: 0x161311,
    css: "#211d1a",
    floor: 0x26211d,
    key: 0xffeedb,
    keyIntensity: 1.9,
    fillIntensity: 0.72,
    rimIntensity: 1.45,
    hemi: 0.78,
    exposure: 1.06,
    shadowOpacity: 0.85,
    darkLabel: true,
  },
};

/**
 * Generates paired roughnessMap + metalnessMap from a label canvas so gold/foil
 * borders and accents catch bright softbox highlights like real foil stamping
 * while paper stock stays velvety matte.
 */
function createLabelFoilMaps(
  labelTexture: THREE.CanvasTexture,
  finishId: string,
  designStyle: string | undefined,
  secondaryHex: string | undefined
): { roughnessMap: THREE.CanvasTexture; metalnessMap: THREE.CanvasTexture } | null {
  const enableFoil = finishId === "foil" || designStyle === "luxe";
  const srcCanvas = labelTexture.image as HTMLCanvasElement | undefined;
  if (!enableFoil || !srcCanvas || !srcCanvas.width || !srcCanvas.height) return null;

  const target = new THREE.Color(secondaryHex || "#cbb07a");
  const tr = target.r * 255;
  const tg = target.g * 255;
  const tb = target.b * 255;

  const w = Math.max(128, Math.round(srcCanvas.width / 4));
  const h = Math.max(128, Math.round(srcCanvas.height / 4));

  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = w;
  sampleCanvas.height = h;
  const sCtx = sampleCanvas.getContext("2d");
  if (!sCtx) return null;
  sCtx.drawImage(srcCanvas, 0, 0, w, h);
  const srcData = sCtx.getImageData(0, 0, w, h).data;

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext("2d");

  const metalCanvas = document.createElement("canvas");
  metalCanvas.width = w;
  metalCanvas.height = h;
  const mCtx = metalCanvas.getContext("2d");
  if (!rCtx || !mCtx) return null;

  const rImg = rCtx.createImageData(w, h);
  const mImg = mCtx.createImageData(w, h);

  const baseRough = finishId === "foil" ? 115 : 214; // 0.45 satin vs 0.84 matte paper
  const baseMetal = finishId === "foil" ? 56 : 0;

  for (let i = 0; i < srcData.length; i += 4) {
    const r = srcData[i];
    const g = srcData[i + 1];
    const b = srcData[i + 2];
    const dist = Math.hypot(r - tr, g - tg, b - tb);
    const isGoldish = r > 150 && g > 115 && b < g * 0.92 && r > b + 28;
    const isFoilPixel = dist < 68 || (finishId === "foil" && isGoldish);

    const rv = isFoilPixel ? 54 : baseRough; // ~0.21 mirror-satin foil vs matte paper
    const mv = isFoilPixel ? 228 : baseMetal; // ~0.89 metallic glint

    rImg.data[i] = rv;
    rImg.data[i + 1] = rv;
    rImg.data[i + 2] = rv;
    rImg.data[i + 3] = 255;

    mImg.data[i] = mv;
    mImg.data[i + 1] = mv;
    mImg.data[i + 2] = mv;
    mImg.data[i + 3] = 255;
  }

  rCtx.putImageData(rImg, 0, 0);
  mCtx.putImageData(mImg, 0, 0);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.needsUpdate = true;
  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.needsUpdate = true;
  return { roughnessMap, metalnessMap };
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [1.5, 1.85, 5.9], target: [0, 1.18, 0] },
  front: { pos: [0, 1.24, 6.1], target: [0, 1.18, 0] },
  back: { pos: [0, 1.24, -6.1], target: [0, 1.18, 0] },
  top: { pos: [0.3, 6.8, 2.5], target: [0, 1.12, 0] },
};

export const PackStudio = forwardRef<PackStudioHandle, PackStudioProps>(
  function PackStudio(
    { config, preset, spin, onSpinStop, enableZoom = false, onArtworkDrop },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [ready, setReady] = useState(false);
    const [dragOver, setDragOver] = useState(false);

    const configRef = useRef(config);
    configRef.current = config;
    const presetRef = useRef(preset);
    const spinRef = useRef(spin);
    spinRef.current = spin;
    const onSpinStopRef = useRef(onSpinStop);
    onSpinStopRef.current = onSpinStop;
    const enableZoomRef = useRef(enableZoom);
    enableZoomRef.current = enableZoom;

    const apiRef = useRef<{
      apply: () => void;
      goToPreset: (preset: CameraPresetId) => void;
      zoomBy: (factor: number) => void;
      resetView: () => void;
      exportPng: (options?: ExportPngOptions) => void;
      exportProofSheet: (watermark?: boolean) => void;
      exportGlb: () => Promise<void>;
      exportObj: () => void;
      exportVideo: (options?: ExportVideoOptions) => Promise<{ ext: "mp4" | "webm"; resTag: string }>;
      exportFlatArtwork: (side: "front" | "back", watermark?: boolean) => void;
      captureThumbnail: () => string | null;
    } | null>(null);

    const photoRef = useRef<HTMLImageElement | null>(null);
    const photoMetaRef = useRef<PhotoArtAsset | null>(null);
    const loadedPhotoIdRef = useRef<PhotoArtId | null | undefined>(undefined);
    const logoRef = useRef<HTMLImageElement | null>(null);
    const artworkRef = useRef<HTMLImageElement | null>(null);
    const backArtworkRef = useRef<HTMLImageElement | null>(null);
    const layerBgRef = useRef<HTMLImageElement | null>(null);

    useEffect(() => {
      let cancelled = false;
      const bgUrl = config.layeredDoc?.bgImageUrl;
      if (!bgUrl) {
        layerBgRef.current = null;
        apiRef.current?.apply();
        return;
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (cancelled) return;
        layerBgRef.current = img;
        apiRef.current?.apply();
      };
      img.src = bgUrl;
      return () => {
        cancelled = true;
      };
    }, [config.layeredDoc?.bgImageUrl]);

    useEffect(() => {
      let cancelled = false;
      if (!config.backArtworkDataUrl) {
        backArtworkRef.current = null;
        apiRef.current?.apply();
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        backArtworkRef.current = img;
        apiRef.current?.apply();
      };
      img.src = config.backArtworkDataUrl;
      return () => {
        cancelled = true;
      };
    }, [config.backArtworkDataUrl]);

    useEffect(() => {
      let cancelled = false;
      if (!config.artworkDataUrl) {
        artworkRef.current = null;
        apiRef.current?.apply();
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        artworkRef.current = img;
        apiRef.current?.apply();
      };
      img.src = config.artworkDataUrl;
      return () => {
        cancelled = true;
      };
    }, [config.artworkDataUrl]);

    useEffect(() => {
      let cancelled = false;
      if (!config.logoDataUrl) {
        logoRef.current = null;
        apiRef.current?.apply();
        return;
      }
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        logoRef.current = img;
        apiRef.current?.apply();
      };
      img.src = config.logoDataUrl;
      return () => {
        cancelled = true;
      };
    }, [config.logoDataUrl]);

    useEffect(() => {
      let cancelled = false;
      const requested = config.photoId;
      if (!requested) {
        photoRef.current = null;
        photoMetaRef.current = null;
        loadedPhotoIdRef.current = null;
        apiRef.current?.apply();
        return;
      }
      loadPhotoArtImage(requested).then((img) => {
        if (cancelled) return;
        photoRef.current = img;
        photoMetaRef.current = getPhotoArtAsset(requested);
        loadedPhotoIdRef.current = requested;
        apiRef.current?.apply();
      });
      return () => {
        cancelled = true;
      };
    }, [config.photoId]);

    useEffect(() => {
      if (loadedPhotoIdRef.current === config.photoId) {
        apiRef.current?.apply();
      }
    }, [config]);

    useEffect(() => {
      apiRef.current?.goToPreset(preset);
    }, [preset]);

    useImperativeHandle(ref, () => ({
      exportPng: (opts?: ExportPngOptions) => apiRef.current?.exportPng(opts),
      exportProofSheet: (wm?: boolean) => apiRef.current?.exportProofSheet(wm),
      exportGlb: async () => {
        await apiRef.current?.exportGlb();
      },
      exportObj: () => apiRef.current?.exportObj(),
      exportVideo: async (opts?: ExportVideoOptions) => {
        if (!apiRef.current) throw new Error("3D Studio is not ready yet.");
        return apiRef.current.exportVideo(opts);
      },
      exportFlatArtwork: (side: "front" | "back", wm?: boolean) =>
        apiRef.current?.exportFlatArtwork(side, wm),
      captureThumbnail: () => apiRef.current?.captureThumbnail() ?? null,
      goToPreset: (p: CameraPresetId) => apiRef.current?.goToPreset(p),
      zoomBy: (factor: number) => apiRef.current?.zoomBy(factor),
      resetView: () => apiRef.current?.resetView(),
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
          preserveDrawingBuffer: false,
        });
      } catch {
        setError(
          "This browser could not start the 3D preview. Enable hardware acceleration or open the site in a newer browser.",
        );
        return;
      }

      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.domElement.style.display = "block";
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.setAttribute("role", "img");
      renderer.domElement.setAttribute(
        "aria-label",
        "Interactive 3D preview of your packaging. Drag to rotate the pack.",
      );
      container.appendChild(renderer.domElement);

      const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const scene = new THREE.Scene();
      const initialStage = STAGES[configRef.current.stage];
      const toCssHex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;
      const backdropTextures = Object.fromEntries(
        (Object.keys(STAGES) as StageId[]).map((id) => [
          id,
          createStudioBackdropTexture(toCssHex(STAGES[id].bg), toCssHex(STAGES[id].bgEdge)),
        ]),
      ) as Record<StageId, THREE.CanvasTexture>;
      scene.background = configRef.current.transparentBg
        ? null
        : backdropTextures[configRef.current.stage];
      scene.environment = createCommercialStudioEnv(renderer);

      const camera = new THREE.PerspectiveCamera(width / height >= 1.05 ? 32 : 40, width / height, 0.1, 60);
      camera.position.set(...CAMERA_PRESETS[presetRef.current].pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...CAMERA_PRESETS[presetRef.current].target);
      controls.enableZoom = enableZoomRef.current;
      controls.minDistance = 2.0;
      controls.maxDistance = 12;
      controls.enablePan = false;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minPolarAngle = 0.12;
      controls.maxPolarAngle = Math.PI / 2 - 0.02;
      controls.rotateSpeed = 0.85;
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: enableZoomRef.current ? THREE.TOUCH.DOLLY_ROTATE : THREE.TOUCH.ROTATE,
      };
      controls.update();

      const hemi = new THREE.HemisphereLight(0xffffff, 0xcbc3b8, initialStage.hemi);
      scene.add(hemi);
      const keyLight = new THREE.DirectionalLight(initialStage.key, initialStage.keyIntensity);
      keyLight.position.set(3.2, 10.2, 5.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      keyLight.shadow.camera.left = -8;
      keyLight.shadow.camera.right = 8;
      keyLight.shadow.camera.top = 8;
      keyLight.shadow.camera.bottom = -6;
      keyLight.shadow.bias = -0.00025;
      keyLight.shadow.normalBias = 0.025;
      keyLight.shadow.radius = 5;
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xf3f7ff, initialStage.fillIntensity);
      fillLight.position.set(-5.8, 3.6, 5.2);
      scene.add(fillLight);
      const rimLight = new THREE.DirectionalLight(0xfff1df, initialStage.rimIntensity);
      rimLight.position.set(-4.2, 3.8, -5.0);
      scene.add(rimLight);
      // Dedicated rear studio fill so the BACK panel is just as bright, crisp & legible as the front!
      const backFillLight = new THREE.DirectionalLight(0xffffff, 1.15);
      backFillLight.position.set(2.4, 3.6, -6.8);
      scene.add(backFillLight);

      const floorFadeTex = createFloorFadeAlphaTexture();
      const floorMat = new THREE.MeshStandardMaterial({
        color: initialStage.floor,
        roughness: 0.95,
        metalness: 0,
        alphaMap: floorFadeTex,
        transparent: true,
        depthWrite: false,
      });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 64), floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      floor.renderOrder = -2;
      scene.add(floor);

      const contactTexture = createContactShadowTexture();
      const contactMat = new THREE.MeshBasicMaterial({
        map: contactTexture,
        transparent: true,
        depthWrite: false,
        opacity: 0.9,
      });
      const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), contactMat);
      contactShadow.rotation.x = -Math.PI / 2;
      contactShadow.position.y = 0.006;
      contactShadow.renderOrder = -1;
      scene.add(contactShadow);

      const paperBump = createPaperMicroBumpTexture(maxAnisotropy);

      let built: BuiltTemplate | null = null;
      let labelTexture: THREE.CanvasTexture | null = null;
      let backTexture: THREE.CanvasTexture | null = null;
      let foilMaps: { roughnessMap: THREE.CanvasTexture; metalnessMap: THREE.CanvasTexture } | null = null;

      let dirty = true;
      let builtOnce = false;
      let visible = true;
      let disposed = false;
      let transitionActive = false;
      const targetPos = new THREE.Vector3();
      const targetLook = new THREE.Vector3();

      const apply = () => {
        if (disposed) return;
        const cfg = configRef.current;
        if (loadedPhotoIdRef.current !== cfg.photoId) return;

        const photoImg = cfg.photoId ? photoRef.current : null;
        const photoMeta = cfg.photoId ? photoMetaRef.current : null;
        const logoImg = cfg.logoDataUrl ? logoRef.current : null;
        const artworkImg = cfg.artworkDataUrl ? artworkRef.current : null;
        const backArtworkImg = cfg.backArtworkDataUrl ? backArtworkRef.current : null;

        if (built) {
          scene.remove(built.group);
          disposeGroupResources(built.group);
          built = null;
        }

        const stage = STAGES[cfg.stage];
        const useTransparent = Boolean(cfg.transparentBg);
        scene.background = useTransparent ? null : backdropTextures[cfg.stage];
        floor.visible = !useTransparent;
        contactMat.opacity = useTransparent ? 0.42 : stage.shadowOpacity;
        floorMat.color.setHex(stage.floor);
        renderer.toneMappingExposure = stage.exposure;
        hemi.intensity = stage.hemi;
        keyLight.color.setHex(stage.key);
        keyLight.intensity = stage.keyIntensity;
        fillLight.intensity = stage.fillIntensity;
        rimLight.intensity = stage.rimIntensity;
        container.dataset.stage = cfg.stage;

        const meta = getTemplateMeta(cfg.templateId);
        const fitMode = cfg.fitMode ?? "cover";
        const artScale = cfg.artScale ?? 1;
        const showSafeZones = Boolean(cfg.showSafeZones);
        const opts: LabelOptions = {
          brandName: cfg.brandName.trim() || meta.defaultBrand,
          subtitle: cfg.subtitle.trim() || meta.defaultSubtitle,
          weightText: cfg.weightText.trim() || meta.defaultWeight,
          accentHex: cfg.accentHex,
          secondaryHex: cfg.secondaryHex,
          designStyle: cfg.designStyle,
          darkTheme: stage.darkLabel,
          uploadedImage: logoImg,
          logoPosition: cfg.logoPosition ?? "top",
          logoPlate: cfg.logoPlate ?? "white",
          logoScale: cfg.logoScale ?? 1,
          logoOffsetY: cfg.logoOffsetY ?? 0,
          artworkImage: artworkImg,
          photoImage: photoImg,
          photoMeta: photoMeta,
          fitMode,
          artScale,
          showSafeZones,
          labelLang: cfg.labelLang ?? "en",
          extraRows: cfg.extraRows ?? [],
          maxAnisotropy,
        };

        const isPortrait = PORTRAIT_TEMPLATES.has(cfg.templateId);
        let newLabel: THREE.CanvasTexture;
        let newBack: THREE.CanvasTexture;

        if (cfg.layeredDoc?.enabled) {
          const fw = isPortrait ? 1536 : 1600;
          const fh = isPortrait ? 1920 : 1200;
          const frontCanvas = document.createElement("canvas");
          frontCanvas.width = fw;
          frontCanvas.height = fh;
          const fctx = frontCanvas.getContext("2d");
          if (fctx) {
            composeLayeredCanvas(fctx, {
              doc: cfg.layeredDoc,
              side: "front",
              width: fw,
              height: fh,
              bgImage: layerBgRef.current,
              logoImage: logoImg,
              selectedId: null,
              showSafeZones,
            });
          }
          newLabel = new THREE.CanvasTexture(frontCanvas);
          newLabel.colorSpace = THREE.SRGBColorSpace;
          newLabel.anisotropy = maxAnisotropy;

          const backCanvas = document.createElement("canvas");
          backCanvas.width = fw;
          backCanvas.height = fh;
          const bctx = backCanvas.getContext("2d");
          if (bctx) {
            composeLayeredCanvas(bctx, {
              doc: cfg.layeredDoc,
              side: "back",
              width: fw,
              height: fh,
              bgImage: layerBgRef.current,
              logoImage: logoImg,
              selectedId: null,
              showSafeZones,
            });
          }
          newBack = new THREE.CanvasTexture(backCanvas);
          newBack.colorSpace = THREE.SRGBColorSpace;
          newBack.anisotropy = maxAnisotropy;
        } else {
          newLabel = isPortrait
            ? createPouchFrontTexture(opts)
            : createLabelTexture(opts);
          const resolvedBackMode =
            cfg.backMode ?? (backArtworkImg ? "custom" : "auto");
          newBack = createBackPanelTexture({
            accentHex: cfg.accentHex,
            secondaryHex: cfg.secondaryHex,
            designStyle: cfg.designStyle,
            brandName: opts.brandName,
            subtitle: opts.subtitle,
            weightText: opts.weightText,
            industryLabel: meta.industryLabel,
            backMode: resolvedBackMode,
            uploadedBackImage: backArtworkImg,
            uploadedFrontImage: artworkImg ?? photoImg,
            fitMode,
            artScale,
            showSafeZones,
            isLandscape: !isPortrait,
            maxAnisotropy,
          });
        }

        const finishSpec =
          MATERIAL_FINISHES.find((f) => f.id === cfg.finishId) || MATERIAL_FINISHES[0];
        const nextBuilt = buildTemplate(cfg.templateId, {
          accentHex: cfg.accentHex,
          finishId: cfg.finishId,
          dimensions: cfg.dimensions ?? {
            widthMm: meta.widthMm,
            heightMm: meta.heightMm,
            depthMm: meta.depthMm,
          },
          labelTexture: newLabel,
          backLabelTexture: newBack,
          isSoftwareGl: false,
          maxAnisotropy,
        });

        if (foilMaps) {
          foilMaps.roughnessMap.dispose();
          foilMaps.metalnessMap.dispose();
          foilMaps = null;
        }
        const nextFoilMaps = createLabelFoilMaps(
          newLabel,
          cfg.finishId,
          cfg.designStyle,
          cfg.secondaryHex
        );
        foilMaps = nextFoilMaps;

        const isMattePaper = cfg.finishId === "matte" || cfg.finishId === "kraft";
        nextBuilt.labelMaterials.forEach((m) => {
          m.bumpMap = isMattePaper ? paperBump : null;
          m.bumpScale = cfg.finishId === "kraft" ? 0.011 : isMattePaper ? 0.004 : 0;
          if (nextFoilMaps) {
            m.roughnessMap = nextFoilMaps.roughnessMap;
            m.metalnessMap = nextFoilMaps.metalnessMap;
            m.roughness = 1;
            m.metalness = 1;
            m.envMapIntensity = cfg.finishId === "foil" ? 1.05 : 0.92;
          } else {
            m.roughnessMap = null;
            m.metalnessMap = null;
            m.roughness = cfg.finishId === "gloss" ? 0.24 : 0.82;
            m.metalness = 0.02;
            m.envMapIntensity =
              cfg.finishId === "gloss" ? 0.78 : cfg.finishId === "kraft" ? 0.32 : 0.42;
          }
          m.needsUpdate = true;
        });
        nextBuilt.backLabelMaterials.forEach((m) => {
          m.roughness =
            cfg.finishId === "gloss" ? 0.28 : cfg.finishId === "foil" ? 0.3 : 0.78;
          m.envMapIntensity = cfg.finishId === "gloss" ? 0.72 : cfg.finishId === "foil" ? 0.85 : 0.55;
          m.needsUpdate = true;
        });

        const colorObj = new THREE.Color(cfg.accentHex);
        nextBuilt.tintableMaterials.forEach((m, idx) => {
          const isGlass =
            m instanceof THREE.MeshPhysicalMaterial && m.transparent;
          if (idx === 0) {
            m.color.copy(colorObj);
            if (
              "attenuationColor" in m &&
              m.attenuationColor instanceof THREE.Color
            ) {
              m.attenuationColor.copy(colorObj);
            }
            if (!isGlass) {
              m.roughness = finishSpec.roughness;
              m.metalness = finishSpec.metalness;
              m.envMapIntensity = finishSpec.envMapIntensity;
            }
          } else {
            m.color.copy(colorObj).multiplyScalar(idx === 1 ? 0.84 : 0.92);
            if (!isGlass) {
              m.roughness = Math.min(0.95, finishSpec.roughness + 0.06);
              m.metalness = Math.max(0, finishSpec.metalness * 0.85);
            }
          }
          m.needsUpdate = true;
        });

        nextBuilt.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
          }
        });
        contactShadow.scale.set(nextBuilt.shadowScale, nextBuilt.shadowScale, 1);

        built = nextBuilt;
        scene.add(built.group);

        if (!builtOnce) {
          builtOnce = true;
          setReady(true);
        }

        if (labelTexture) labelTexture.dispose();
        if (backTexture) backTexture.dispose();
        labelTexture = newLabel;
        backTexture = newBack;

        dirty = true;
      };

      const goToPreset = (p: CameraPresetId) => {
        const cfg = CAMERA_PRESETS[p];
        targetPos.set(...cfg.pos);
        targetLook.set(...cfg.target);
        transitionActive = true;
        dirty = true;
      };

      const makeSlug = () =>
        (configRef.current.brandName || getTemplateMeta(configRef.current.templateId).defaultBrand || "pack")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 28) || "pack";

      const triggerDownload = (href: string, filename: string) => {
        const link = document.createElement("a");
        link.download = filename;
        link.href = href;
        document.body.appendChild(link);
        link.click();
        link.remove();
      };

      const zoomBy = (factor: number) => {
        const offset = camera.position.clone().sub(controls.target);
        const dist = offset.length();
        const nextDist = Math.max(controls.minDistance, Math.min(controls.maxDistance, dist * factor));
        offset.setLength(nextDist);
        targetPos.copy(controls.target).add(offset);
        targetLook.copy(controls.target);
        transitionActive = true;
        dirty = true;
      };

      const resetView = () => {
        if (built) built.group.rotation.y = 0;
        goToPreset("hero");
      };

      const drawPreviewWatermark = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(-0.42);
        const fontSize = Math.max(22, Math.round(Math.min(w, h) * 0.055));
        ctx.font = `700 ${fontSize}px Helvetica, Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const stepX = fontSize * 12;
        const stepY = fontSize * 4.2;
        for (let y = -h; y <= h; y += stepY) {
          for (let x = -w; x <= w; x += stepX) {
            ctx.fillStyle = "rgba(255,255,255,0.28)";
            ctx.fillText("WINGSFORSHARE · PREVIEW", x, y);
            ctx.fillStyle = "rgba(20,18,16,0.18)";
            ctx.fillText("WINGSFORSHARE · PREVIEW", x + 2, y + 2);
          }
        }
        ctx.restore();
      };

      const exportPng = (options?: ExportPngOptions) => {
        if (!built) return;
        const outW = options?.width ?? 1800;
        const outH = options?.height ?? 1350;
        const forceTransparent = options?.transparent ?? Boolean(configRef.current.transparentBg);
        const prevW = container.clientWidth || width;
        const prevH = container.clientHeight || height;
        const prevAspect = camera.aspect;
        const prevRatio = renderer.getPixelRatio();
        const prevBg = scene.background;
        const prevFloorVisible = floor.visible;
        const prevShadowOpacity = contactMat.opacity;

        if (forceTransparent) {
          scene.background = null;
          floor.visible = false;
          contactMat.opacity = 0.45;
          renderer.setClearColor(0x000000, 0);
        }

        renderer.setPixelRatio(1);
        renderer.setSize(outW, outH, false);
        camera.aspect = outW / outH;
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);

        const copy = document.createElement("canvas");
        copy.width = outW;
        copy.height = outH;
        const ctx = copy.getContext("2d");
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = "high";
          ctx.drawImage(renderer.domElement, 0, 0, outW, outH);
          if (options?.watermark) drawPreviewWatermark(ctx, outW, outH);
          const suffix =
            options?.filenameSuffix ||
            (options?.watermark ? "preview-watermarked" : forceTransparent ? "cutout" : "render");
          triggerDownload(copy.toDataURL("image/png"), `${makeSlug()}-${suffix}.png`);
        }

        scene.background = prevBg;
        floor.visible = prevFloorVisible;
        contactMat.opacity = prevShadowOpacity;
        renderer.setPixelRatio(prevRatio);
        renderer.setSize(prevW, prevH, false);
        camera.aspect = prevAspect;
        camera.updateProjectionMatrix();
        dirty = true;
      };

      const exportProofSheet = (watermark = false) => {
        if (!built) return;
        const cfg = configRef.current;
        const meta = getTemplateMeta(cfg.templateId);
        const dims = cfg.dimensions ?? {
          widthMm: meta.widthMm,
          heightMm: meta.heightMm,
          depthMm: meta.depthMm,
        };
        const finishSpec =
          MATERIAL_FINISHES.find((f) => f.id === cfg.finishId) || MATERIAL_FINISHES[0];

        const sheetW = 2400;
        const sheetH = 1800;
        const headerH = 156;
        const footerH = 72;
        const pad = 42;
        const gap = 28;
        const cellW = Math.floor((sheetW - pad * 2 - gap) / 2);
        const cellH = Math.floor((sheetH - headerH - footerH - gap) / 2);

        const sheet = document.createElement("canvas");
        sheet.width = sheetW;
        sheet.height = sheetH;
        const ctx = sheet.getContext("2d");
        if (!ctx) return;

        ctx.fillStyle = "#f5f1e9";
        ctx.fillRect(0, 0, sheetW, sheetH);

        // Header strip
        ctx.fillStyle = "#191410";
        ctx.font = "700 44px Helvetica, Arial, sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        const brand = (cfg.brandName.trim() || meta.defaultBrand).toUpperCase();
        ctx.fillText(brand, pad, 62);

        ctx.font = "500 22px Helvetica, Arial, sans-serif";
        ctx.fillStyle = "#5c534a";
        ctx.fillText(
          `${meta.name} · ${Math.round(dims.widthMm)} × ${Math.round(dims.heightMm)} × ${Math.round(dims.depthMm)} mm · ${finishSpec.label} finish`,
          pad,
          110,
        );

        // Color swatches on right
        ctx.fillStyle = cfg.accentHex;
        ctx.beginPath();
        ctx.arc(sheetW - pad - 60, 82, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cfg.secondaryHex;
        ctx.beginPath();
        ctx.arc(sheetW - pad - 18, 82, 20, 0, Math.PI * 2);
        ctx.fill();

        // Save camera state
        const prevW = container.clientWidth || width;
        const prevH = container.clientHeight || height;
        const prevAspect = camera.aspect;
        const prevRatio = renderer.getPixelRatio();
        const prevPos = camera.position.clone();
        const prevTarget = controls.target.clone();
        const prevRotY = built.group.rotation.y;

        built.group.rotation.y = 0;
        renderer.setPixelRatio(1);
        renderer.setSize(cellW, cellH, false);
        camera.aspect = cellW / cellH;
        camera.updateProjectionMatrix();

        const angles: { id: CameraPresetId; label: string; col: number; row: number }[] = [
          { id: "hero", label: "3/4 HERO VIEW", col: 0, row: 0 },
          { id: "front", label: "FRONT ELEVATION", col: 1, row: 0 },
          { id: "back", label: "BACK ELEVATION", col: 0, row: 1 },
          { id: "top", label: "TOP VIEW", col: 1, row: 1 },
        ];

        for (const a of angles) {
          const p = CAMERA_PRESETS[a.id];
          camera.position.set(...p.pos);
          controls.target.set(...p.target);
          camera.lookAt(controls.target);
          renderer.render(scene, camera);

          const x = pad + a.col * (cellW + gap);
          const y = headerH + a.row * (cellH + gap);
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(x, y, cellW, cellH, 18);
          ctx.clip();
          ctx.drawImage(renderer.domElement, x, y, cellW, cellH);
          ctx.restore();

          // Label pill
          ctx.fillStyle = "rgba(25,20,16,0.72)";
          ctx.beginPath();
          ctx.roundRect(x + 20, y + 20, 210, 38, 19);
          ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.font = "600 16px Helvetica, Arial, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(a.label, x + 125, y + 40);
        }

        // Footer
        ctx.fillStyle = "#6c6257";
        ctx.font = "500 18px Helvetica, Arial, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(
          `Generated by WingsForShare 3D Packaging Studio · ${new Date().toLocaleDateString("en-IN")}`,
          pad,
          sheetH - 34,
        );

        // Restore camera state
        built.group.rotation.y = prevRotY;
        camera.position.copy(prevPos);
        controls.target.copy(prevTarget);
        renderer.setPixelRatio(prevRatio);
        renderer.setSize(prevW, prevH, false);
        camera.aspect = prevAspect;
        camera.updateProjectionMatrix();
        controls.update();
        dirty = true;

        if (watermark) drawPreviewWatermark(ctx, sheetW, sheetH);
        triggerDownload(sheet.toDataURL("image/png"), `${makeSlug()}-4-angle-proof.png`);
      };

      const exportGlb = async () => {
        if (!built) return;
        const exporter = new GLTFExporter();
        const groupToExport = built.group.clone(true);
        groupToExport.rotation.set(0, 0, 0);
        return new Promise<void>((resolve, reject) => {
          exporter.parse(
            groupToExport,
            (result) => {
              try {
                if (result instanceof ArrayBuffer) {
                  const blob = new Blob([result], { type: "model/gltf-binary" });
                  const url = URL.createObjectURL(blob);
                  triggerDownload(url, `${makeSlug()}-3d-pack.glb`);
                  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
                } else {
                  const json = JSON.stringify(result);
                  const blob = new Blob([json], { type: "model/gltf+json" });
                  const url = URL.createObjectURL(blob);
                  triggerDownload(url, `${makeSlug()}-3d-pack.gltf`);
                  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
                }
                resolve();
              } catch (err) {
                reject(err);
              }
            },
            (err) => reject(err),
            { binary: true },
          );
        });
      };

      const exportObj = () => {
        if (!built) return;
        const exporter = new OBJExporter();
        const clone = built.group.clone(true);
        clone.rotation.set(0, 0, 0);
        const objText = exporter.parse(clone);
        const blob = new Blob([objText], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        triggerDownload(url, `${makeSlug()}-3d-pack.obj`);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      };

      const exportVideo = async (options?: ExportVideoOptions): Promise<{ ext: "mp4" | "webm"; resTag: string }> => {
        if (!built) throw new Error("3D pack is not ready yet.");
        if (typeof MediaRecorder === "undefined") {
          throw new Error("Video export is not supported in this browser. Try Chrome, Edge, or Safari.");
        }
        const width = options?.width ?? 1280;
        const height = options?.height ?? 720;
        const durationMs = options?.durationMs ?? 5000;
        const fps = options?.fps ?? 30;
        const style: VideoStyleId = options?.style ?? "turntable";
        const watermark = options?.watermark ?? false;

        const outCanvas = document.createElement("canvas");
        outCanvas.width = width;
        outCanvas.height = height;
        const ctx = outCanvas.getContext("2d");
        if (!ctx) throw new Error("Could not initialize recording canvas.");

        const candidates: Array<{ mime: string; ext: "mp4" | "webm" }> = [
          { mime: "video/mp4;codecs=avc1.42E01E", ext: "mp4" },
          { mime: "video/mp4", ext: "mp4" },
          { mime: "video/webm;codecs=vp9", ext: "webm" },
          { mime: "video/webm;codecs=vp8", ext: "webm" },
          { mime: "video/webm", ext: "webm" },
        ];
        const chosen =
          candidates.find((c) => MediaRecorder.isTypeSupported(c.mime)) ??
          { mime: "video/webm", ext: "webm" as const };

        const stream = outCanvas.captureStream(fps);
        const bitrate = width >= 2560 ? 10_000_000 : width >= 1920 ? 6_500_000 : 3_800_000;
        const recorder = new MediaRecorder(stream, {
          mimeType: chosen.mime,
          videoBitsPerSecond: bitrate,
        });
        const chunks: Blob[] = [];
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };

        const targetGroup = built.group;
        const packHeight = built.bounds.height;
        const savedRotY = targetGroup.rotation.y;
        const savedRotX = targetGroup.rotation.x;
        const savedPosY = targetGroup.position.y;
        const savedCamPos = camera.position.clone();
        const savedTarget = controls.target.clone();
        const baseOffset = savedCamPos.clone().sub(savedTarget);
        const baseDist = baseOffset.length();

        // Collect physical lids/caps tagged with userData.animPart === "lid" for real Open & Reveal
        const lidParts: Array<{ obj: THREE.Object3D; baseY: number }> = [];
        targetGroup.traverse((child) => {
          if (child.userData?.animPart === "lid") {
            lidParts.push({ obj: child, baseY: child.position.y });
          }
        });

        const srcW = renderer.domElement.width || width;
        const srcH = renderer.domElement.height || height;
        const srcAspect = srcW / srcH;
        const dstAspect = width / height;

        const restoreScene = () => {
          targetGroup.rotation.y = savedRotY;
          targetGroup.rotation.x = savedRotX;
          targetGroup.position.y = savedPosY;
          for (const lp of lidParts) lp.obj.position.y = lp.baseY;
          camera.position.copy(savedCamPos);
          controls.target.copy(savedTarget);
          camera.lookAt(savedTarget);
          renderer.render(scene, camera);
        };

        const drawFrame = () => {
          renderer.render(scene, camera);
          ctx.fillStyle = "#f4f1ec";
          ctx.fillRect(0, 0, width, height);
          let dw = width;
          let dh = height;
          let dx = 0;
          let dy = 0;
          if (srcAspect > dstAspect) {
            dh = width / srcAspect;
            dy = (height - dh) / 2;
          } else {
            dw = height * srcAspect;
            dx = (width - dw) / 2;
          }
          ctx.drawImage(renderer.domElement, dx, dy, dw, dh);
          if (watermark) drawPreviewWatermark(ctx, width, height);
        };

        const resTag = width >= 2560 ? "2k" : width >= 1920 ? "1080p" : "720p";

        await new Promise<void>((resolve, reject) => {
          recorder.onerror = () => {
            restoreScene();
            reject(new Error("Video recording failed."));
          };
          recorder.onstop = () => {
            restoreScene();
            const blob = new Blob(chunks, { type: chosen.mime });
            const url = URL.createObjectURL(blob);
            triggerDownload(url, `${makeSlug()}-${style}-${resTag}.${chosen.ext}`);
            window.setTimeout(() => URL.revokeObjectURL(url), 5000);
            resolve();
          };

          const startTime = performance.now();
          drawFrame();
          recorder.start(100);

          const tick = (now: number) => {
            const elapsed = now - startTime;
            const t = Math.min(1, elapsed / durationMs);
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

            if (style === "turntable") {
              targetGroup.rotation.y = savedRotY + t * Math.PI * 2;
            } else if (style === "orbit") {
              const yaw = (ease - 0.5) * Math.PI * 1.15;
              const elev = Math.sin(t * Math.PI) * baseDist * 0.22;
              const dist = baseDist * (1.12 - Math.sin(t * Math.PI) * 0.16);
              const rotated = new THREE.Vector3(baseOffset.x, baseOffset.y + elev, baseOffset.z)
                .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
                .setLength(dist);
              camera.position.copy(savedTarget).add(rotated);
              camera.lookAt(savedTarget);
            } else if (style === "showcase") {
              targetGroup.rotation.y = savedRotY + Math.sin(t * Math.PI * 2) * 0.52;
              targetGroup.rotation.x = savedRotX + Math.sin(t * Math.PI * 2) * 0.08;
              targetGroup.position.y = savedPosY + Math.sin(t * Math.PI * 2) * 0.1;
            } else if (style === "lid-open") {
              // Real physical lid/cap lift (open -> hold -> close) on jars, tins, gift boxes & bottles;
              // smooth reveal tilt for pouches/cartons without detached lids.
              const openCurve = Math.sin(t * Math.PI);
              if (lidParts.length > 0) {
                const lift = openCurve * Math.max(0.75, packHeight * 0.28);
                for (const lp of lidParts) lp.obj.position.y = lp.baseY + lift;
                targetGroup.rotation.y = savedRotY + Math.sin(t * Math.PI * 2) * 0.45;
              } else {
                targetGroup.position.y = savedPosY + openCurve * 0.22;
                targetGroup.rotation.y = savedRotY + (ease - 0.5) * Math.PI * 0.85;
                targetGroup.rotation.x = savedRotX - openCurve * 0.14;
              }
            } else {
              // zoom push-in showcase
              const scale = 1.15 - Math.sin(t * Math.PI) * 0.34;
              const dir = baseOffset.clone().normalize();
              camera.position.copy(savedTarget).add(dir.multiplyScalar(baseDist * scale));
              targetGroup.rotation.y = savedRotY + Math.sin(t * Math.PI * 2) * 0.18;
              camera.lookAt(savedTarget);
            }

            drawFrame();
            if (t < 1) {
              requestAnimationFrame(tick);
            } else {
              window.setTimeout(() => {
                if (recorder.state !== "inactive") recorder.stop();
              }, 80);
            }
          };
          requestAnimationFrame(tick);
        });

        return { ext: chosen.ext, resTag };
      };

      const exportFlatArtwork = (side: "front" | "back", watermark = false) => {
        const tex = side === "front" ? labelTexture : backTexture;
        const canvas = tex?.image as HTMLCanvasElement | undefined;
        if (!canvas || typeof canvas.toDataURL !== "function") return;
        if (!watermark) {
          triggerDownload(canvas.toDataURL("image/png"), `${makeSlug()}-${side}-label.png`);
          return;
        }
        const copy = document.createElement("canvas");
        copy.width = canvas.width;
        copy.height = canvas.height;
        const ctx = copy.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(canvas, 0, 0);
        drawPreviewWatermark(ctx, copy.width, copy.height);
        triggerDownload(copy.toDataURL("image/png"), `${makeSlug()}-${side}-label-preview.png`);
      };

      const captureThumbnail = (): string | null => {
        if (!built) return null;
        try {
          renderer.render(scene, camera);
          const thumb = document.createElement("canvas");
          thumb.width = 240;
          thumb.height = 180;
          const ctx = thumb.getContext("2d");
          if (!ctx) return null;
          ctx.drawImage(renderer.domElement, 0, 0, thumb.width, thumb.height);
          return thumb.toDataURL("image/jpeg", 0.72);
        } catch {
          return null;
        }
      };

      apiRef.current = {
        apply,
        goToPreset,
        zoomBy,
        resetView,
        exportPng,
        exportProofSheet,
        exportGlb,
        exportObj,
        exportVideo,
        exportFlatArtwork,
        captureThumbnail,
      };
      apply();

      if (typeof document !== "undefined" && document.fonts?.ready) {
        document.fonts.ready.then(() => {
          if (!disposed) apply();
        });
      }

      const onControlChange = () => {
        dirty = true;
      };
      const onControlStart = () => {
        transitionActive = false;
        onSpinStopRef.current?.();
      };
      controls.addEventListener("change", onControlChange);
      controls.addEventListener("start", onControlStart);

      const onLost = (e: Event) => {
        e.preventDefault();
        setError("The 3D preview paused because the graphics context was lost. Reload to restart it.");
      };
      renderer.domElement.addEventListener("webglcontextlost", onLost);

      const resizeObserver = new ResizeObserver(() => {
        if (disposed) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.fov = w / h >= 1.05 ? 32 : 40;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        dirty = true;
      });
      resizeObserver.observe(container);

      const intersectionObserver = new IntersectionObserver(
        (entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible) dirty = true;
        },
        { rootMargin: "120px" },
      );
      intersectionObserver.observe(container);

      let raf = 0;
      let last = performance.now();
      const tick = (now: number) => {
        if (disposed) return;
        raf = requestAnimationFrame(tick);
        const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
        last = now;
        if (!visible) return;

        if (spinRef.current && built) {
          built.group.rotation.y += dt * 0.45;
          dirty = true;
        }

        if (transitionActive) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, 6, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, 6, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, 6, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLook.x, 6, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLook.y, 6, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLook.z, 6, dt);
          dirty = true;
          const remaining =
            camera.position.distanceTo(targetPos) +
            controls.target.distanceTo(targetLook);
          if (remaining < 0.015) {
            camera.position.copy(targetPos);
            controls.target.copy(targetLook);
            transitionActive = false;
          }
        }

        if (!dirty) return;
        controls.update();
        renderer.render(scene, camera);
        dirty = false;
      };
      raf = requestAnimationFrame(tick);

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        resizeObserver.disconnect();
        intersectionObserver.disconnect();
        controls.removeEventListener("change", onControlChange);
        controls.removeEventListener("start", onControlStart);
        renderer.domElement.removeEventListener("webglcontextlost", onLost);
        controls.dispose();
        if (built) {
          scene.remove(built.group);
          disposeGroupResources(built.group);
        }
        labelTexture?.dispose();
        backTexture?.dispose();
        if (foilMaps) {
          foilMaps.roughnessMap.dispose();
          foilMaps.metalnessMap.dispose();
          foilMaps = null;
        }
        paperBump.dispose();
        contactTexture.dispose();
        contactMat.dispose();
        floorMat.dispose();
        floorFadeTex.dispose();
        Object.values(backdropTextures).forEach((t) => t.dispose());
        floor.geometry.dispose();
        contactShadow.geometry.dispose();
        scene.environment?.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
        apiRef.current = null;
      };
      // The scene is created once; config, preset and spin changes are applied by the effects above.
    }, []);

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
      if (!onArtworkDrop) return;
      e.preventDefault();
      if (!dragOver) setDragOver(true);
    };
    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
      if (!onArtworkDrop) return;
      if (e.currentTarget.contains(e.relatedTarget as Node)) return;
      setDragOver(false);
    };
    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      if (!onArtworkDrop) return;
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file && file.type.startsWith("image/")) {
        onArtworkDrop(file);
      }
    };

    const bgStyle: React.CSSProperties = config.transparentBg
      ? {
          backgroundImage:
            "linear-gradient(45deg, #2b2723 25%, transparent 25%), linear-gradient(-45deg, #2b2723 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #2b2723 75%), linear-gradient(-45deg, transparent 75%, #2b2723 75%)",
          backgroundSize: "24px 24px",
          backgroundPosition: "0 0, 0 12px, 12px -12px, -12px 0px",
          backgroundColor: "#1f1c19",
        }
      : { background: STAGES[config.stage].css };

    return (
      <div
        className="relative h-full w-full overflow-hidden"
        style={bgStyle}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        {dragOver && (
          <div className="pointer-events-none absolute inset-3 z-20 flex items-center justify-center rounded-2xl border-2 border-dashed border-accent bg-black/55 backdrop-blur-sm">
            <div className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-[#141210] shadow-lg">
              Drop artwork image to wrap on front label
            </div>
          </div>
        )}
        {!ready && !error && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-medium text-ink/70 shadow-sm backdrop-blur">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-ink/20 border-t-accent" />
              Preparing your pack…
            </div>
          </div>
        )}
        {error && (
          <div
            role="alert"
            className="absolute inset-0 flex items-center justify-center p-6 text-center"
          >
            <div className="max-w-sm rounded-3xl bg-white/90 p-6 text-sm leading-relaxed text-ink shadow-xl">
              <p className="mb-3 font-semibold">3D preview unavailable</p>
              <p className="text-ink/70">{error}</p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
