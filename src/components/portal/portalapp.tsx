"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  FileDown,
  LogOut,
  Plus,
  RotateCw,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  CameraPresetId,
  PackConfig,
  PackStudioHandle,
} from "@/lib/pack/PackStudio";
import {
  PACKAGING_CATALOG,
  MATERIAL_FINISHES,
  getTemplateMeta,
  type TemplateId,
} from "@/lib/pack/industryCatalog";
import {
  DESIGN_STYLES,
  SHOWCASE_PRESETS,
  STUDIO_PALETTES,
  type LabelDesignStyle,
} from "@/lib/pack/designThemes";
import {
  PHOTO_ART_ASSETS,
  type PhotoArtId,
} from "@/lib/pack/photoArtAssets";
import { buildDielineSvg, dielineFileName } from "@/lib/pack/dieline";
import {
  DESIGN_LIBRARY,
  type PackDesignPreset,
} from "@/lib/pack/designlibrary";
import { BrandLogo } from "@/components/brandlogo";
import {
  getSession,
  resetPassword,
  signIn,
  signOut,
  signUp,
  type UserRecord,
} from "@/lib/pack/userStore";
import {
  createRequest,
  deleteRequest,
  listRequests,
  updateRequest,
  type PortalCategoryId,
  type PortalRequest,
  type PortalStatus,
} from "@/lib/pack/portalstore";

const PackStudio = dynamic(
  () => import("@/lib/pack/PackStudio").then((m) => m.PackStudio),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#151311]">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white/75 backdrop-blur">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
          Loading the 3D preview…
        </div>
      </div>
    ),
  },
);

const CATEGORIES: {
  id: PortalCategoryId;
  label: string;
  hint: string;
  templates: TemplateId[];
}[] = [
  {
    id: "food",
    label: "Food & Spices",
    hint: "Snacks, coffee, spices, honey, chocolate",
    templates: ["pouch", "sachet", "jar", "bar", "box"],
  },
  {
    id: "beverage",
    label: "Beverages",
    hint: "Coffee, tea, juices, cold brew, tonics",
    templates: ["can", "tin", "bottle", "jar", "carton"],
  },
  {
    id: "medicine",
    label: "Medicine & Pharma",
    hint: "Tablets, syrups, supplements, balms",
    templates: ["carton", "tub", "bottle", "tube", "sachet"],
  },
  {
    id: "shampoo",
    label: "Shampoo & Personal Care",
    hint: "Shampoo, lotion, face wash, soap",
    templates: ["pump", "tube", "bottle", "jar", "carton"],
  },
  {
    id: "cosmetics",
    label: "Cosmetics & Skincare",
    hint: "Serums, creams, cosmetics",
    templates: ["bottle", "tube", "jar", "pump", "box"],
  },
  {
    id: "home",
    label: "Home & Lifestyle",
    hint: "Agarbatti, candles, home care",
    templates: ["hexbox", "box", "pouch", "sachet"],
  },
  {
    id: "other",
    label: "Something else",
    hint: "Tell us what you are packing",
    templates: ["pouch", "carton", "box", "can"],
  },
];

const STATUS_META: Record<PortalStatus, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-ink/10 text-ink/70" },
  submitted: { label: "Sent to studio", cls: "bg-amber-500/20 text-amber-900" },
  ready: { label: "Design ready", cls: "bg-emerald-600/15 text-emerald-800" },
};

const PRESET_LABELS: Record<CameraPresetId, string> = {
  hero: "3/4",
  front: "Front",
  back: "Back",
  top: "Top",
};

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

const INPUT =
  "w-full rounded-xl border border-ink/15 bg-wash px-3.5 py-2.5 text-sm font-medium text-ink outline-none transition-colors placeholder:text-ink/30 focus:border-accent focus:ring-2 focus:ring-accent/20";
const LABEL =
  "mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55";

function categoryOf(id: PortalCategoryId) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

function freshConfig(templateId: TemplateId): PackConfig {
  const meta = getTemplateMeta(templateId);
  const preset = SHOWCASE_PRESETS.find((p) => p.templateId === templateId);
  return {
    templateId,
    brandName: "",
    subtitle: "",
    weightText: meta.defaultWeight,
    finishId: preset?.finish ?? "matte",
    designStyle: preset?.style ?? "colorblock",
    accentHex: preset?.primaryHex ?? meta.defaultHex,
    secondaryHex: preset?.secondaryHex ?? "#d4a853",
    photoId: preset?.photoArtId ?? null,
    stage: preset?.stage ?? "daylight",
    logoDataUrl: null,
  };
}

function presetConfig(templateId: TemplateId): Partial<PackConfig> {
  const preset = SHOWCASE_PRESETS.find((p) => p.templateId === templateId);
  if (!preset) return { templateId };
  return {
    templateId,
    photoId: preset.photoArtId,
    designStyle: preset.style,
    finishId: preset.finish,
    accentHex: preset.primaryHex,
    secondaryHex: preset.secondaryHex,
  };
}

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function PortalApp() {
  const [session, setSession] = useState<UserRecord | null>(null);
  const [requests, setRequests] = useState<PortalRequest[]>([]);
  const [mounted, setMounted] = useState(false);
  const [draft, setDraft] = useState<PortalRequest | null>(null);

  const [authMode, setAuthMode] = useState<"signin" | "signup" | "reset">("signin");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  const [editorError, setEditorError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [preset, setPreset] = useState<CameraPresetId>("hero");
  const [spin, setSpin] = useState(false);
  const [autoExport, setAutoExport] = useState(false);
  const studioRef = useRef<PackStudioHandle>(null);

  useEffect(() => {
    const user = getSession();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSession(user);
    if (user) setRequests(listRequests(user.email));
    setMounted(true);
  }, []);

  const refresh = (email: string) => setRequests(listRequests(email));

  const handleAuth = (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const email = authEmail.trim().toLowerCase();
      const user =
        authMode === "signup"
          ? signUp(email, authName.trim() || email.split("@")[0], authPassword)
          : authMode === "reset"
            ? resetPassword(email, authPassword)
            : signIn(email, authPassword);
      setSession(user);
      setRequests(listRequests(user.email));
      setDraft(null);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not sign in. Try again.");
    }
  };

  const handleSignOut = () => {
    signOut();
    setSession(null);
    setRequests([]);
    setDraft(null);
  };

  const newRequest = () => {
    const templateId: TemplateId = "pouch";
    setDraft({
      id: "",
      createdAt: Date.now(),
      updatedAt: Date.now(),
      status: "draft",
      category: "food",
      productName: "",
      quantity: "",
      notes: "",
      config: freshConfig(templateId),
    });
    setEditorError(null);
    setFlash(null);
    setPreset("hero");
    setSpin(false);
    setAutoExport(false);
  };

  const patchDraft = (patch: Partial<PortalRequest>) =>
    setDraft((d) => (d ? { ...d, ...patch } : d));

  const patchConfig = (patch: Partial<PackConfig>) =>
    setDraft((d) => (d ? { ...d, config: { ...d.config, ...patch } } : d));

  const pickCategory = (category: PortalCategoryId) => {
    const cat = categoryOf(category);
    setDraft((d) => {
      if (!d) return d;
      const keep = cat.templates.includes(d.config.templateId);
      if (keep) return { ...d, category };
      const nextTemplate = cat.templates[0];
      return {
        ...d,
        category,
        config: { ...d.config, ...presetConfig(nextTemplate), dimensions: null },
      };
    });
  };

  const pickTemplate = (templateId: TemplateId) =>
    setDraft((d) =>
      d
        ? {
            ...d,
            config: { ...d.config, ...presetConfig(templateId), dimensions: null },
          }
        : d,
    );

  const pickArtwork = (photoId: PhotoArtId | null) => {
    if (!photoId) {
      patchConfig({ photoId: null });
      return;
    }
    const art = PHOTO_ART_ASSETS.find((a) => a.id === photoId);
    if (!art) return;
    patchConfig({
      photoId,
      designStyle: PHOTO_STYLES[photoId],
      finishId: art.defaultFinish,
      accentHex: art.primaryHex,
      secondaryHex: art.accentHex,
    });
  };

  const applyDesign = (design: PackDesignPreset) => {
    setDraft((d) => {
      if (!d) return d;
      return {
        ...d,
        category: design.category,
        productName: d.productName.trim()
          ? d.productName
          : `${design.brand} — ${design.subtitle}`,
        config: {
          ...d.config,
          templateId: design.templateId,
          brandName: design.brand,
          subtitle: design.subtitle,
          weightText: design.weight,
          finishId: design.finish,
          designStyle: design.designStyle,
          accentHex: design.accentHex,
          secondaryHex: design.secondaryHex,
          photoId: design.photoId,
          stage: design.stage,
          dimensions: null,
          artworkDataUrl: null,
        },
      };
    });
    setPreset("hero");
    setSpin(false);
    setFlash(`Applied “${design.name}” — tweak anything below.`);
  };

  const persist = (status?: PortalStatus): PortalRequest | null => {
    if (!session || !draft) return null;
    if (!draft.productName.trim()) {
      setEditorError("Add a product name so you can find this request later.");
      return null;
    }
    setEditorError(null);
    const next: PortalRequest = { ...draft, status: status ?? draft.status };
    const saved = next.id
      ? updateRequest(session.email, next)
      : createRequest(session.email, next);
    setDraft(saved);
    refresh(session.email);
    return saved;
  };

  const saveDraft = () => {
    const saved = persist();
    if (saved) setFlash("Draft saved.");
  };

  const submitRequest = () => {
    const saved = persist("submitted");
    if (saved) setFlash(`Request ${saved.id} sent to the studio. Download your studio render below.`);
  };

  const downloadRender = () => {
    if (!draft) return;
    studioRef.current?.exportPng();
    if (session && draft.id && draft.status === "submitted") {
      const saved = updateRequest(session.email, { ...draft, status: "ready" });
      setDraft(saved);
      refresh(session.email);
    }
    setFlash("Studio render downloaded.");
  };

  const openDraft = (req: PortalRequest) => {
    setDraft(req);
    setEditorError(null);
    setFlash(null);
    setPreset("hero");
    setSpin(false);
    setAutoExport(false);
  };

  const openAndDownload = (req: PortalRequest) => {
    openDraft(req);
    setAutoExport(true);
  };

  useEffect(() => {
    if (!autoExport || !draft) return;
    const t = setTimeout(() => {
      studioRef.current?.exportPng();
      setAutoExport(false);
      if (session && draft.id && draft.status === "submitted") {
        const saved = updateRequest(session.email, { ...draft, status: "ready" });
        setDraft(saved);
        refresh(session.email);
      }
      setFlash("Studio render downloaded.");
    }, 2200);
    return () => clearTimeout(t);
  }, [autoExport, draft, session]);

  const removeRequest = (id: string) => {
    if (!session) return;
    if (!window.confirm("Delete this packaging request?")) return;
    deleteRequest(session.email, id);
    refresh(session.email);
    if (draft && draft.id === id) setDraft(null);
  };

  const onLogoFile = (file: File | null) => {
    if (!file) return;
    if (file.size > 2.5 * 1024 * 1024) {
      setEditorError("Logo file is over 2.5 MB — please use a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patchConfig({ logoDataUrl: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const onArtworkFile = (file: File | null) => {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setEditorError("Artwork file is over 6 MB — export a smaller PNG or JPG.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patchConfig({ artworkDataUrl: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const downloadDieline = () => {
    if (!draft) return;
    const m = getTemplateMeta(draft.config.templateId);
    const dims = draft.config.dimensions ?? {
      widthMm: m.widthMm,
      heightMm: m.heightMm,
      depthMm: m.depthMm,
    };
    const svg = buildDielineSvg(draft.config.templateId, dims);
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = dielineFileName(draft.config.templateId, dims);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    setFlash("Dieline SVG downloaded.");
  };

  const meta = useMemo(
    () => (draft ? getTemplateMeta(draft.config.templateId) : null),
    [draft],
  );

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-wash text-sm text-ink/60">
        Loading the client portal…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-wash text-ink">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-wash/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="WingsForShare 3D studio">
            <BrandLogo />
            <span className="ml-1 hidden rounded-full border border-ink/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/60 md:inline">
              Client portal
            </span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-ink/60 md:flex" aria-label="Portal">
            <Link href="/" className="transition-colors hover:text-ink">
              Home
            </Link>
            <Link href="/studio" className="font-semibold text-accent-strong transition-colors hover:text-ink">
              Full 3D Studio
            </Link>
            <Link href="/services/3d-packaging-design" className="transition-colors hover:text-ink">
              Service page
            </Link>
            <Link href="/pricing" className="transition-colors hover:text-ink">
              Pricing
            </Link>
            <Link href="/portal" className="text-ink">
              Client portal
            </Link>
            <a
              href="https://www.wingsforshare.com"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-ink"
            >
              wingsforshare.com ↗
            </a>
          </nav>
          <div className="flex items-center gap-2">
            {session && (
              <>
                <span className="hidden max-w-[220px] truncate rounded-full border border-ink/15 px-3 py-1.5 text-xs font-semibold text-ink/70 sm:inline">
                  {session.name || session.email}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-ink/15 px-3.5 text-sm font-semibold transition-colors hover:border-ink/45"
                >
                  <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign out</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {!session ? (
        <main className="mx-auto flex max-w-[1400px] items-center px-5 py-12 sm:px-8 lg:min-h-[calc(100vh-4rem)]">
          <div className="grid w-full gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/55">
                WingsForShare · Client portal
              </p>
              <h1 className="mt-4 font-aero text-[clamp(2.6rem,7vw,5rem)] uppercase leading-[0.92]">
                Your pack.
                <br />
                In 3D.
                <br />
                <span className="text-accent-strong">Your call.</span>
              </h1>
              <p className="mt-5 max-w-[48ch] text-base leading-relaxed text-ink/70">
                Sign in to tell us what you need — a pouch, carton, bottle, can or jar for food,
                beverages, medicine or personal care. Update it whenever you like and take the 3D
                render with you.
              </p>
              <ul className="mt-6 space-y-2 text-sm text-ink/70">
                {[
                  "Create a request and watch the pack in live 3D",
                  "Change pack format, label, colours or finish any time",
                  "Send it to the studio and download your render",
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-strong" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <form
              onSubmit={handleAuth}
              className="rounded-3xl border border-ink/10 bg-white p-6 shadow-xl sm:p-8"
            >
              <div className="flex rounded-full border border-ink/10 bg-wash p-1 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthError(null);
                  }}
                  className={`flex-1 rounded-full py-2 transition-colors ${
                    authMode === "signin" ? "bg-ink text-wash" : "text-ink/60"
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
                    authMode === "signup" ? "bg-ink text-wash" : "text-ink/60"
                  }`}
                >
                  Create account
                </button>
              </div>

              <div className="mt-6 space-y-4">
                {authMode === "signup" && (
                  <div>
                    <label className={LABEL} htmlFor="portal-name">
                      Your name
                    </label>
                    <input
                      id="portal-name"
                      className={INPUT}
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Anita Sharma"
                      autoComplete="name"
                    />
                  </div>
                )}
                <div>
                  <label className={LABEL} htmlFor="portal-email">
                    Email
                  </label>
                  <input
                    id="portal-email"
                    className={INPUT}
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@brand.com"
                    autoComplete="email"
                  />
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55" htmlFor="portal-password">
                      {authMode === "reset" ? "New password" : "Password"}
                    </label>
                    {authMode === "signin" && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode("reset");
                          setAuthError(null);
                        }}
                        className="text-[11px] font-semibold text-accent-strong underline underline-offset-2 hover:text-ink"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <input
                    id="portal-password"
                    className={INPUT}
                    type="password"
                    required
                    minLength={4}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={authMode === "signin" ? "current-password" : "new-password"}
                  />
                </div>
                {authError && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-[15px] font-semibold text-ink transition-colors hover:bg-ink hover:text-wash"
                >
                  {authMode === "signup"
                    ? "Create account"
                    : authMode === "reset"
                      ? "Reset password & sign in"
                      : "Sign in"}
                  <ArrowRight className="h-4 w-4" />
                </button>
                {authMode === "reset" && (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode("signin");
                      setAuthError(null);
                    }}
                    className="w-full text-center text-xs font-semibold text-ink/65 underline underline-offset-2 hover:text-ink"
                  >
                    Back to sign in
                  </button>
                )}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-ink/50">
                Accounts and requests are kept in this browser for this demo. Your pack designs are
                not uploaded anywhere.
              </p>
            </form>
          </div>
        </main>
      ) : draft ? (
        <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => {
                setDraft(null);
                setFlash(null);
                setEditorError(null);
              }}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-ink/15 px-4 text-sm font-semibold transition-colors hover:border-ink/45"
            >
              <ArrowLeft className="h-4 w-4" /> All requests
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                  STATUS_META[draft.status].cls
                }`}
              >
                {STATUS_META[draft.status].label}
              </span>
              {draft.id && (
                <span className="font-mono text-xs text-ink/45">{draft.id}</span>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/55">
                Packaging request
              </p>
              <input
                aria-label="Product name"
                value={draft.productName}
                onChange={(e) => patchDraft({ productName: e.target.value })}
                placeholder="What is this pack for? e.g. Filter Coffee 250 g"
                className="mt-2 w-full border-b-2 border-ink/15 bg-transparent pb-2 font-aero text-[clamp(1.9rem,4.5vw,3.4rem)] uppercase leading-[0.95] outline-none transition-colors placeholder:text-ink/25 focus:border-accent"
              />
            </div>
          </div>

          {flash && (
            <div
              role="status"
              className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-600/20 bg-emerald-600/10 px-4 py-3 text-sm font-medium text-emerald-900"
            >
              <Check className="h-4 w-4" /> {flash}
            </div>
          )}
          {editorError && (
            <p role="alert" className="mt-5 text-sm font-medium text-destructive">
              {editorError}
            </p>
          )}

          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.04fr]">
            {/* ------------- form column ------------- */}
            <div className="space-y-5">
              <section className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em]">
                  <span className="mr-2 font-mono text-[11px] text-accent-strong">00</span>
                  Design library
                </h2>
                <p className="mt-1 text-[11px] text-ink/55">
                  {DESIGN_LIBRARY.length} finished looks — one click sets the pack, artwork, palette, finish and backdrop.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {DESIGN_LIBRARY.map((design) => {
                    const active =
                      draft.config.templateId === design.templateId &&
                      draft.config.photoId === design.photoId &&
                      draft.config.accentHex.toLowerCase() === design.accentHex.toLowerCase() &&
                      draft.config.brandName === design.brand;
                    return (
                      <button
                        key={design.id}
                        type="button"
                        onClick={() => applyDesign(design)}
                        aria-pressed={active}
                        className={`rounded-2xl border px-3 py-2 text-left transition-colors ${
                          active
                            ? "border-ink bg-ink text-wash"
                            : "border-ink/10 bg-wash hover:border-ink/30"
                        }`}
                      >
                        <span className="block text-[12px] font-semibold leading-tight">
                          {design.name}
                        </span>
                        <span className="block text-[10px] opacity-70">{design.subtitle}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em]">
                  <span className="mr-2 font-mono text-[11px] text-accent-strong">01</span>
                  What are you packing?
                </h2>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {CATEGORIES.map((c) => {
                    const active = draft.category === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => pickCategory(c.id)}
                        aria-pressed={active}
                        className={`rounded-2xl border px-4 py-3 text-left transition-colors ${
                          active
                            ? "border-accent bg-accent/10"
                            : "border-ink/10 bg-wash hover:border-ink/30"
                        }`}
                      >
                        <span className="block text-sm font-semibold">{c.label}</span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-ink/55">
                          {c.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em]">
                  <span className="mr-2 font-mono text-[11px] text-accent-strong">02</span>
                  Pack format
                </h2>
                <p className="mt-1 text-[11px] text-ink/55">
                  Suggested formats for {categoryOf(draft.category).label.toLowerCase()} come first.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {[...PACKAGING_CATALOG]
                    .sort(
                      (a, b) =>
                        Number(categoryOf(draft.category).templates.includes(b.id)) -
                        Number(categoryOf(draft.category).templates.includes(a.id)),
                    )
                    .map((t) => {
                      const active = draft.config.templateId === t.id;
                      const suggested = categoryOf(draft.category).templates.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => pickTemplate(t.id)}
                          aria-pressed={active}
                          className={`relative rounded-2xl border px-3 py-2.5 text-left text-[13px] font-semibold leading-tight transition-colors ${
                            active
                              ? "border-ink bg-ink text-wash"
                              : "border-ink/10 bg-wash hover:border-ink/30"
                          }`}
                        >
                          {t.shortName}
                          {suggested && (
                            <span
                              className={`absolute right-2 top-2 h-1.5 w-1.5 rounded-full ${
                                active ? "bg-accent" : "bg-accent-strong"
                              }`}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                </div>

                <div className="mt-4 border-t border-ink/10 pt-4">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink/55">
                      Size (mm)
                    </p>
                    <button
                      type="button"
                      onClick={() => patchConfig({ dimensions: null })}
                      className="text-[11px] font-semibold text-ink/55 underline underline-offset-2 hover:text-ink"
                    >
                      Reset to standard
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(
                      [
                        ["widthMm", "Width"],
                        ["heightMm", "Height"],
                        ["depthMm", "Depth"],
                      ] as const
                    ).map(([key, labelText]) => (
                      <div key={key}>
                        <label
                          htmlFor={`dim-${key}`}
                          className="mb-1 block text-[10px] uppercase tracking-wide text-ink/50"
                        >
                          {labelText}
                        </label>
                        <input
                          id={`dim-${key}`}
                          type="number"
                          min={10}
                          max={600}
                          className={INPUT}
                          value={draft.config.dimensions?.[key] ?? meta?.[key] ?? 0}
                          onChange={(e) => {
                            const fallback = meta ?? {
                              widthMm: 160,
                              heightMm: 230,
                              depthMm: 80,
                            };
                            const base = draft.config.dimensions ?? {
                              widthMm: fallback.widthMm,
                              heightMm: fallback.heightMm,
                              depthMm: fallback.depthMm,
                            };
                            const next = Math.max(
                              10,
                              Math.min(600, Number(e.target.value) || base[key]),
                            );
                            patchConfig({ dimensions: { ...base, [key]: next } });
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em]">
                  <span className="mr-2 font-mono text-[11px] text-accent-strong">03</span>
                  Brand on the pack
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={LABEL} htmlFor="pf-brand">
                      Brand name
                    </label>
                    <input
                      id="pf-brand"
                      className={INPUT}
                      value={draft.config.brandName}
                      onChange={(e) => patchConfig({ brandName: e.target.value })}
                      placeholder={meta?.defaultBrand}
                    />
                  </div>
                  <div>
                    <label className={LABEL} htmlFor="pf-sub">
                      Product line
                    </label>
                    <input
                      id="pf-sub"
                      className={INPUT}
                      value={draft.config.subtitle}
                      onChange={(e) => patchConfig({ subtitle: e.target.value })}
                      placeholder={meta?.defaultSubtitle}
                    />
                  </div>
                  <div>
                    <label className={LABEL} htmlFor="pf-weight">
                      Net weight / volume
                    </label>
                    <input
                      id="pf-weight"
                      className={INPUT}
                      value={draft.config.weightText}
                      onChange={(e) => patchConfig({ weightText: e.target.value })}
                      placeholder={meta?.defaultWeight}
                    />
                  </div>
                  <div>
                    <label className={LABEL} htmlFor="pf-qty">
                      Quantity needed
                    </label>
                    <input
                      id="pf-qty"
                      className={INPUT}
                      value={draft.quantity}
                      onChange={(e) => patchDraft({ quantity: e.target.value })}
                      placeholder="e.g. 5,000 pouches"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em]">
                  <span className="mr-2 font-mono text-[11px] text-accent-strong">04</span>
                  Artwork, colour &amp; finish
                </h2>

                <p className={`${LABEL} mt-4`}>Label artwork</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => pickArtwork(null)}
                    aria-pressed={draft.config.photoId === null}
                    className={`rounded-2xl border px-3 py-2 text-left text-[12px] font-semibold leading-tight transition-colors ${
                      draft.config.photoId === null
                        ? "border-ink bg-ink text-wash"
                        : "border-ink/10 bg-wash hover:border-ink/30"
                    }`}
                  >
                    Graphic label
                    <span className="block text-[10px] font-normal opacity-70">No photo · layout style</span>
                  </button>
                  {PHOTO_ART_ASSETS.map((a) => {
                    const active = draft.config.photoId === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => pickArtwork(a.id)}
                        aria-pressed={active}
                        className={`rounded-2xl border px-3 py-2 text-left text-[12px] font-semibold leading-tight transition-colors ${
                          active
                            ? "border-ink bg-ink text-wash"
                            : "border-ink/10 bg-wash hover:border-ink/30"
                        }`}
                      >
                        {a.label}
                        <span className="block text-[10px] font-normal opacity-70">Photo artwork</span>
                      </button>
                    );
                  })}
                </div>

                <p className={`${LABEL} mt-4`}>Palette</p>
                <div className="flex flex-wrap gap-2">
                  {STUDIO_PALETTES.map((p) => {
                    const active = draft.config.accentHex.toLowerCase() === p.primary.toLowerCase();
                    return (
                      <button
                        key={p.id}
                        type="button"
                        title={p.name}
                        aria-pressed={active}
                        onClick={() =>
                          patchConfig({ accentHex: p.primary, secondaryHex: p.secondary })
                        }
                        className={`flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                          active ? "border-ink bg-ink text-wash" : "border-ink/15 hover:border-ink/40"
                        }`}
                      >
                        <span
                          className="h-4 w-4 rounded-full"
                          style={{
                            background: `linear-gradient(135deg, ${p.primary} 50%, ${p.secondary} 50%)`,
                          }}
                        />
                        {p.name}
                      </button>
                    );
                  })}
                </div>

                <p className={`${LABEL} mt-5`}>
                  Label layout <span className="font-normal normal-case tracking-normal text-ink/40">(used with graphic labels)</span>
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {DESIGN_STYLES.map((s) => {
                    const active = draft.config.designStyle === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => patchConfig({ designStyle: s.id })}
                        aria-pressed={active}
                        className={`rounded-2xl border px-3 py-2 text-left transition-colors ${
                          active ? "border-accent bg-accent/10" : "border-ink/10 bg-wash hover:border-ink/30"
                        }`}
                      >
                        <span className="block text-[12px] font-semibold">{s.name}</span>
                        <span className="block text-[10px] text-ink/50">{s.vibe}</span>
                      </button>
                    );
                  })}
                </div>

                <p className={`${LABEL} mt-5`}>Material finish</p>
                <div className="flex flex-wrap gap-2">
                  {MATERIAL_FINISHES.map((f) => {
                    const active = draft.config.finishId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => patchConfig({ finishId: f.id })}
                        aria-pressed={active}
                        className={`rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wide transition-colors ${
                          active ? "border-ink bg-ink text-wash" : "border-ink/15 hover:border-ink/40"
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                <p className={`${LABEL} mt-5`}>Your logo (optional)</p>
                <p className="mb-3 text-[11px] leading-snug text-ink/50">
                  PNG with a transparent background works best. Your logo is placed at the top of the label — it never covers the artwork.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-dashed border-ink/30 px-4 text-sm font-semibold transition-colors hover:border-ink/60">
                    <Upload className="h-4 w-4" />
                    {draft.config.logoDataUrl ? "Replace logo" : "Upload logo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="sr-only"
                      onChange={(e) => onLogoFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  {draft.config.logoDataUrl && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={draft.config.logoDataUrl}
                        alt="Uploaded logo preview"
                        className="h-11 w-11 rounded-lg border border-ink/10 bg-white object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => patchConfig({ logoDataUrl: null })}
                        className="text-xs font-semibold text-ink/60 underline underline-offset-2 hover:text-ink"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>

                <p className={`${LABEL} mt-5`}>Or upload your finished label artwork</p>
                <p className="mb-3 text-[11px] leading-snug text-ink/50">
                  A complete front-label design (PNG / JPG) replaces the generated label — like Photoshop smart-object mockups. Match the dieline proportions for best results.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-dashed border-ink/30 px-4 text-sm font-semibold transition-colors hover:border-ink/60">
                    <Upload className="h-4 w-4" />
                    {draft.config.artworkDataUrl ? "Replace artwork" : "Upload artwork"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => onArtworkFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                  {draft.config.artworkDataUrl && (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={draft.config.artworkDataUrl}
                        alt="Uploaded label artwork preview"
                        className="h-11 w-16 rounded-lg border border-ink/10 bg-white object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => patchConfig({ artworkDataUrl: null })}
                        className="text-xs font-semibold text-ink/60 underline underline-offset-2 hover:text-ink"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>

                <p className={`${LABEL} mt-5`}>Backdrop</p>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["daylight", "Daylight"],
                      ["warm", "Warm"],
                      ["podium", "Podium"],
                      ["dark", "Dark"],
                    ] as const
                  ).map(([id, name]) => {
                    const active = draft.config.stage === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => patchConfig({ stage: id })}
                        aria-pressed={active}
                        className={`rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wide transition-colors ${
                          active ? "border-ink bg-ink text-wash" : "border-ink/15 hover:border-ink/40"
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
                <h2 className="text-[13px] font-semibold uppercase tracking-[0.14em]">
                  <span className="mr-2 font-mono text-[11px] text-accent-strong">05</span>
                  Notes for the studio
                </h2>
                <label className="sr-only" htmlFor="pf-notes">
                  Notes
                </label>
                <textarea
                  id="pf-notes"
                  rows={3}
                  value={draft.notes}
                  onChange={(e) => patchDraft({ notes: e.target.value })}
                  placeholder="Anything we should know — print method, deadlines, reference packs, sizes…"
                  className={`${INPUT} mt-4 resize-y`}
                />
              </section>

              <div className="flex flex-wrap items-center gap-2 pb-6">
                <button
                  type="button"
                  onClick={submitRequest}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-ink hover:text-wash"
                >
                  Submit request <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={saveDraft}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold transition-colors hover:border-ink/45"
                >
                  Save draft
                </button>
                <button
                  type="button"
                  onClick={downloadRender}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold transition-colors hover:border-ink/45"
                >
                  <Download className="h-4 w-4" /> Download render
                </button>
                <button
                  type="button"
                  onClick={downloadDieline}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ink/15 px-5 text-sm font-semibold transition-colors hover:border-ink/45"
                >
                  <FileDown className="h-4 w-4" /> Dieline SVG
                </button>
              </div>
            </div>

            {/* ------------- 3D column ------------- */}
            <aside className="order-first lg:order-none lg:sticky lg:top-24 lg:h-fit">
              <div className="overflow-hidden rounded-3xl border border-ink/10 bg-ink text-wash shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-wash/60">
                    Live 3D preview
                  </span>
                  <div className="flex items-center gap-1">
                    {(["hero", "front", "back", "top"] as CameraPresetId[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPreset(p)}
                        aria-pressed={preset === p}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide transition-colors ${
                          preset === p ? "bg-wash text-ink" : "text-wash/60 hover:text-wash"
                        }`}
                      >
                        {PRESET_LABELS[p]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative mx-4 mt-3 h-[360px] overflow-hidden rounded-2xl sm:h-[440px]">
                  <PackStudio
                    ref={studioRef}
                    config={draft.config}
                    preset={preset}
                    spin={spin}
                    onSpinStop={() => setSpin(false)}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-4">
                  <button
                    type="button"
                    onClick={() => setSpin((v) => !v)}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-wash/20 px-4 text-sm font-semibold text-wash transition-colors hover:border-wash/50"
                  >
                    <RotateCw className="h-4 w-4" /> {spin ? "Stop spin" : "Spin pack"}
                  </button>
                  <button
                    type="button"
                    onClick={downloadRender}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-ink transition-colors hover:bg-wash"
                  >
                    <Download className="h-4 w-4" /> Download PNG
                  </button>
                </div>
              </div>
              <div className="mt-3 flex items-start justify-between gap-4 text-xs text-ink/50">
                <p>
                  Drag the pack to rotate. Every change on the left redraws this 3D pack live.
                </p>
                {meta && <p className="shrink-0 text-right">{meta.dimensionsLabel}</p>}
              </div>
            </aside>
          </div>
        </main>
      ) : (
        <main className="mx-auto max-w-[1400px] px-5 py-12 sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/55">
                Client portal · {session.name || session.email}
              </p>
              <h1 className="mt-3 font-aero text-[clamp(2.4rem,5.6vw,4.4rem)] uppercase leading-[0.92]">
                Your packaging requests.
              </h1>
              <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
                Say what you need — a pouch, carton, bottle, can or jar for food, beverages,
                medicine or personal care. Watch it in 3D, update it any time, and take the render
                to your printer.
              </p>
            </div>
            <button
              type="button"
              onClick={newRequest}
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-wash transition-colors hover:bg-accent hover:text-ink"
            >
              <Plus className="h-4 w-4" /> New packaging request
            </button>
          </div>

          <div className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { label: "All requests", value: requests.length },
              {
                label: "Drafts",
                value: requests.filter((r) => r.status === "draft").length,
              },
              {
                label: "With studio",
                value: requests.filter((r) => r.status === "submitted").length,
              },
              {
                label: "Design ready",
                value: requests.filter((r) => r.status === "ready").length,
              },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl border border-ink/10 bg-white px-4 py-3.5"
              >
                <p className="font-aero text-4xl leading-none">{s.value}</p>
                <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/50">
                  {s.label}
                </p>
              </div>
            ))}
          </div>

          {requests.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-ink/25 bg-white/60 px-6 py-16 text-center">
              <h2 className="font-aero text-3xl uppercase">No requests yet.</h2>
              <p className="mx-auto mt-3 max-w-[46ch] text-sm leading-relaxed text-ink/65">
                Start with what you are packing — food, beverages, medicine or shampoo — pick a
                pack format and see it in 3D straight away.
              </p>
              <button
                type="button"
                onClick={newRequest}
                className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-ink hover:text-wash"
              >
                <Plus className="h-4 w-4" /> Start your first request
              </button>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 lg:grid-cols-2">
              {requests.map((r) => {
                const tmeta = getTemplateMeta(r.config.templateId);
                return (
                  <article
                    key={r.id}
                    className="flex flex-col rounded-3xl border border-ink/10 bg-white p-5 shadow-sm sm:p-6"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] tracking-wide text-ink/45">{r.id}</p>
                        <h2 className="mt-1 truncate font-aero text-2xl uppercase leading-none">
                          {r.productName || "Untitled request"}
                        </h2>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                          STATUS_META[r.status].cls
                        }`}
                      >
                        {STATUS_META[r.status].label}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-ink/70">
                      {categoryOf(r.category).label} · {tmeta.shortName} ·{" "}
                      {r.config.brandName || tmeta.defaultBrand} · {r.config.weightText}
                    </p>
                    <p className="mt-1 text-xs text-ink/45">
                      Updated {formatDate(r.updatedAt)}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openDraft(r)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-wash transition-colors hover:bg-accent hover:text-ink"
                      >
                        Open &amp; update <ArrowRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openAndDownload(r)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-ink/15 px-4 text-sm font-semibold transition-colors hover:border-ink/45"
                      >
                        <Download className="h-4 w-4" /> Render
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRequest(r.id)}
                        aria-label={`Delete request ${r.id}`}
                        className="ml-auto flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-ink/55 transition-colors hover:border-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <div className="mt-12 rounded-3xl bg-ink p-6 text-wash sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-wash/55">
                  Need print-ready files?
                </p>
                <h2 className="mt-2 font-aero text-[clamp(1.9rem,3.6vw,2.8rem)] uppercase leading-[0.95]">
                  We turn the render into a dieline.
                </h2>
              </div>
              <Link
                href="/services/3d-packaging-design"
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-wash"
              >
                See the service <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}

