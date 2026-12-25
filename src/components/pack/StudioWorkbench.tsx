"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  Box,
  Camera,
  Check,
  Download,
  Eye,
  FileCode2,
  FileJson,
  Grid3x3,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  Palette,
  RotateCcw,
  RotateCw,
  Ruler,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import type {
  CameraPresetId,
  PackConfig,
  PackStudioHandle,
  StageId,
} from "@/lib/pack/PackStudio";
import {
  INDUSTRY_FILTERS,
  MATERIAL_FINISHES,
  PACKAGING_CATALOG,
  formatDimensionsLabel,
  getTemplateMeta,
  type IndustryId,
  type MaterialFinishId,
  type TemplateId,
} from "@/lib/pack/industryCatalog";
import {
  DESIGN_STYLES,
  STUDIO_PALETTES,
  type LabelDesignStyle,
} from "@/lib/pack/designThemes";
import { PHOTO_ART_ASSETS, type PhotoArtId } from "@/lib/pack/photoArtAssets";
import { DESIGN_LIBRARY, type PackDesignPreset } from "@/lib/pack/designlibrary";
import {
  buildDielineSvg,
  dielineFileName,
  getDielineMeta,
} from "@/lib/pack/dieline";
import {
  analyzeArtworkImage,
  type ArtworkAnalysis,
} from "@/lib/pack/artworkAnalysis";
import type { ArtworkFitMode, BackPrintMode } from "@/lib/pack/textures";
import { BrandLogo } from "@/components/brandlogo";
import { UpiCheckout } from "@/components/pack/UpiCheckout";
import type { UpiOrderItem } from "@/lib/pack/services";
import {
  getSession,
  listUnlocks,
  recordUnlock,
  signIn,
  signOut,
  signUp,
  type UnlockRecord,
  type UnlockTier,
  type UserRecord,
} from "@/lib/pack/userStore";

const PackStudio = dynamic(
  () => import("@/lib/pack/PackStudio").then((m) => m.PackStudio),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#151311]">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white/75 backdrop-blur">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
          Initializing 3D studio…
        </div>
      </div>
    ),
  },
);

const AUTOSAVE_KEY = "wfs.studio.autosave.v2";
const HANDOFF_KEY = "wfs.studio.handoff";

type InspectorTab = "shape" | "artwork" | "style" | "stage";
type ViewportMode = "3d" | "dieline";

const PHOTO_STYLES: Record<PhotoArtId, LabelDesignStyle> = {
  matcha: "minimal",
  espresso: "editorial",
  parfumerie: "editorial",
  coffee: "editorial",
  cacao: "heritage",
  malt: "bold",
  mint: "minimal",
  tonic: "colorblock",
  serum: "luxe",
  spice: "heritage",
  honey: "editorial",
};

const STAGE_OPTIONS: { id: StageId; label: string; swatch: string }[] = [
  {
    id: "daylight",
    label: "Daylight",
    swatch: "linear-gradient(160deg, #f6f0e6 0%, #d9cdb8 100%)",
  },
  {
    id: "podium",
    label: "Podium",
    swatch: "linear-gradient(160deg, #f0ebe2 0%, #c4baa9 100%)",
  },
  {
    id: "warm",
    label: "Warm",
    swatch: "linear-gradient(160deg, #f5e6d0 0%, #c9a97f 100%)",
  },
  {
    id: "dark",
    label: "Dark",
    swatch: "linear-gradient(160deg, #4a3b30 0%, #0d0a08 100%)",
  },
];

const CAMERA_OPTIONS: { id: CameraPresetId; label: string }[] = [
  { id: "hero", label: "3/4" },
  { id: "front", label: "Front" },
  { id: "back", label: "Back" },
  { id: "top", label: "Top" },
];

const RESOLUTION_PRESETS = [
  { id: "hd", label: "HD · 1280×960", width: 1280, height: 960 },
  { id: "2k", label: "2K · 2000×1500", width: 2000, height: 1500 },
  { id: "4k", label: "4K · 3600×2700", width: 3600, height: 2700 },
] as const;

const FINISH_HINTS: Record<MaterialFinishId, string> = {
  matte: "Soft paper grain, low glare",
  gloss: "Laminated retail sheen",
  kraft: "Tactile natural fibre bump",
  foil: "Metallic sheen & sharp highlights",
};

function defaultConfig(): PackConfig {
  const hero = PHOTO_ART_ASSETS.find((a) => a.id === "espresso") ?? PHOTO_ART_ASSETS[0];
  return {
    templateId: hero.defaultTemplateId,
    brandName: hero.defaultBrand,
    subtitle: hero.defaultSubtitle,
    weightText: hero.defaultWeight,
    finishId: hero.defaultFinish,
    designStyle: PHOTO_STYLES[hero.id],
    accentHex: hero.primaryHex,
    secondaryHex: hero.accentHex,
    photoId: hero.id,
    stage: hero.defaultStage,
    logoDataUrl: null,
    artworkDataUrl: null,
    backArtworkDataUrl: null,
    backMode: "auto",
    fitMode: "cover",
    artScale: 1,
    showSafeZones: false,
    transparentBg: false,
    dimensions: null,
  };
}

function readInitialConfig(): PackConfig {
  if (typeof window === "undefined") return defaultConfig();
  try {
    const handoff = window.sessionStorage.getItem(HANDOFF_KEY);
    if (handoff) {
      window.sessionStorage.removeItem(HANDOFF_KEY);
      return { ...defaultConfig(), ...(JSON.parse(handoff) as Partial<PackConfig>) };
    }
    const saved = window.localStorage.getItem(AUTOSAVE_KEY);
    if (saved) {
      return { ...defaultConfig(), ...(JSON.parse(saved) as Partial<PackConfig>) };
    }
  } catch {
    // Ignore malformed saved state and fall back to default.
  }
  return defaultConfig();
}

export function StudioWorkbench() {
  const [config, setConfig] = useState<PackConfig>(defaultConfig);
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<UserRecord | null>(null);
  const [unlocks, setUnlocks] = useState<UnlockRecord[]>([]);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [checkoutTier, setCheckoutTier] = useState<UnlockTier | null>(null);
  const [tab, setTab] = useState<InspectorTab>("shape");
  const [viewMode, setViewMode] = useState<ViewportMode>("3d");
  const [industry, setIndustry] = useState<IndustryId>("all");
  const [preset, setPreset] = useState<CameraPresetId>("hero");
  const [spin, setSpin] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [resolutionId, setResolutionId] = useState<(typeof RESOLUTION_PRESETS)[number]["id"]>("2k");
  const [exportTransparent, setExportTransparent] = useState(false);
  const [includeArtInDieline, setIncludeArtInDieline] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ArtworkAnalysis | null>(null);

  const studioRef = useRef<PackStudioHandle>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const user = getSession();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSession(user);
    if (user) setUnlocks(listUnlocks(user.email));
    setConfig(readInitialConfig());
    setHydrated(true);
  }, []);

  const hasRenderUnlock = unlocks.some((u) => u.tier === "render" || u.tier === "bundle");
  const hasBundleUnlock = unlocks.some((u) => u.tier === "bundle");

  useEffect(() => {
    if (!hydrated) return;
    try {
      const { ...serializable } = config;
      window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(serializable));
    } catch {
      // Quota exceeded (e.g. very large artwork image) — keep working in memory.
    }
  }, [config, hydrated]);

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  const patch = (next: Partial<PackConfig>) =>
    setConfig((prev) => ({ ...prev, ...next }));

  const meta = useMemo(() => getTemplateMeta(config.templateId), [config.templateId]);
  const activeDims = useMemo(
    () =>
      config.dimensions ?? {
        widthMm: meta.widthMm,
        heightMm: meta.heightMm,
        depthMm: meta.depthMm,
      },
    [config.dimensions, meta],
  );
  const dimLabel = useMemo(
    () =>
      formatDimensionsLabel(
        activeDims.widthMm,
        activeDims.heightMm,
        activeDims.depthMm,
        meta.dimensionMode,
      ),
    [activeDims, meta.dimensionMode],
  );
  const dielineMeta = useMemo(
    () => getDielineMeta(config.templateId, activeDims),
    [config.templateId, activeDims],
  );
  const dielineSvg = useMemo(
    () =>
      buildDielineSvg(config.templateId, activeDims, {
        brandName: config.brandName || meta.defaultBrand,
        subtitle: config.subtitle || meta.defaultSubtitle,
        frontArtworkDataUrl: includeArtInDieline ? config.artworkDataUrl : null,
      }),
    [
      config.templateId,
      activeDims,
      config.brandName,
      config.subtitle,
      config.artworkDataUrl,
      includeArtInDieline,
      meta.defaultBrand,
      meta.defaultSubtitle,
    ],
  );

  const filteredTemplates = useMemo(
    () =>
      industry === "all"
        ? PACKAGING_CATALOG
        : PACKAGING_CATALOG.filter((t) => t.industry === industry),
    [industry],
  );

  const finishLabel = useMemo(
    () => MATERIAL_FINISHES.find((f) => f.id === config.finishId)?.label ?? "Matte",
    [config.finishId],
  );

  const selectTemplate = (templateId: TemplateId) => {
    setConfig((prev) => ({
      ...prev,
      templateId,
      dimensions: null,
    }));
    setSpin(false);
    setPreset("hero");
  };

  const applyLibraryPreset = (p: PackDesignPreset) => {
    setConfig((prev) => ({
      ...prev,
      templateId: p.templateId,
      brandName: p.brand,
      subtitle: p.subtitle,
      weightText: p.weight,
      finishId: p.finish,
      designStyle: p.designStyle,
      accentHex: p.accentHex,
      secondaryHex: p.secondaryHex,
      photoId: p.photoId,
      stage: p.stage,
      artworkDataUrl: null,
      dimensions: null,
    }));
    setAnalysis(null);
    setPreset("hero");
    setSpin(false);
    notify(`Loaded “${p.name}”`);
  };

  const updateDimension = (key: "widthMm" | "heightMm" | "depthMm", raw: number) => {
    const min = key === "depthMm" ? 10 : 20;
    const clamped = Math.max(min, Math.min(600, Math.round(raw) || min));
    setConfig((prev) => {
      const m = getTemplateMeta(prev.templateId);
      const base = prev.dimensions ?? {
        widthMm: m.widthMm,
        heightMm: m.heightMm,
        depthMm: m.depthMm,
      };
      const next = { ...base, [key]: clamped };
      if (m.dimensionMode === "round" && key === "widthMm") {
        next.depthMm = clamped;
      }
      return { ...prev, dimensions: next };
    });
  };

  const handleFrontArtworkFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Please choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("Image is over 10 MB — please use a smaller file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      patch({ artworkDataUrl: dataUrl });
      setTab("artwork");
      setViewMode("3d");
      const img = new Image();
      img.onload = () => {
        const result = analyzeArtworkImage(img);
        setAnalysis(result);
        notify("Artwork wrapped! Smart palette & shape suggestion ready.");
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const applySmartAnalysis = () => {
    if (!analysis) return;
    patch({
      accentHex: analysis.dominantHex,
      secondaryHex: analysis.secondaryHex,
      templateId: analysis.suggestedTemplate,
      dimensions: null,
      stage: analysis.isDarkBackground ? "dark" : config.stage,
    });
    notify(`Applied palette & switched to ${getTemplateMeta(analysis.suggestedTemplate).shortName}`);
  };

  const handleBackArtworkFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Please choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("Back image is over 10 MB — please use a smaller file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      patch({ backArtworkDataUrl: String(reader.result), backMode: "custom" });
      setPreset("back");
      setViewMode("3d");
      notify("Back panel artwork updated.");
    };
    reader.readAsDataURL(file);
  };

  const handleLogoFile = (file: File | null) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      notify("Logo is over 4 MB — please use a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      patch({ logoDataUrl: String(reader.result) });
      notify("Logo placed on label.");
    };
    reader.readAsDataURL(file);
  };

  const slug =
    (config.brandName || meta.defaultBrand || "pack")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 28) || "pack";

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const handleExportPng = (forceTransparent?: boolean, forceWatermark?: boolean) => {
    if (viewMode !== "3d") setViewMode("3d");
    const watermark = forceWatermark ?? !hasRenderUnlock;
    const res =
      RESOLUTION_PRESETS.find((r) => r.id === resolutionId) ?? RESOLUTION_PRESETS[1];
    const transparent = forceTransparent ?? (watermark ? false : exportTransparent);
    studioRef.current?.exportPng({
      width: watermark ? 1280 : res.width,
      height: watermark ? 960 : res.height,
      transparent,
      watermark,
      filenameSuffix: watermark
        ? "preview-watermarked"
        : transparent
          ? `${res.id}-cutout`
          : `${res.id}-render`,
    });
    notify(
      watermark
        ? "Watermarked preview PNG downloaded."
        : `Exported clean ${res.label}${transparent ? " (transparent)" : ""}`,
    );
  };

  const handleExportProofSheet = () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 bundle to unlock clean proof sheets.");
      return;
    }
    if (viewMode !== "3d") setViewMode("3d");
    studioRef.current?.exportProofSheet(false);
    notify("Clean 4-angle proof sheet downloaded.");
  };

  const handleExportGlb = async () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 bundle to unlock the 3D .GLB model.");
      return;
    }
    if (!studioRef.current) return;
    try {
      setBusyAction("glb");
      await studioRef.current.exportGlb();
      notify("3D model (.GLB) downloaded.");
    } catch {
      notify("Could not export 3D model. Try again after switching to 3D view.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportDieline = () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 bundle to unlock the 1:1 dieline SVG.");
      return;
    }
    const blob = new Blob([dielineSvg], { type: "image/svg+xml;charset=utf-8" });
    downloadBlob(blob, dielineFileName(config.templateId, activeDims));
    notify("Dieline SVG downloaded.");
  };

  const handleExportFlat = (side: "front" | "back") => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 bundle to unlock flat print labels.");
      return;
    }
    studioRef.current?.exportFlatArtwork(side, false);
    notify(`${side === "front" ? "Front" : "Back"} flat label PNG downloaded.`);
  };

  const handleAuthSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const email = authEmail.trim().toLowerCase();
      if (!email) throw new Error("Enter your email.");
      if (authPassword.length < 4) throw new Error("Password must be at least 4 characters.");
      const user =
        authMode === "signup"
          ? signUp(email, authName.trim() || email.split("@")[0], authPassword)
          : signIn(email, authPassword);
      setSession(user);
      setUnlocks(listUnlocks(user.email));
      setAuthPassword("");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not sign in.");
    }
  };

  const handleSignOut = () => {
    signOut();
    setSession(null);
    setUnlocks([]);
    setExportOpen(false);
    setCheckoutTier(null);
  };

  const startUnlockCheckout = (tier: UnlockTier) => {
    setExportOpen(false);
    setCheckoutTier(tier);
  };

  const checkoutItems: UpiOrderItem[] = useMemo(() => {
    if (!checkoutTier) return [];
    const packLabel = `${(config.brandName || meta.defaultBrand).toUpperCase()} · ${meta.shortName} (${dimLabel})`;
    if (checkoutTier === "render") {
      return [
        {
          id: `render-${meta.id}`,
          title: "Single Clean Studio Render",
          subtitle: `${packLabel} · Watermark-free HD/2K/4K PNG & Cutout`,
          priceInr: 99,
        },
      ];
    }
    return [
      {
        id: `bundle-${meta.id}`,
        title: "Full Pack Download Bundle",
        subtitle: `${packLabel} · 4K PNG, Proof Sheet, SVG Dieline, .GLB 3D & Flat Art`,
        priceInr: 499,
      },
    ];
  }, [checkoutTier, config.brandName, meta.defaultBrand, meta.id, meta.shortName, dimLabel]);

  const handlePaymentConfirm = (info: { orderRef: string; utr: string; amountInr: number }) => {
    if (!session || !checkoutTier) return;
    const packLabel = `${(config.brandName || meta.defaultBrand).toUpperCase()} · ${meta.shortName}`;
    recordUnlock(session.email, {
      tier: checkoutTier,
      orderRef: info.orderRef,
      utr: info.utr,
      amountInr: info.amountInr,
      packLabel,
    });
    setUnlocks(listUnlocks(session.email));
    setCheckoutTier(null);
    setExportOpen(true);
    notify(
      checkoutTier === "bundle"
        ? "Unlocked! All clean downloads are ready."
        : "Unlocked! Clean watermark-free PNG downloads are ready.",
    );
  };

  const handleExportProjectJson = () => {
    const payload = JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), config },
      null,
      2,
    );
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    downloadBlob(blob, `${slug}-project.wfs.json`);
    notify("Project file saved (.wfs.json).");
  };

  const handleImportProjectJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          config?: Partial<PackConfig>;
        } & Partial<PackConfig>;
        const nextCfg = parsed.config ?? parsed;
        if (!nextCfg.templateId) throw new Error("Invalid project file");
        setConfig({ ...defaultConfig(), ...nextCfg });
        setAnalysis(null);
        setPreset("hero");
        setSpin(false);
        notify("Project loaded.");
      } catch {
        notify("Invalid .wfs.json project file.");
      }
    };
    reader.readAsText(file);
  };

  const resetAll = () => {
    setConfig(defaultConfig());
    setAnalysis(null);
    setPreset("hero");
    setSpin(false);
    notify("Reset to default pack.");
  };

  if (!hydrated) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#111010] text-sm text-white/60">
        Loading 3D studio…
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen flex-col bg-[#111010] text-[#f4efe7]">
        <header className="flex h-16 items-center justify-between border-b border-white/10 bg-[#171514] px-5 sm:px-8">
          <Link href="/" className="shrink-0" aria-label="WingsForShare Home">
            <span className="inline-flex rounded-lg bg-[#f4efe7] px-2.5 py-1.5">
              <BrandLogo className="h-6 w-auto" />
            </span>
          </Link>
          <Link
            href="/"
            className="rounded-full border border-white/15 px-4 py-1.5 text-xs font-semibold text-white/75 hover:border-white/45 hover:text-white"
          >
            Back to home
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-5 py-12 sm:px-8">
          <div className="grid w-full gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-accent">
                WingsForShare · Customer 3D Studio
              </p>
              <h1 className="mt-4 font-aero text-[clamp(2.6rem,6vw,4.5rem)] uppercase leading-[0.92] text-white">
                Input. Preview in 3D.
                <br />
                Pay &amp; Download.
              </h1>
              <p className="mt-4 max-w-[46ch] text-sm leading-relaxed text-white/70 sm:text-base">
                Sign in to customize any of 15 3D packaging shapes, upload your own artwork,
                check the live preview with your team, and pay only when you&apos;re ready for
                clean, watermark-free files.
              </p>
              <ol className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["01", "Sign in"],
                  ["02", "Give input"],
                  ["03", "3D preview"],
                  ["04", "Pay & download"],
                ].map(([n, label]) => (
                  <li
                    key={n}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3"
                  >
                    <span className="block font-mono text-[10px] text-accent">{n}</span>
                    <span className="mt-1 block text-xs font-semibold text-white">{label}</span>
                  </li>
                ))}
              </ol>
              <ul className="mt-6 space-y-2 text-xs text-white/65">
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-accent" />
                  Free watermarked preview before paying
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-accent" />
                  ₹99 single clean render (HD/2K/4K + transparent cutout)
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-3.5 w-3.5 text-accent" />
                  ₹499 full bundle (4-angle proof, SVG dieline, .GLB 3D &amp; flat print labels)
                </li>
              </ul>
            </div>

            <form
              onSubmit={handleAuthSubmit}
              className="rounded-3xl border border-white/15 bg-[#171514] p-6 shadow-2xl sm:p-8"
            >
              <div className="flex rounded-full border border-white/10 bg-black/30 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthError(null);
                  }}
                  className={`flex-1 rounded-full py-2 transition-colors ${
                    authMode === "signin" ? "bg-[#f4efe7] text-[#141210]" : "text-white/65"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthError(null);
                  }}
                  className={`flex-1 rounded-full py-2 transition-colors ${
                    authMode === "signup" ? "bg-[#f4efe7] text-[#141210]" : "text-white/65"
                  }`}
                >
                  Create account
                </button>
              </div>

              <div className="mt-6 space-y-4">
                {authMode === "signup" && (
                  <label className="block">
                    <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                      Your name
                    </span>
                    <input
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Anita Sharma"
                      autoComplete="name"
                      className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-accent"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                    Email
                  </span>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@brand.com"
                    autoComplete="email"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-accent"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                    Password
                  </span>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={authMode === "signup" ? "new-password" : "current-password"}
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-accent"
                  />
                </label>

                {authError && (
                  <p role="alert" className="text-xs font-medium text-red-300">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  className="inline-flex h-12 w-full items-center justify-center rounded-full bg-accent text-sm font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
                >
                  {authMode === "signup" ? "Create account & open studio" : "Sign in & open studio"}
                </button>
              </div>
              <p className="mt-4 text-[11px] leading-relaxed text-white/45">
                MVP mode: accounts and unlock receipts are saved locally in this browser.
                Your artwork is never uploaded to a server.
              </p>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#111010] text-[#f4efe7]">
      {/* ---------------- Top Workbench Bar ---------------- */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#171514] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/" className="shrink-0" aria-label="WingsForShare Home">
            <span className="inline-flex rounded-lg bg-[#f4efe7] px-2 py-1">
              <BrandLogo className="h-5 w-auto" />
            </span>
          </Link>
          <span className="hidden h-5 w-px bg-white/15 sm:block" />
          <div className="hidden min-w-0 items-center gap-2 sm:flex">
            <span className="truncate font-aero text-base tracking-wide text-white">
              {(config.brandName || meta.defaultBrand).toUpperCase()}
            </span>
            <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65">
              {meta.shortName}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10px] text-white/80">
              {dimLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportProjectJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            title="Open saved .wfs.json project file"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white/75 transition-colors hover:border-white/45 hover:text-white md:inline-flex"
          >
            <Upload className="h-3.5 w-3.5" /> Open
          </button>
          <button
            type="button"
            onClick={handleExportProjectJson}
            title="Save .wfs.json project file"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white/75 transition-colors hover:border-white/45 hover:text-white md:inline-flex"
          >
            <FileJson className="h-3.5 w-3.5" /> Save
          </button>
          <Link
            href="/"
            className="hidden h-9 items-center rounded-full border border-white/10 px-3 text-xs font-semibold text-white/60 transition-colors hover:text-white lg:inline-flex"
          >
            Site
          </Link>
          <span
            className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide sm:inline-flex ${
              hasBundleUnlock
                ? "bg-emerald-500/20 text-emerald-300"
                : hasRenderUnlock
                  ? "bg-amber-500/20 text-amber-200"
                  : "border border-white/15 text-white/60"
            }`}
          >
            {hasBundleUnlock ? (
              <>
                <Unlock className="h-3 w-3" /> Bundle Paid
              </>
            ) : hasRenderUnlock ? (
              <>
                <Unlock className="h-3 w-3" /> Render Paid
              </>
            ) : (
              <>
                <Lock className="h-3 w-3" /> Preview
              </>
            )}
          </span>
          <span className="hidden max-w-[120px] truncate text-xs text-white/65 xl:inline">
            {session.name}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            aria-label="Sign out"
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/65 transition-colors hover:border-white/45 hover:text-white sm:inline-flex"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-accent px-4 text-xs font-semibold uppercase tracking-[0.08em] text-[#141210] transition-colors hover:bg-[#ff7442]"
          >
            {hasRenderUnlock ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {hasRenderUnlock ? "Download" : "Pay & Export"}
          </button>
        </div>
      </header>

      {/* ---------------- Main Split Workspace ---------------- */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Input Rail + Inspector */}
        <aside className="order-2 flex min-h-0 w-full flex-col border-t border-white/10 bg-[#141312] lg:order-1 lg:w-[390px] lg:shrink-0 lg:border-r lg:border-t-0">
          {/* Inspector tabs */}
          <nav
            className="grid shrink-0 grid-cols-4 border-b border-white/10 bg-[#181615]"
            aria-label="Studio input tabs"
          >
            {(
              [
                { id: "shape", label: "Shape", Icon: Box },
                { id: "artwork", label: "Artwork", Icon: ImageIcon },
                { id: "style", label: "Style", Icon: Palette },
                { id: "stage", label: "Stage", Icon: Sun },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-1 border-b-2 py-2.5 text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                    active
                      ? "border-accent bg-white/[0.04] text-white"
                      : "border-transparent text-white/55 hover:text-white/90"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-accent" : ""}`} />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Scrollable Tab Content */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {tab === "shape" && (
              <div className="space-y-5">
                {/* Real Physical Dimensions */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                      <Ruler className="h-3.5 w-3.5 text-accent" /> Dimensions (mm)
                    </h2>
                    <button
                      type="button"
                      onClick={() => patch({ dimensions: null })}
                      className="text-[10px] font-semibold uppercase tracking-wide text-white/50 underline underline-offset-2 hover:text-white"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="space-y-3">
                    {(
                      meta.dimensionMode === "round"
                        ? ([
                            ["widthMm", "Diameter (Ø)"],
                            ["heightMm", "Height"],
                          ] as const)
                        : ([
                            ["widthMm", "Width"],
                            ["heightMm", "Height"],
                            ["depthMm", "Depth / Gusset"],
                          ] as const)
                    ).map(([key, labelText]) => {
                      const val = activeDims[key];
                      const min = key === "depthMm" ? 10 : 20;
                      const max = key === "depthMm" ? 320 : 480;
                      return (
                        <div key={key}>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="text-white/65">{labelText}</span>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={10}
                                max={600}
                                value={Math.round(val)}
                                onChange={(e) =>
                                  updateDimension(key, Number(e.target.value))
                                }
                                aria-label={`${labelText} in millimeters`}
                                className="w-16 rounded-md border border-white/15 bg-black/40 px-2 py-0.5 text-right font-mono text-xs text-white outline-none focus:border-accent"
                              />
                              <span className="text-[10px] text-white/40">mm</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={min}
                            max={max}
                            value={Math.min(max, Math.max(min, val))}
                            onChange={(e) =>
                              updateDimension(key, Number(e.target.value))
                            }
                            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#e85a2a]"
                          />
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-white/55">
                    Flat sheet:{" "}
                    <span className="font-mono text-white/85">
                      {dielineMeta.flatWidthMm} × {dielineMeta.flatHeightMm} mm
                    </span>{" "}
                    · {dielineMeta.panelSummary}
                  </p>
                </section>

                {/* Pack Format Picker */}
                <section>
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Pack Format ({filteredTemplates.length})
                  </h2>
                  <div className="mb-3 flex flex-wrap gap-1">
                    {INDUSTRY_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setIndustry(f.id)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                          industry === f.id
                            ? "bg-accent text-[#141210]"
                            : "bg-white/[0.06] text-white/60 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {f.label.replace(" (15)", "")}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {filteredTemplates.map((tpl) => {
                      const active = config.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => selectTemplate(tpl.id)}
                          aria-pressed={active}
                          className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            active
                              ? "border-accent bg-accent/15 text-white"
                              : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/30 hover:text-white"
                          }`}
                        >
                          <span className="block text-xs font-semibold leading-tight">
                            {tpl.shortName}
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[10px] opacity-60">
                            {tpl.dimensionsLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Quick-Start Design Library */}
                <section>
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Ready-Made Presets ({DESIGN_LIBRARY.length})
                  </h2>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DESIGN_LIBRARY.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyLibraryPreset(p)}
                        className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left transition-colors hover:border-white/30"
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-white/20"
                          style={{
                            background: `linear-gradient(135deg, ${p.accentHex} 50%, ${p.secondaryHex} 50%)`,
                          }}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[11px] font-semibold text-white">
                            {p.name}
                          </span>
                          <span className="block truncate text-[9px] text-white/50">
                            {getTemplateMeta(p.templateId).shortName}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {tab === "artwork" && (
              <div className="space-y-5">
                {/* Front artwork upload */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Front Label Artwork
                  </h2>
                  <p className="mb-3 text-[11px] leading-snug text-white/55">
                    Upload your own PNG/JPG/WebP label design — or drag &amp; drop an image straight onto the 3D pack.
                  </p>
                  <div className="flex items-center gap-2.5">
                    <label className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/30 bg-white/[0.04] px-3 text-xs font-semibold text-white transition-colors hover:border-accent hover:bg-accent/10">
                      <Upload className="h-3.5 w-3.5 text-accent" />
                      {config.artworkDataUrl ? "Replace front art" : "Upload front art"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) =>
                          handleFrontArtworkFile(e.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                    {config.artworkDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          patch({ artworkDataUrl: null });
                          setAnalysis(null);
                        }}
                        aria-label="Remove front artwork"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 text-white/60 hover:border-red-400/60 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  {config.artworkDataUrl && (
                    <div className="mt-3 flex items-center gap-3 rounded-xl bg-black/30 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={config.artworkDataUrl}
                        alt="Front artwork preview"
                        className="h-12 w-16 rounded-lg border border-white/15 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-white">Custom artwork active</p>
                        <p className="text-[10px] text-white/50">
                          Overrides generated layout on front face
                        </p>
                      </div>
                    </div>
                  )}

                  {analysis && config.artworkDataUrl && (
                    <div className="mt-3 rounded-xl border border-accent/40 bg-accent/10 p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        Smart match detected
                      </p>
                      <p className="mt-1 text-[10px] leading-snug text-white/75">
                        {analysis.suggestionReason}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-5 w-5 rounded-full border border-white/30"
                            style={{ background: analysis.dominantHex }}
                            title={analysis.dominantHex}
                          />
                          <span
                            className="h-5 w-5 rounded-full border border-white/30"
                            style={{ background: analysis.secondaryHex }}
                            title={analysis.secondaryHex}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={applySmartAnalysis}
                          className="rounded-full bg-accent px-3 py-1 text-[10px] font-semibold text-[#141210] hover:bg-[#ff7442]"
                        >
                          Apply colors &amp; shape
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Fit mode & scale */}
                  <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
                    <div>
                      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Artwork fit
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(["cover", "contain", "stretch"] as ArtworkFitMode[]).map(
                          (mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => patch({ fitMode: mode })}
                              className={`rounded-lg border py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                                (config.fitMode ?? "cover") === mode
                                  ? "border-accent bg-accent/15 text-white"
                                  : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
                              }`}
                            >
                              {mode}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="text-white/65">Artwork scale</span>
                        <span className="font-mono text-white/85">
                          {Math.round((config.artScale ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={160}
                        value={Math.round((config.artScale ?? 1) * 100)}
                        onChange={(e) =>
                          patch({ artScale: Number(e.target.value) / 100 })
                        }
                        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#e85a2a]"
                      />
                    </div>
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs">
                      <span className="flex items-center gap-2 text-white/80">
                        <Grid3x3 className="h-3.5 w-3.5 text-accent" />
                        Print bleed &amp; safe zones
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(config.showSafeZones)}
                        onChange={(e) => patch({ showSafeZones: e.target.checked })}
                        className="h-4 w-4 accent-[#e85a2a]"
                      />
                    </label>
                  </div>
                </section>

                {/* Back panel */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Back Panel
                  </h2>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ["auto", "Auto info"],
                        ["mirror", "Mirror"],
                        ["custom", "Custom"],
                      ] as [BackPrintMode, string][]
                    ).map(([mode, lbl]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          patch({ backMode: mode });
                          setPreset("back");
                          setViewMode("3d");
                        }}
                        className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-colors ${
                          (config.backMode ?? "auto") === mode
                            ? "border-accent bg-accent/15 text-white"
                            : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/25 px-3 text-xs font-semibold text-white/85 hover:border-accent">
                      <Upload className="h-3.5 w-3.5 text-accent" />
                      {config.backArtworkDataUrl
                        ? "Replace back art"
                        : "Upload back art"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) =>
                          handleBackArtworkFile(e.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                    {config.backArtworkDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          patch({ backArtworkDataUrl: null, backMode: "auto" })
                        }
                        aria-label="Remove back artwork"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-white/60 hover:border-red-400/60 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </section>

                {/* Brand Text & Logo */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Brand Copy &amp; Logo
                  </h2>
                  <div className="space-y-3">
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Brand name
                      </span>
                      <input
                        type="text"
                        maxLength={28}
                        value={config.brandName}
                        onChange={(e) => patch({ brandName: e.target.value })}
                        placeholder={meta.defaultBrand}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-accent"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Product line / subtitle
                      </span>
                      <input
                        type="text"
                        maxLength={36}
                        value={config.subtitle}
                        onChange={(e) => patch({ subtitle: e.target.value })}
                        placeholder={meta.defaultSubtitle}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-accent"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Net weight / volume
                      </span>
                      <input
                        type="text"
                        maxLength={18}
                        value={config.weightText}
                        onChange={(e) => patch({ weightText: e.target.value })}
                        placeholder={meta.defaultWeight}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-accent"
                      />
                    </label>
                    <div className="flex items-center gap-2 pt-1">
                      <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/[0.04] px-3 text-xs font-semibold text-white/85 hover:border-white/50">
                        <Upload className="h-3.5 w-3.5" />
                        {config.logoDataUrl ? "Replace logo" : "Upload logo"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="sr-only"
                          onChange={(e) =>
                            handleLogoFile(e.target.files?.[0] ?? null)
                          }
                        />
                      </label>
                      {config.logoDataUrl && (
                        <button
                          type="button"
                          onClick={() => patch({ logoDataUrl: null })}
                          aria-label="Remove logo"
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-white/60 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            )}

            {tab === "style" && (
              <div className="space-y-5">
                {/* Color Palettes & Custom Hex */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Brand Colours
                  </h2>
                  <div className="grid grid-cols-4 gap-2">
                    {STUDIO_PALETTES.map((p) => {
                      const active =
                        config.accentHex.toLowerCase() === p.primary.toLowerCase();
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            patch({
                              accentHex: p.primary,
                              secondaryHex: p.secondary,
                            })
                          }
                          title={p.name}
                          className={`flex flex-col items-center gap-1 rounded-xl border p-2 transition-colors ${
                            active
                              ? "border-accent bg-accent/15"
                              : "border-white/10 hover:border-white/30"
                          }`}
                        >
                          <span
                            className="h-7 w-7 rounded-full border border-white/20"
                            style={{
                              background: `linear-gradient(135deg, ${p.primary} 50%, ${p.secondary} 50%)`,
                            }}
                          />
                          <span className="max-w-full truncate text-[9px] text-white/70">
                            {p.name.split(" ")[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3">
                    <label className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-2.5 py-2">
                      <input
                        type="color"
                        value={config.accentHex}
                        onChange={(e) => patch({ accentHex: e.target.value })}
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="min-w-0">
                        <span className="block text-[9px] uppercase text-white/50">
                          Primary
                        </span>
                        <span className="block font-mono text-[11px] text-white">
                          {config.accentHex.toUpperCase()}
                        </span>
                      </span>
                    </label>
                    <label className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-2.5 py-2">
                      <input
                        type="color"
                        value={config.secondaryHex}
                        onChange={(e) => patch({ secondaryHex: e.target.value })}
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="min-w-0">
                        <span className="block text-[9px] uppercase text-white/50">
                          Secondary
                        </span>
                        <span className="block font-mono text-[11px] text-white">
                          {config.secondaryHex.toUpperCase()}
                        </span>
                      </span>
                    </label>
                  </div>
                </section>

                {/* Material finish */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Material Finish
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {MATERIAL_FINISHES.map((f) => {
                      const active = config.finishId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => patch({ finishId: f.id })}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? "border-accent bg-accent/15 text-white"
                              : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/30"
                          }`}
                        >
                          <span className="block text-xs font-semibold">
                            {f.label}
                          </span>
                          <span className="mt-0.5 block text-[10px] text-white/50">
                            {FINISH_HINTS[f.id]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Base artwork theme */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Label Base
                  </h2>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => patch({ photoId: null, artworkDataUrl: null })}
                      className={`rounded-xl border p-2 text-center text-[10px] font-semibold transition-colors ${
                        config.photoId === null && !config.artworkDataUrl
                          ? "border-accent bg-accent/15 text-white"
                          : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/30"
                      }`}
                    >
                      Graphic
                      <span className="mt-0.5 block text-[9px] font-normal opacity-60">
                        Pure layout
                      </span>
                    </button>
                    {PHOTO_ART_ASSETS.map((a) => {
                      const active =
                        config.photoId === a.id && !config.artworkDataUrl;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() =>
                            patch({
                              photoId: a.id,
                              designStyle: PHOTO_STYLES[a.id],
                              accentHex: a.primaryHex,
                              secondaryHex: a.accentHex,
                              artworkDataUrl: null,
                            })
                          }
                          className={`overflow-hidden rounded-xl border text-left transition-colors ${
                            active
                              ? "border-accent ring-1 ring-accent/50"
                              : "border-white/10 hover:border-white/30"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={a.src}
                            alt=""
                            className="h-9 w-full object-cover"
                          />
                          <span className="block truncate px-1.5 py-1 text-[9px] font-semibold text-white/85">
                            {a.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Layout Style */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Graphic Layout Style
                  </h2>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DESIGN_STYLES.map((s) => {
                      const active = config.designStyle === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            patch({
                              designStyle: s.id,
                              photoId: null,
                              artworkDataUrl: null,
                            })
                          }
                          className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                            active
                              ? "border-accent bg-accent/15 text-white"
                              : "border-white/10 bg-white/[0.02] text-white/65 hover:border-white/30"
                          }`}
                        >
                          <span className="block text-xs font-semibold">{s.name}</span>
                          <span className="block text-[10px] opacity-60">{s.vibe}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {tab === "stage" && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Studio Backdrop
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {STAGE_OPTIONS.map((s) => {
                      const active =
                        !config.transparentBg && config.stage === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            patch({ stage: s.id, transparentBg: false })
                          }
                          className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition-colors ${
                            active
                              ? "border-accent bg-accent/15 text-white"
                              : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/30"
                          }`}
                        >
                          <span
                            className="h-7 w-7 shrink-0 rounded-full border border-white/25"
                            style={{ background: s.swatch }}
                          />
                          <span className="text-xs font-semibold">{s.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs">
                    <span className="text-white/85">Transparent background (PNG cutout)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config.transparentBg)}
                      onChange={(e) => {
                        patch({ transparentBg: e.target.checked });
                        setExportTransparent(e.target.checked);
                      }}
                      className="h-4 w-4 accent-[#e85a2a]"
                    />
                  </label>
                </section>

                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Camera &amp; Actions
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {CAMERA_OPTIONS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSpin(false);
                          setPreset(c.id);
                          setViewMode("3d");
                        }}
                        className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                          preset === c.id
                            ? "border-accent bg-accent/15 text-white"
                            : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/30"
                        }`}
                      >
                        {c.label} View
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSpin((s) => !s)}
                      className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                        spin
                          ? "border-accent bg-accent text-[#141210]"
                          : "border-white/15 bg-white/[0.04] text-white hover:border-white/40"
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      {spin ? "Stop Spin" : "Spin"}
                    </button>
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-semibold text-white/75 hover:border-white/40 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset All
                    </button>
                  </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-white/65">
                  <p className="font-semibold text-white">Tips</p>
                  <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed">
                    <li>• Scroll or pinch on the 3D canvas to zoom in on finishes.</li>
                    <li>• Drag any image file directly onto the 3D pack to wrap it live.</li>
                    <li>• Export a real <span className="font-mono text-white">.GLB</span> 3D model for Blender, Shopify AR or Spline.</li>
                    <li>• Your work auto-saves locally in this browser — no sign-in needed.</li>
                  </ul>
                </section>
              </div>
            )}
          </div>
        </aside>

        {/* ---------------- Live 3D / 2D Dieline Viewport ---------------- */}
        <main className="order-1 relative flex min-h-[420px] flex-1 flex-col bg-[#1b1917] lg:order-2 lg:min-h-0">
          {/* Viewport top overlay switch */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2 sm:inset-x-5 sm:top-4">
            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-black/55 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewMode("3d")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide transition-colors ${
                  viewMode === "3d"
                    ? "bg-[#f4efe7] text-[#141210]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <Box className="h-3.5 w-3.5" /> 3D Preview
              </button>
              <button
                type="button"
                onClick={() => setViewMode("dieline")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide transition-colors ${
                  viewMode === "dieline"
                    ? "bg-[#f4efe7] text-[#141210]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" /> 2D Dieline
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {viewMode === "3d" && (
                <button
                  type="button"
                  onClick={() => patch({ showSafeZones: !config.showSafeZones })}
                  aria-pressed={Boolean(config.showSafeZones)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md transition-colors ${
                    config.showSafeZones
                      ? "border-accent bg-accent text-[#141210]"
                      : "border-white/15 bg-black/50 text-white/80 hover:text-white"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Guides</span>
                </button>
              )}
              <span className="rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/80 backdrop-blur-md">
                {finishLabel} · {dimLabel}
              </span>
            </div>
          </div>

          {/* 3D Canvas (kept mounted so exports work seamlessly) */}
          <div
            className={`relative h-full w-full flex-1 ${viewMode === "dieline" ? "hidden" : "block"}`}
          >
            <PackStudio
              ref={studioRef}
              config={config}
              preset={preset}
              spin={spin}
              enableZoom
              onSpinStop={() => setSpin(false)}
              onArtworkDrop={handleFrontArtworkFile}
            />
            {!hasRenderUnlock && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
              >
                <span className="-rotate-[22deg] select-none whitespace-nowrap text-center font-aero text-4xl uppercase tracking-[0.28em] text-black/[0.08] drop-shadow-[0_1px_0_rgba(255,255,255,0.22)] sm:text-5xl">
                  WINGSFORSHARE · PREVIEW
                </span>
              </div>
            )}
          </div>

          {/* 2D Live Dieline Viewer */}
          {viewMode === "dieline" && (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-auto bg-[#ebe5da] px-4 pb-5 pt-16 text-[#191410] sm:px-6 sm:pt-20">
              <div className="flex min-h-0 w-full max-w-4xl flex-1 items-center justify-center overflow-auto rounded-2xl border border-black/10 bg-white p-4 shadow-2xl sm:p-6">
                <div
                  className="flex h-full w-full items-center justify-center [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:w-auto [&_svg]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: dielineSvg }}
                />
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-[#191410] shadow-sm">
                  <input
                    type="checkbox"
                    checked={includeArtInDieline}
                    onChange={(e) => setIncludeArtInDieline(e.target.checked)}
                    disabled={!config.artworkDataUrl}
                    className="h-3.5 w-3.5 accent-[#e85a2a]"
                  />
                  Overlay uploaded front artwork
                </label>
                <button
                  type="button"
                  onClick={handleExportDieline}
                  className="inline-flex items-center gap-2 rounded-full bg-[#191410] px-5 py-2 text-xs font-semibold text-[#f4efe7] hover:bg-accent hover:text-[#141210]"
                >
                  <FileCode2 className="h-3.5 w-3.5" /> Download 1:1 Dieline SVG
                </button>
              </div>
            </div>
          )}

          {/* Bottom Viewport Control Bar (3D mode) */}
          {viewMode === "3d" && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 sm:inset-x-5 sm:bottom-4">
              <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-black/55 p-1 backdrop-blur-xl">
                {CAMERA_OPTIONS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => {
                      setSpin(false);
                      setPreset(cam.id);
                    }}
                    aria-pressed={preset === cam.id}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                      preset === cam.id
                        ? "bg-[#f4efe7] text-[#141210]"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSpin((s) => !s)}
                  aria-label={spin ? "Stop spin" : "Spin pack"}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-xl transition-colors ${
                    spin
                      ? "border-accent bg-accent text-[#141210]"
                      : "border-white/15 bg-black/55 text-white hover:bg-black/75"
                  }`}
                >
                  <RotateCw
                    className={`h-4 w-4 ${spin ? "animate-spin [animation-duration:2.4s]" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSpin(false);
                    setPreset("hero");
                    studioRef.current?.resetView();
                  }}
                  aria-label="Reset camera"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-xl hover:bg-black/75"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleExportPng()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#f4efe7] px-3.5 text-[11px] font-semibold uppercase tracking-wide text-[#141210] shadow-lg transition-colors hover:bg-accent"
                >
                  <Camera className="h-3.5 w-3.5" /> PNG
                </button>
                <button
                  type="button"
                  onClick={handleExportGlb}
                  disabled={busyAction === "glb"}
                  className="hidden h-9 items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-3.5 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-xl transition-colors hover:border-accent hover:text-accent sm:inline-flex"
                >
                  <Box className="h-3.5 w-3.5" />
                  {busyAction === "glb" ? "Exporting…" : ".GLB"}
                </button>
              </div>
            </div>
          )}

          {/* Toast */}
          {toast && (
            <div
              role="status"
              className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#141210]/95 px-4 py-2 text-xs font-semibold text-white shadow-2xl backdrop-blur"
            >
              <span className="inline-flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                {toast}
              </span>
            </div>
          )}
        </main>
      </div>

      {/* ---------------- Export / Output Center Modal ---------------- */}
      {exportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExportOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#171514] p-6 text-[#f4efe7] shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  {hasBundleUnlock
                    ? "Bundle Unlocked · Watermark-free"
                    : hasRenderUnlock
                      ? "Clean Render Unlocked"
                      : "Step 4 · Preview, Pay & Download"}
                </p>
                <h2
                  id="export-title"
                  className="mt-1 font-aero text-3xl uppercase leading-none text-white"
                >
                  {hasRenderUnlock ? "Download your files" : "Like the preview? Unlock it."}
                </h2>
                <p className="mt-1.5 text-xs text-white/60">
                  {meta.name} · {dimLabel} · {finishLabel} finish
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                aria-label="Close export modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 hover:border-white/50 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Free preview option + Pay to Unlock cards */}
            {!hasBundleUnlock && (
              <div className="mt-5 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {!hasRenderUnlock && (
                    <div className="flex flex-col rounded-2xl border border-white/15 bg-white/[0.03] p-4">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Single Clean Render
                      </span>
                      <span className="mt-1 font-aero text-4xl leading-none text-white">₹99</span>
                      <span className="mt-1.5 text-[11px] leading-snug text-white/60">
                        Removes watermark on HD / 2K / 4K PNG &amp; transparent cutout.
                      </span>
                      <button
                        type="button"
                        onClick={() => startUnlockCheckout("render")}
                        className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-white/30 text-xs font-semibold text-white transition-colors hover:border-accent hover:bg-accent hover:text-[#141210]"
                      >
                        <Lock className="h-3.5 w-3.5" /> Pay ₹99 via UPI
                      </button>
                    </div>
                  )}

                  <div
                    className={`flex flex-col rounded-2xl border border-accent/60 bg-accent/10 p-4 ${
                      hasRenderUnlock ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                        Full Pack Bundle
                      </span>
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-bold uppercase text-[#141210]">
                        Best value
                      </span>
                    </div>
                    <span className="mt-1 font-aero text-4xl leading-none text-white">₹499</span>
                    <span className="mt-1.5 text-[11px] leading-snug text-white/75">
                      Unlocks clean 4K PNG, transparent cutout, 4-angle proof sheet,
                      1:1 SVG dieline, .GLB 3D model &amp; front/back print PNGs.
                    </span>
                    <button
                      type="button"
                      onClick={() => startUnlockCheckout("bundle")}
                      className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-accent text-xs font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
                    >
                      <Lock className="h-3.5 w-3.5" /> Pay ₹499 via UPI to Unlock All
                    </button>
                  </div>
                </div>

                {!hasRenderUnlock && (
                  <button
                    type="button"
                    onClick={() => handleExportPng(false, true)}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.02] text-xs font-semibold text-white/80 hover:border-white/40 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Free Watermarked Preview PNG
                  </button>
                )}
              </div>
            )}

            {/* PNG Render Settings */}
            {hasRenderUnlock && (
              <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Unlock className="h-4 w-4 text-emerald-300" /> Clean Studio Render (.PNG)
                  </h3>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-white/80">
                    <input
                      type="checkbox"
                      checked={exportTransparent}
                      onChange={(e) => setExportTransparent(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#e85a2a]"
                    />
                    Transparent background
                  </label>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {RESOLUTION_PRESETS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setResolutionId(r.id)}
                      className={`rounded-xl border px-3 py-2 text-[11px] font-semibold transition-colors ${
                        resolutionId === r.id
                          ? "border-accent bg-accent/15 text-white"
                          : "border-white/15 text-white/70 hover:border-white/35"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleExportPng(undefined, false)}
                  className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
                >
                  <Download className="h-4 w-4" />
                  Download Clean {exportTransparent ? "Cutout PNG" : "Studio PNG"}
                </button>
              </div>
            )}

            {/* Other Outputs Grid */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExportProofSheet}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <LayoutGrid className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  4-Angle Proof Sheet (.PNG)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  3/4, Front, Back &amp; Top in one 2400×1800 client presentation sheet.
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportGlb}
                disabled={busyAction === "glb"}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors disabled:opacity-60 ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Box className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  {busyAction === "glb"
                    ? "Generating 3D model…"
                    : "True 3D Model (.GLB)"}
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  Export geometry + PBR materials + textures for Blender, Spline &amp; AR.
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportDieline}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <FileCode2 className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  1:1 mm Dieline (.SVG)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  Vector cut &amp; fold template ({dielineMeta.flatWidthMm}×{dielineMeta.flatHeightMm} mm flat).
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportProjectJson}
                className="flex flex-col items-start rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition-colors hover:border-accent"
              >
                <div className="flex w-full items-center justify-between">
                  <FileJson className="h-5 w-5 text-accent" />
                  <span className="text-[9px] font-semibold uppercase text-emerald-400">Free</span>
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  Project File (.WFS.JSON)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  Save all settings, mm sizes &amp; artwork to reopen or share later.
                </span>
              </button>
            </div>

            {/* Flat print texture exports */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white/75">
                {hasBundleUnlock ? (
                  <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-white/45" />
                )}
                Flat print artwork textures:
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleExportFlat("front")}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-accent hover:text-accent"
                >
                  Front Label PNG
                </button>
                <button
                  type="button"
                  onClick={() => handleExportFlat("back")}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-accent hover:text-accent"
                >
                  Back Panel PNG
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- UPI Payment Checkout Drawer ---------------- */}
      <UpiCheckout
        open={checkoutTier !== null}
        onClose={() => setCheckoutTier(null)}
        items={checkoutItems}
        defaultName={session.name}
        onPaymentConfirm={handlePaymentConfirm}
        confirmLabel="I've paid — unlock downloads"
      />
    </div>
  );
}
