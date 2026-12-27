"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  Box,
  Check,
  Download,
  Palette,
  Plus,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import type {
  CameraPresetId,
  PackConfig,
  PackStudioHandle,
  StageId,
} from "@/lib/pack/PackStudio";
import {
  FINISH_SWATCHES,
  getTemplateMeta,
  MATERIAL_FINISHES,
  type MaterialFinishId,
  type TemplateId,
} from "@/lib/pack/industryCatalog";
import {
  DESIGN_STYLES,
  SHOWCASE_PRESETS,
  type LabelDesignStyle,
} from "@/lib/pack/designThemes";
import {
  PHOTO_ART_ASSETS,
  type PhotoArtId,
} from "@/lib/pack/photoArtAssets";
import {
  deleteDesign,
  getSession,
  listDesigns,
  resetPassword,
  saveDesign,
  signIn,
  signOut,
  signUp,
  type SavedDesign,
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
          Loading the 3D studio…
        </div>
      </div>
    ),
  },
);

const TEMPLATE_OPTIONS: { id: TemplateId; label: string }[] = [
  { id: "pouch", label: "Stand-up pouch" },
  { id: "carton", label: "Folding carton" },
  { id: "bottle", label: "Dropper bottle" },
  { id: "can", label: "Beverage can" },
  { id: "jar", label: "Glass jar" },
  { id: "tube", label: "Cosmetic tube" },
  { id: "bar", label: "Chocolate bar" },
  { id: "box", label: "Gift box" },
  { id: "tin", label: "Malt tin" },
  { id: "sachet", label: "Pillow sachet" },
  { id: "pump", label: "Pump bottle" },
  { id: "tub", label: "Protein tub" },
  { id: "hexbox", label: "Hex box" },
  { id: "mailer", label: "Mailer box" },
  { id: "bag", label: "Carry bag" },
];

const PHOTO_STYLES: Record<PhotoArtId, LabelDesignStyle> = {
  matcha: "minimal",
  espresso: "editorial",
  parfumerie: "editorial",
  coffee_pop: "colorblock",
  coffee: "editorial",
  coffee_terracotta: "colorblock",
  coffee_cobalt: "bold",
  coffee_crimson: "heritage",
  coffee_obsidian: "luxe",
  cacao: "heritage",
  malt: "bold",
  mint: "minimal",
  tonic: "colorblock",
  serum: "luxe",
  spice: "heritage",
  honey: "editorial",
};

const STYLE_OPTIONS: { id: LabelDesignStyle; name: string }[] = DESIGN_STYLES.map(
  (s) => ({ id: s.id, name: s.name }),
);

const PALETTE_OPTIONS = [
  { name: "Obsidian", primary: "#151413", secondary: "#cbb07a" },
  { name: "Eucalyptus", primary: "#2f4034", secondary: "#c4b08e" },
  { name: "Espresso", primary: "#2b1d16", secondary: "#c99a62" },
  { name: "Oxblood", primary: "#4a1c20", secondary: "#d1b078" },
  { name: "Matcha", primary: "#3f5038", secondary: "#d4c39c" },
  { name: "Midnight", primary: "#1b263b", secondary: "#c5ccd6" },
  { name: "Terracotta", primary: "#8a422b", secondary: "#e2be96" },
  { name: "Sand", primary: "#6f5942", secondary: "#e6dbc8" },
];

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

const SWATCH_LOOKUP = new Map(FINISH_SWATCHES.map((s) => [s.hex, s.name]));

const STEP_LABELS = [
  { n: "01", title: "Starting flavour", hint: "Tap to restyle the pack" },
  { n: "02", title: "Pack format", hint: "15 live 3D shapes" },
  { n: "03", title: "Your brand", hint: "Redraws on the label" },
  { n: "04", title: "Colour & finish", hint: "Palette, layout, material" },
  { n: "05", title: "Backdrop", hint: "Set the mood" },
];

function StepHeader({ index, right }: { index: number; right?: ReactNode }) {
  const step = STEP_LABELS[index];
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h3 className="flex items-center gap-2.5 text-[13px] font-semibold text-white">
        <span className="font-mono text-[11px] font-medium tracking-[0.1em] text-accent">
          {step.n}
        </span>
        <span className="uppercase tracking-[0.14em]">{step.title}</span>
      </h3>
      {right ?? (
        <span className="hidden text-[11px] text-white/65 sm:inline">{step.hint}</span>
      )}
    </div>
  );
}

const INPUT_CLASS =
  "w-full rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-sm font-medium text-white outline-none transition-colors placeholder:text-white/25 focus:border-accent focus:bg-white/[0.08] focus:ring-2 focus:ring-accent/25";

const LABEL_CLASS =
  "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65";

export interface AddedPack {
  id: string;
  name: string;
  brand: string;
  templateLabel: string;
  dimensions: string;
  finish: string;
  priceInr: number;
  config: PackConfig;
}

function initialConfig(): PackConfig {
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
  };
}

export function Configurator({
  onAddPack,
  applyRequest,
}: {
  onAddPack: (pack: AddedPack) => void;
  applyRequest?: { id: string; nonce: number } | null;
}) {
  const [config, setConfig] = useState<PackConfig>(initialConfig);
  const [preset, setPreset] = useState<CameraPresetId>("hero");
  const [spin, setSpin] = useState(false);
  const [added, setAdded] = useState(false);
  const [exported, setExported] = useState(false);
  const studioRef = useRef<PackStudioHandle>(null);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exportTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const meta = useMemo(() => getTemplateMeta(config.templateId), [config.templateId]);
  const finishLabel = useMemo(
    () =>
      MATERIAL_FINISHES.find((f) => f.id === config.finishId)?.label ?? "Matte",
    [config.finishId],
  );

  const applyPreset = (id: PhotoArtId) => {
    const art = PHOTO_ART_ASSETS.find((a) => a.id === id);
    if (!art) return;
    setConfig((prev) => ({
      templateId: art.defaultTemplateId,
      brandName: art.defaultBrand,
      subtitle: art.defaultSubtitle,
      weightText: art.defaultWeight,
      finishId: art.defaultFinish,
      designStyle: PHOTO_STYLES[id],
      accentHex: art.primaryHex,
      secondaryHex: art.accentHex,
      photoId: id,
      stage: art.defaultStage,
      logoDataUrl: prev.logoDataUrl,
    }));
    setSpin(false);
  };

  const [session, setSession] = useState<UserRecord | null>(() => getSession());
  const [saved, setSaved] = useState<SavedDesign[]>(() => {
    const user = getSession();
    return user ? listDesigns(user.email) : [];
  });
  const [authMode, setAuthMode] = useState<"signin" | "signup" | "reset">("signin");
  const [authError, setAuthError] = useState<string | null>(null);

  const saveCurrentDesign = () => {
    if (!session) return;
    const design = saveDesign(
      session.email,
      `${config.brandName || "Pack"} · ${meta.shortName}`,
      config
    );
    setSaved((prev) => [design, ...prev]);
  };

  const removeSavedDesign = (id: string) => {
    if (!session) return;
    deleteDesign(session.email, id);
    setSaved((prev) => prev.filter((d) => d.id !== id));
  };

  const signOutUser = () => {
    signOut();
    setSession(null);
  };

  const [seenNonce, setSeenNonce] = useState<number | null>(null);
  if (applyRequest && applyRequest.nonce !== seenNonce) {
    setSeenNonce(applyRequest.nonce);
    const preset = SHOWCASE_PRESETS.find((p) => p.id === applyRequest.id);
    if (preset) {
      setConfig((prev) => ({
        templateId: preset.templateId,
        brandName: preset.brand,
        subtitle: preset.subtitle,
        weightText: preset.weight,
        finishId: preset.finish,
        designStyle: preset.style,
        accentHex: preset.primaryHex,
        secondaryHex: preset.secondaryHex,
        photoId: preset.photoArtId,
        stage: preset.stage,
        logoDataUrl: prev.logoDataUrl,
      }));
      setSpin(false);
    }
  }

  const choosePalette = (primary: string, secondary: string) => {
    setConfig((prev) => ({ ...prev, accentHex: primary, secondaryHex: secondary }));
    setSpin(false);
  };

  const addToBrief = () => {
    const brand = config.brandName.trim() || meta.defaultBrand;
    onAddPack({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: `${brand} · ${meta.shortName}`,
      brand,
      templateLabel: meta.name,
      dimensions: meta.dimensionsLabel,
      finish: finishLabel,
      priceInr: meta.packPriceInr,
      config: { ...config, brandName: brand },
    });
    setAdded(true);
    if (addedTimer.current) clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setAdded(false), 2200);
  };

  const exportPng = () => {
    studioRef.current?.exportPng();
    setExported(true);
    if (exportTimer.current) clearTimeout(exportTimer.current);
    exportTimer.current = setTimeout(() => setExported(false), 2200);
  };

  const resetView = () => {
    setSpin(false);
    setPreset("hero");
    studioRef.current?.goToPreset("hero");
  };

  return (
    <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#111010] text-[#f4efe7] shadow-[0_60px_120px_-45px_rgba(20,16,12,0.85)]">
      {/* workspace title bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#151413] px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-accent" />
          </span>
          <p className="font-aero text-lg leading-none tracking-wide text-white sm:text-xl">
            LIVE 3D PACK STUDIO
          </p>
          <span className="hidden h-4 w-px bg-white/15 sm:block" />
          <span className="hidden text-[10px] font-semibold uppercase tracking-[0.22em] text-white/65 sm:block">
            Studio v3 · no sign-up
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60 md:inline">
            {meta.dimensionsLabel}
          </span>
          <span className="hidden rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80 sm:inline">
            {finishLabel} finish
          </span>
          <Link
            href="/studio"
            onClick={() => {
              try {
                window.sessionStorage.setItem("wfs.studio.handoff", JSON.stringify(config));
              } catch {
                // ignore storage quota errors
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#141210] transition-colors hover:bg-[#ff7442]"
          >
            Full Studio <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        {/* 3D viewport */}
        <div className="order-first flex flex-col lg:order-last">
          <div className="relative h-[460px] w-full sm:h-[560px] lg:h-[780px]">
            <PackStudio
              ref={studioRef}
              config={config}
              preset={preset}
              spin={spin}
              onSpinStop={() => setSpin(false)}
            />

            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/80 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                {meta.shortName}
              </span>
            </div>

            <p className="pointer-events-none absolute bottom-[4.9rem] left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full border border-white/10 bg-black/45 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/70 backdrop-blur-md sm:block">
              Drag to rotate · scroll stays with the page
            </p>

            <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-full border border-white/10 bg-black/50 p-1 backdrop-blur-xl">
                {CAMERA_OPTIONS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => {
                      setSpin(false);
                      setPreset(cam.id);
                    }}
                    aria-pressed={preset === cam.id}
                    className={`rounded-full px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      preset === cam.id
                        ? "bg-[#f4efe7] text-[#141210]"
                        : "text-white/65 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSpin((s) => !s)}
                  aria-pressed={spin}
                  aria-label={spin ? "Stop turntable spin" : "Spin the pack"}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-xl transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    spin
                      ? "border-accent bg-accent text-[#141210]"
                      : "border-white/10 bg-black/50 text-white hover:bg-black/70"
                  }`}
                >
                  <RotateCw
                    className={`h-4 w-4 ${spin ? "animate-spin [animation-duration:2.4s]" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={resetView}
                  aria-label="Reset camera view"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-xl transition-colors hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={exportPng}
                  className="flex h-10 items-center gap-2 rounded-full bg-[#f4efe7] px-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#141210] shadow-lg transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {exported ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {exported ? "Saved" : "PNG"}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-px border-t border-white/10 bg-white/10 text-center">
            <div className="bg-[#151413] px-2 py-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65">
                Format
              </p>
              <p className="mt-1 truncate text-xs font-semibold text-white">
                {meta.shortName}
              </p>
            </div>
            <div className="bg-[#151413] px-2 py-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65">
                Artwork
              </p>
              <p className="mt-1 truncate text-xs font-semibold text-white">
                {config.photoId
                  ? PHOTO_ART_ASSETS.find((p) => p.id === config.photoId)?.label
                  : "Your palette"}
              </p>
            </div>
            <div className="bg-[#151413] px-2 py-3.5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65">
                Pack render
              </p>
              <p className="mt-1 text-xs font-semibold text-accent">
                ₹{meta.packPriceInr.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>

        {/* inspector panel */}
        <div className="order-last divide-y divide-white/10 bg-[#0d0c0b] px-5 sm:px-7 lg:order-first lg:max-h-[calc(780px+4.75rem)] lg:overflow-y-auto">
          <section className="py-5">
            <StepHeader index={0} />
            <div className="grid grid-cols-4 gap-2">
              {PHOTO_ART_ASSETS.map((art) => {
                const active = config.photoId === art.id;
                return (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => applyPreset(art.id)}
                    aria-pressed={active}
                    className={`group relative overflow-hidden rounded-xl border text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      active
                        ? "border-accent ring-2 ring-accent/40"
                        : "border-white/10 hover:-translate-y-0.5 hover:border-white/30"
                    }`}
                  >
                    <span className="block aspect-[4/3] w-full overflow-hidden bg-white/5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={art.src}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </span>
                    <span className="block truncate bg-[#171514] px-2 py-1.5 text-[10px] font-semibold text-white/85 sm:text-[11px]">
                      {art.label}
                    </span>
                    {active && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[#141210]">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="py-5">
            <StepHeader index={1} />
            <div className="grid grid-cols-3 gap-1.5">
              {TEMPLATE_OPTIONS.map((tpl) => {
                const active = config.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, templateId: tpl.id }))
                    }
                    aria-pressed={active}
                    className={`truncate rounded-lg border px-2.5 py-2 text-left text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      active
                        ? "border-accent/70 bg-accent/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {tpl.label}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="py-5">
            <StepHeader index={2} />
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className={LABEL_CLASS}>Brand name</span>
                <input
                  type="text"
                  value={config.brandName}
                  maxLength={26}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, brandName: e.target.value }))
                  }
                  placeholder="e.g. Malabar Roast"
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block">
                <span className={LABEL_CLASS}>Product line</span>
                <input
                  type="text"
                  value={config.subtitle}
                  maxLength={34}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="Filter Coffee"
                  className={INPUT_CLASS}
                />
              </label>
              <label className="block">
                <span className={LABEL_CLASS}>Net weight</span>
                <input
                  type="text"
                  value={config.weightText}
                  maxLength={16}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, weightText: e.target.value }))
                  }
                  placeholder="250 g"
                  className={INPUT_CLASS}
                />
              </label>
            </div>
          </section>

          <section className="py-5">
            <StepHeader
              index={3}
              right={
                <span className="flex items-center gap-1 text-[11px] text-white/65">
                  <Palette className="h-3 w-3" /> Pick a palette
                </span>
              }
            />
            <div className="flex flex-wrap items-center gap-2.5">
              {PALETTE_OPTIONS.map((p) => {
                const active =
                  config.photoId === null &&
                  config.accentHex.toLowerCase() === p.primary.toLowerCase();
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => choosePalette(p.primary, p.secondary)}
                    aria-label={`Use ${p.name} palette`}
                    aria-pressed={active}
                    title={p.name}
                    className={`relative h-9 w-9 overflow-hidden rounded-full border-2 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      active
                        ? "scale-110 border-accent ring-2 ring-accent/30"
                        : "border-white/15"
                    }`}
                    style={{ background: p.primary }}
                  >
                    <span
                      className="absolute bottom-0 right-0 h-4 w-4 rounded-tl-full"
                      style={{ background: p.secondary }}
                    />
                  </button>
                );
              })}
              <label
                className="relative flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-white/25 bg-white/[0.04] text-white/70 transition-colors hover:border-white/60 hover:text-white"
                title="Custom colour"
              >
                <input
                  type="color"
                  aria-label="Custom brand colour"
                  value={config.accentHex}
                  onChange={(e) => {
                    const value = e.target.value;
                    setConfig((prev) => ({
                      ...prev,
                      accentHex: value,
                    }));
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <Plus className="h-4 w-4" />
              </label>
              <label
                className="relative flex h-9 cursor-pointer items-center gap-1.5 overflow-hidden rounded-full border-2 border-white/20 bg-white/[0.06] px-3 text-[11px] font-semibold text-white/80 transition-colors hover:border-white/60 hover:text-white"
                title="Upload your logo (PNG/JPG)"
              >
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  aria-label="Upload brand logo"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setConfig((prev) => ({
                        ...prev,
                        logoDataUrl: typeof reader.result === "string" ? reader.result : null,
                      }));
                    };
                    reader.readAsDataURL(file);
                    e.target.value = "";
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                {config.logoDataUrl ? "Logo ✓" : "Logo"}
              </label>
              {config.logoDataUrl && (
                <button
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, logoDataUrl: null }))}
                  className="h-9 rounded-full border border-white/15 px-3 text-[11px] font-semibold text-white/60 transition-colors hover:border-white/50 hover:text-white"
                >
                  Remove logo
                </button>
              )}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className={LABEL_CLASS}>Label layout</span>
                <select
                  value={config.designStyle}
                  disabled={config.photoId !== null}
                  onChange={(e) =>
                    setConfig((prev) => ({
                      ...prev,
                      designStyle: e.target.value as LabelDesignStyle,
                    }))
                  }
                  className={`${INPUT_CLASS} appearance-none disabled:cursor-not-allowed disabled:opacity-50 [&>option]:bg-[#171514] [&>option]:text-white`}
                >
                  {STYLE_OPTIONS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {config.photoId !== null && (
                  <span className="mt-1.5 block text-[11px] text-white/65">
                    Pick a palette above to unlock all layouts.
                  </span>
                )}
              </label>

              <div>
                <span className={LABEL_CLASS}>Material finish</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {MATERIAL_FINISHES.map((f) => {
                    const active = config.finishId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            finishId: f.id as MaterialFinishId,
                          }))
                        }
                        aria-pressed={active}
                        className={`rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                          active
                            ? "border-accent/70 bg-accent/15 text-white"
                            : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <section className="py-5">
            <StepHeader index={4} />
            <div className="grid grid-cols-4 gap-1.5">
              {STAGE_OPTIONS.map((s) => {
                const active = config.stage === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, stage: s.id }))
                    }
                    aria-pressed={active}
                    className={`flex flex-col items-center gap-2 rounded-xl border px-2 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      active
                        ? "border-accent/70 bg-accent/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-7 w-7 rounded-full border border-white/20"
                      style={{ background: s.swatch }}
                    />
                    <span className="text-[11px] font-medium">{s.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65">
                This pack render
              </p>
              <p className="font-aero text-4xl leading-none text-white">
                ₹{meta.packPriceInr.toLocaleString("en-IN")}
              </p>
              <p className="mt-1.5 text-[11px] text-white/65">
                {SWATCH_LOOKUP.get(config.accentHex.toUpperCase()) ??
                  SWATCH_LOOKUP.get(config.accentHex.toLowerCase()) ??
                  "Custom colour"}{" "}
                · {finishLabel} · {meta.shortName}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => saveCurrentDesign()}
                disabled={!session}
                title={session ? "Save this design to your account" : "Sign in to save designs"}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:border-white/70 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Save design
              </button>
              <button
                type="button"
                onClick={addToBrief}
                className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  added
                    ? "bg-[#1f7a4d] text-white"
                    : "bg-accent text-[#141210] hover:-translate-y-0.5 hover:bg-[#ff7442] hover:shadow-[0_14px_30px_-12px_rgba(232,90,42,0.9)]"
                }`}
              >
                {added ? <Check className="h-4 w-4" /> : <Box className="h-4 w-4" />}
                {added ? "Added to your brief" : "Add this pack to brief"}
              </button>
            </div>
          </div>

          <section className="mb-10 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/65">
                  {session ? `Signed in as ${session.name}` : "Your saved designs"}
                </p>
                <p className="mt-1 text-[11px] text-white/65">
                  {session
                    ? "Designs save to your account and reload any time on this device."
                    : "Create a free account below to save designs and reload them later."}
                </p>
              </div>
              {session ? (
                <button
                  type="button"
                  onClick={() => {
                    signOutUser();
                    setSaved([]);
                  }}
                  className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white/75 hover:border-white/60 hover:text-white"
                >
                  Sign out
                </button>
              ) : null}
            </div>

            {session ? (
              saved.length > 0 ? (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {saved.map((d) => (
                    <li
                      key={d.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{d.name}</p>
                        <p className="text-[11px] text-white/60">
                          {new Date(d.savedAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfig(d.config)}
                          className="rounded-full border border-white/25 px-3 py-1.5 text-[11px] font-semibold text-white/80 hover:border-white/70 hover:text-white"
                        >
                          Load
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSavedDesign(d.id)}
                          className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/55 hover:border-red-400/60 hover:text-red-300"
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-[11px] text-white/55">
                  Nothing saved yet — design a pack and press “Save design”.
                </p>
              )
            ) : (
              <form
                className="mt-4 grid gap-2.5 sm:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  const data = new FormData(form);
                  const email = String(data.get("email") ?? "").trim();
                  const name = String(data.get("name") ?? "").trim();
                  const password = String(data.get("password") ?? "");
                  const mode = String(data.get("mode") ?? "signin");
                  try {
                    const user =
                      mode === "signup"
                        ? signUp(email, name || email.split("@")[0], password)
                        : mode === "reset"
                          ? resetPassword(email, password)
                          : signIn(email, password);
                    setSession(user);
                    setSaved(listDesigns(user.email));
                  } catch (err) {
                    setAuthError(err instanceof Error ? err.message : "Sign-in failed.");
                  }
                }}
              >
                <input type="hidden" name="mode" value={authMode} />
                {authMode === "signup" && (
                  <input
                    name="name"
                    placeholder="Your name"
                    autoComplete="name"
                    className="rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2.5 text-sm text-white placeholder:text-white/40"
                  />
                )}
                <input
                  name="email"
                  type="email"
                  required
                  placeholder="Email"
                  autoComplete="email"
                  className="rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2.5 text-sm text-white placeholder:text-white/40"
                />
                <input
                  name="password"
                  type="password"
                  required
                  minLength={4}
                  placeholder={authMode === "reset" ? "New password (4+ chars)" : "Password (4+ chars)"}
                  autoComplete={authMode === "signin" ? "current-password" : "new-password"}
                  className="rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2.5 text-sm text-white placeholder:text-white/40"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-[#141210] hover:bg-[#ff7442]"
                >
                  {authMode === "signup"
                    ? "Create account"
                    : authMode === "reset"
                      ? "Reset & sign in"
                      : "Sign in"}
                </button>
                <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode(authMode === "signup" ? "signin" : "signup");
                      setAuthError(null);
                    }}
                    className="text-white/65 underline hover:text-white"
                  >
                    {authMode === "signup"
                      ? "Already have an account? Sign in"
                      : "New here? Create a free account"}
                  </button>
                  {authMode === "signin" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("reset");
                        setAuthError(null);
                      }}
                      className="text-accent underline hover:text-white"
                    >
                      Forgot password?
                    </button>
                  ) : authMode === "reset" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("signin");
                        setAuthError(null);
                      }}
                      className="text-white/65 underline hover:text-white"
                    >
                      Back to sign in
                    </button>
                  ) : null}
                </div>
                {authError && (
                  <p className="text-[11px] text-red-300 sm:col-span-2">{authError}</p>
                )}
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
