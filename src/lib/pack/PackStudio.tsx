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
  /** Full label artwork uploaded by the client (replaces the generated label). */
  artworkDataUrl?: string | null;
  /** Optional custom pack size in mm; falls back to template defaults. */
  dimensions?: { widthMm: number; heightMm: number; depthMm: number } | null;
}

export interface PackStudioHandle {
  exportPng: () => void;
  goToPreset: (preset: CameraPresetId) => void;
}

interface PackStudioProps {
  config: PackConfig;
  preset: CameraPresetId;
  spin: boolean;
  onSpinStop?: () => void;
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
    hemi: number;
    exposure: number;
    darkLabel: boolean;
  }
> = {
  daylight: {
    bg: 0xf2ece2,
    bgEdge: 0xd5ccbe,
    css: "#ede7dc",
    floor: 0xe4ddd0,
    key: 0xfff6e8,
    keyIntensity: 2.25,
    hemi: 0.5,
    exposure: 1,
    darkLabel: false,
  },
  warm: {
    bg: 0xf5e6d0,
    bgEdge: 0xd6bd9c,
    css: "#f1e4d2",
    floor: 0xe6d7c2,
    key: 0xffe3c0,
    keyIntensity: 2.15,
    hemi: 0.46,
    exposure: 1,
    darkLabel: false,
  },
  podium: {
    bg: 0xeee9e0,
    bgEdge: 0xcbc2b3,
    css: "#e8e3da",
    floor: 0xdfd8cc,
    key: 0xfff8ee,
    keyIntensity: 2.3,
    hemi: 0.5,
    exposure: 1,
    darkLabel: false,
  },
  dark: {
    bg: 0x2a211b,
    bgEdge: 0x080605,
    css: "#17120f",
    floor: 0x1e1713,
    key: 0xffe8cf,
    keyIntensity: 2.5,
    hemi: 0.42,
    exposure: 1.05,
    darkLabel: true,
  },
};

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  hero: { pos: [1.55, 2.05, 6.4], target: [0, 1.12, 0] },
  front: { pos: [0, 1.3, 6.55], target: [0, 1.12, 0] },
  back: { pos: [0, 1.3, -6.55], target: [0, 1.12, 0] },
  top: { pos: [0.4, 5.7, 3.55], target: [0, 1, 0] },
};

export const PackStudio = forwardRef<PackStudioHandle, PackStudioProps>(
  function PackStudio({ config, preset, spin, onSpinStop }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [ready, setReady] = useState(false);

    const configRef = useRef(config);
    configRef.current = config;
    const presetRef = useRef(preset);
    const spinRef = useRef(spin);
    spinRef.current = spin;
    const onSpinStopRef = useRef(onSpinStop);
    onSpinStopRef.current = onSpinStop;

    const apiRef = useRef<{
      apply: () => void;
      goToPreset: (preset: CameraPresetId) => void;
      exportPng: () => void;
    } | null>(null);

    const photoRef = useRef<HTMLImageElement | null>(null);
    const photoMetaRef = useRef<PhotoArtAsset | null>(null);
    const loadedPhotoIdRef = useRef<PhotoArtId | null | undefined>(undefined);
    const logoRef = useRef<HTMLImageElement | null>(null);
    const artworkRef = useRef<HTMLImageElement | null>(null);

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
      exportPng: () => apiRef.current?.exportPng(),
      goToPreset: (p: CameraPresetId) => apiRef.current?.goToPreset(p),
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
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
      renderer.shadowMap.type = THREE.VSMShadowMap;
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
      scene.background = backdropTextures[configRef.current.stage];
      scene.environment = createCommercialStudioEnv(renderer);

      const camera = new THREE.PerspectiveCamera(width / height >= 1.05 ? 32 : 40, width / height, 0.1, 60);
      camera.position.set(...CAMERA_PRESETS[presetRef.current].pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.set(...CAMERA_PRESETS[presetRef.current].target);
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.minPolarAngle = 0.2;
      controls.maxPolarAngle = Math.PI / 2 - 0.02;
      controls.rotateSpeed = 0.85;
      controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
      controls.update();

      const hemi = new THREE.HemisphereLight(0xfff7ec, 0x776a5d, 0.5);
      scene.add(hemi);
      const keyLight = new THREE.DirectionalLight(0xfff8ee, 2.3);
      keyLight.position.set(3.4, 7.6, 6.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 5;
      keyLight.shadow.camera.bottom = -3;
      keyLight.shadow.bias = -0.00025;
      keyLight.shadow.normalBias = 0.025;
      keyLight.shadow.radius = 6;
      keyLight.shadow.blurSamples = 16;
      scene.add(keyLight);
      const rimLight = new THREE.DirectionalLight(0xffe6cf, 0.9);
      rimLight.position.set(-4, 3.5, -4.5);
      scene.add(rimLight);

      const floorFadeTex = createFloorFadeAlphaTexture();
      const floorMat = new THREE.MeshStandardMaterial({
        color: initialStage.floor,
        roughness: 0.95,
        metalness: 0,
        alphaMap: floorFadeTex,
        transparent: true,
        depthWrite: false,
      });
      const floor = new THREE.Mesh(new THREE.CircleGeometry(12, 64), floorMat);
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

        if (built) {
          scene.remove(built.group);
          disposeGroupResources(built.group);
          built = null;
        }

        const stage = STAGES[cfg.stage];
        scene.background = backdropTextures[cfg.stage];
        floorMat.color.setHex(stage.floor);
        renderer.toneMappingExposure = stage.exposure;
        hemi.intensity = stage.hemi;
        keyLight.color.setHex(stage.key);
        keyLight.intensity = stage.keyIntensity;
        container.dataset.stage = cfg.stage;

        const meta = getTemplateMeta(cfg.templateId);
        const opts: LabelOptions = {
          brandName: cfg.brandName.trim() || meta.defaultBrand,
          subtitle: cfg.subtitle.trim() || meta.defaultSubtitle,
          weightText: cfg.weightText.trim() || meta.defaultWeight,
          accentHex: cfg.accentHex,
          secondaryHex: cfg.secondaryHex,
          designStyle: cfg.designStyle,
          darkTheme: stage.darkLabel,
          uploadedImage: logoImg,
          artworkImage: artworkImg,
          photoImage: photoImg,
          photoMeta: photoMeta,
          fitMode: "cover",
          artScale: 1,
          showSafeZones: false,
          maxAnisotropy,
        };

        const isPortrait = PORTRAIT_TEMPLATES.has(cfg.templateId);
        const newLabel = isPortrait
          ? createPouchFrontTexture(opts)
          : createLabelTexture(opts);
        const newBack = createBackPanelTexture({
          accentHex: cfg.accentHex,
          secondaryHex: cfg.secondaryHex,
          designStyle: cfg.designStyle,
          brandName: opts.brandName,
          weightText: opts.weightText,
          industryLabel: meta.industryLabel,
          backMode: "auto",
          uploadedBackImage: logoImg,
          uploadedFrontImage: photoImg,
          fitMode: "cover",
          artScale: 1,
          showSafeZones: false,
          isLandscape: !isPortrait,
          maxAnisotropy,
        });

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

        const isMattePaper = cfg.finishId === "matte" || cfg.finishId === "kraft";
        nextBuilt.labelMaterials.forEach((m) => {
          m.bumpMap = isMattePaper ? paperBump : null;
          m.bumpScale = cfg.finishId === "kraft" ? 0.012 : isMattePaper ? 0.005 : 0;
          m.roughness =
            cfg.finishId === "gloss" ? 0.34 : cfg.finishId === "foil" ? 0.3 : 0.82;
          m.metalness = cfg.finishId === "foil" ? 0.14 : 0.02;
          m.envMapIntensity =
            cfg.finishId === "foil" ? 0.38 : cfg.finishId === "gloss" ? 0.34 : 0.14;
          m.needsUpdate = true;
        });
        nextBuilt.backLabelMaterials.forEach((m) => {
          m.roughness =
            cfg.finishId === "gloss" ? 0.38 : cfg.finishId === "foil" ? 0.34 : 0.82;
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

      const exportPng = () => {
        if (!built) return;
        const outW = 1800;
        const outH = 1350;
        const prevW = container.clientWidth || width;
        const prevH = container.clientHeight || height;
        const prevAspect = camera.aspect;
        const prevRatio = renderer.getPixelRatio();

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
          const slug =
            (configRef.current.brandName || "pack")
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "-")
              .replace(/^-|-$/g, "")
              .slice(0, 28) || "pack";
          const link = document.createElement("a");
          link.download = `${slug}-render.png`;
          link.href = copy.toDataURL("image/png");
          document.body.appendChild(link);
          link.click();
          link.remove();
        }

        renderer.setPixelRatio(prevRatio);
        renderer.setSize(prevW, prevH, false);
        camera.aspect = prevAspect;
        camera.updateProjectionMatrix();
        dirty = true;
      };

      apiRef.current = { apply, goToPreset, exportPng };
      apply();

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

    return (
      <div className="relative h-full w-full overflow-hidden" style={{ background: STAGES[config.stage].css }}>
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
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
