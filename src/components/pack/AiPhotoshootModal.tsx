"use client";

import { useState } from "react";
import {
  Camera,
  Check,
  Download,
  Lock,
  Sparkles,
  X,
} from "lucide-react";

interface AiPhotoshootModalProps {
  open: boolean;
  onClose: () => void;
  defaultBrand: string;
  defaultSubtitle: string;
  defaultWeight: string;
  defaultShapeLabel: string;
  isPortraitShape?: boolean;
  initialMode?: "photo" | "flat-label";
  logoDataUrl: string | null;
  onApplyTo3D?: (imageDataUrl: string) => void;
  onRequestPay?: (tier: "single" | "bundle", productSummary: string) => void;
}

const STYLE_OPTIONS = [
  { id: "modern-cream", label: "Sunlit Cream Pop", hint: "Modern bright D2C (Sunroom style)" },
  { id: "kraft-topo", label: "Crinkled Kraft Topo", hint: "Natural kraft + contour lines (Fieldwork)" },
  { id: "navy-copper", label: "Navy & Copper Foil", hint: "Luxury woodcut engraving (Night Orchard)" },
  { id: "emerald-crest", label: "Emerald Arch Crest", hint: "Heritage arched serif (Emberfolk)" },
  { id: "bold-pop", label: "Supermarket Pop", hint: "High-saturation splash & bold type" },
  { id: "clean-minimal", label: "Clean Apothecary", hint: "Ultra-minimal ivory & hairline grid" },
] as const;

const SCENE_OPTIONS = [
  { id: "cafe", label: "Warm Café Table" },
  { id: "marble", label: "Sunlit Marble" },
  { id: "wood", label: "Dark Espresso Wood" },
  { id: "kitchen", label: "Kitchen Counter" },
  { id: "white", label: "Pure White (Amazon)" },
] as const;

export function AiPhotoshootModal({
  open,
  onClose,
  defaultBrand,
  defaultSubtitle,
  defaultWeight,
  defaultShapeLabel,
  isPortraitShape = true,
  initialMode = "flat-label",
  logoDataUrl,
  onApplyTo3D,
  onRequestPay,
}: AiPhotoshootModalProps) {
  const [mode, setMode] = useState<"photo" | "flat-label">(initialMode);
  const [productType, setProductType] = useState("specialty coffee");
  const [brandName, setBrandName] = useState(defaultBrand);
  const [subtitle, setSubtitle] = useState(defaultSubtitle);
  const [notes, setNotes] = useState("Cocoa · Almond · Caramel");
  const [weight, setWeight] = useState(defaultWeight || "250 g");
  const [packShape, setPackShape] = useState(
    defaultShapeLabel.toLowerCase().includes("pouch")
      ? "flat-bottom side-gusset coffee bag"
      : defaultShapeLabel
  );
  const [styleId, setStyleId] = useState<string>("modern-cream");
  const [sceneId, setSceneId] = useState<string>("cafe");
  const [includeLogo, setIncludeLogo] = useState(Boolean(logoDataUrl));
  const [tokenOrSecret, setTokenOrSecret] = useState("");
  const [isOwnerMode, setIsOwnerMode] = useState(false);
  const [size, setSize] = useState<"1024x1024" | "1024x1536" | "1536x1024">("1024x1024");
  const [quality, setQuality] = useState<"high" | "medium">("high");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [usedModel, setUsedModel] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setMode(initialMode);
      setBrandName(defaultBrand);
      setSubtitle(defaultSubtitle);
      setWeight(defaultWeight || "250 g");
      setSize(
        initialMode === "flat-label"
          ? isPortraitShape
            ? "1024x1536"
            : "1536x1024"
          : "1024x1024"
      );
      setIncludeLogo(Boolean(logoDataUrl));
      setError(null);
    }
  }

  if (!open) return null;

  const generatePhoto = async () => {
    setError(null);
    if (!tokenOrSecret.trim()) {
      setError(
        isOwnerMode
          ? "Enter your ADMIN_SECRET to run a test generation."
          : "Enter your verified paid order token — or click Pay via UPI below (paid orders only)."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/ai-mockup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isOwnerMode
            ? { adminSecret: tokenOrSecret.trim() }
            : { token: tokenOrSecret.trim() }),
          mode,
          productType,
          brandName,
          subtitle,
          notes,
          weight,
          packShape,
          styleId,
          sceneId,
          size,
          quality,
          logoDataUrl: includeLogo ? logoDataUrl : null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        imageUrl?: string;
        model?: string;
        remaining?: number | null;
        error?: string;
      };
      if (!res.ok || !data.imageUrl) {
        setError(data.error || `Request failed (${res.status}).`);
        return;
      }
      setResultUrl(data.imageUrl);
      setUsedModel(data.model || null);
      setRemaining(typeof data.remaining === "number" ? data.remaining : null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error generating photo.");
    } finally {
      setLoading(false);
    }
  };

  const downloadResult = () => {
    if (!resultUrl) return;
    const slug = (brandName || "pack")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 28);
    const link = document.createElement("a");
    link.href = resultUrl;
    link.download = `${slug}-ai-studio-photo.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Commercial Studio Photoshoot"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#151312] text-[#f4efe7] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              <Sparkles className="h-3.5 w-3.5" /> Commercial Studio Photoshoot · Paid Only
            </p>
            <h2 className="mt-1 font-aero text-2xl uppercase leading-none text-white sm:text-3xl">
              Any Product · Real Studio Photo
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Studio Photoshoot"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[1.15fr_0.85fr]">
          {/* Form Column */}
          <div className="space-y-4 border-b border-white/10 p-5 md:border-b-0 md:border-r sm:p-6">
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-100">
              <Lock className="mr-1 inline h-3.5 w-3.5 text-amber-300" />
              <strong>Verified orders only:</strong> studio rendering runs server-side only after a
              verified paid order token (or owner <code>ADMIN_SECRET</code>).
            </div>

            {/* Mode Switch: Real 3D Print Label vs 2D Lifestyle Photo */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/15 bg-black/40 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("flat-label");
                  setSize(isPortraitShape ? "1024x1536" : "1536x1024");
                }}
                className={`rounded-xl px-3 py-2 text-left transition-colors ${
                  mode === "flat-label"
                    ? "bg-accent text-[#141210]"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <p className="text-[11px] font-bold">Flat Print Label (for 3D)</p>
                <p className={`text-[9px] ${mode === "flat-label" ? "text-[#141210]/80" : "text-white/50"}`}>
                  Wraps onto 3D pack, Dieline &amp; .GLB
                </p>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("photo");
                  setSize("1024x1024");
                }}
                className={`rounded-xl px-3 py-2 text-left transition-colors ${
                  mode === "photo"
                    ? "bg-accent text-[#141210]"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <p className="text-[11px] font-bold">Lifestyle Studio Photo</p>
                <p className={`text-[9px] ${mode === "photo" ? "text-[#141210]/80" : "text-white/50"}`}>
                  DSLR café / marble / Amazon shot
                </p>
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                  Product Type (type anything!)
                </span>
                <input
                  type="text"
                  value={productType}
                  onChange={(e) => setProductType(e.target.value)}
                  placeholder="Mango jelly, masala tea, filter coffee, dog treats, serum…"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white outline-none focus:border-accent"
                />
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {[
                    ["Specialty coffee", "flat-bottom side-gusset coffee bag"],
                    ["Masala chai tea", "matte kraft tea pouch"],
                    ["Mango fruit jelly", "clear glass jar with gold lid"],
                    ["Dark chocolate", "foil-wrapped chocolate bar"],
                    ["Face serum", "amber glass dropper bottle"],
                    ["Spicy pickles", "glass jar with printed band"],
                  ].map(([prod, shp]) => (
                    <button
                      key={prod}
                      type="button"
                      onClick={() => {
                        setProductType(prod);
                        setPackShape(shp);
                      }}
                      className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-white/70 hover:border-accent hover:text-white"
                    >
                      {prod}
                    </button>
                  ))}
                </div>
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                  Brand Name
                </span>
                <input
                  type="text"
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-accent"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                  Subtitle / Variant
                </span>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="House Roast / Alphonso"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-accent"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                  Tasting Notes / Claims
                </span>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Real fruit · Zero sugar"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-accent"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                  Net Weight / Size
                </span>
                <input
                  type="text"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="250 g / 330 ml"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-accent"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                Pack Shape
              </span>
              <input
                type="text"
                value={packShape}
                onChange={(e) => setPackShape(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-accent"
              />
            </label>

            <div>
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                Design Style
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {STYLE_OPTIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setStyleId(s.id)}
                    className={`rounded-xl border p-2 text-left transition-colors ${
                      styleId === s.id
                        ? "border-accent bg-accent/15 text-white"
                        : "border-white/10 bg-white/[0.02] text-white/75 hover:border-white/30"
                    }`}
                  >
                    <p className="text-[11px] font-semibold leading-tight">{s.label}</p>
                    <p className="mt-0.5 text-[9px] text-white/50">{s.hint}</p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                Photography Scene
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SCENE_OPTIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSceneId(s.id)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      sceneId === s.id
                        ? "border-accent bg-accent text-[#141210]"
                        : "border-white/15 text-white/75 hover:border-white/40"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                  Aspect Ratio
                </span>
                <select
                  value={size}
                  onChange={(e) =>
                    setSize(e.target.value as "1024x1024" | "1024x1536" | "1536x1024")
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-accent"
                >
                  <option value="1024x1024">1:1 Square (Amazon / IG)</option>
                  <option value="1024x1536">2:3 Portrait (Stories / Poster)</option>
                  <option value="1536x1024">3:2 Landscape (Website Banner)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                  Quality
                </span>
                <select
                  value={quality}
                  onChange={(e) => setQuality(e.target.value as "high" | "medium")}
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none focus:border-accent"
                >
                  <option value="high">High (Commercial Best)</option>
                  <option value="medium">Medium (Faster / Lower Cost)</option>
                </select>
              </label>
            </div>

            {logoDataUrl && (
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs">
                <span className="text-white/85">Include my uploaded brand logo</span>
                <input
                  type="checkbox"
                  checked={includeLogo}
                  onChange={(e) => setIncludeLogo(e.target.checked)}
                  className="h-4 w-4 accent-[#e85a2a]"
                />
              </label>
            )}
          </div>

          {/* Right Output & Gate Column */}
          <div className="flex flex-col justify-between gap-4 p-5 sm:p-6">
            <div>
              <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-black/45">
                {loading ? (
                  <div className="flex flex-col items-center gap-2 text-center text-xs text-white/75">
                    <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
                    Generating commercial studio shot…
                    <span className="text-[10px] text-white/45">~10–25 seconds</span>
                  </div>
                ) : resultUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={resultUrl}
                    alt={`Commercial studio photo for ${brandName}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col justify-between p-3 text-center">
                    <div className="grid flex-1 grid-cols-2 gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/showcase/sample-coffee.png"
                        alt="Sample coffee packshot"
                        className="h-full w-full rounded-xl object-cover"
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/showcase/sample-jelly.png"
                        alt="Sample mango jelly packshot"
                        className="h-full w-full rounded-xl object-cover"
                      />
                    </div>
                    <p className="mt-2 flex items-center justify-center gap-1.5 text-[10px] text-white/65">
                      <Camera className="h-3 w-3 text-accent" />
                      Real paid samples · Your photo appears here after payment
                    </p>
                  </div>
                )}
              </div>

              {resultUrl && (
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-emerald-300">
                      <Check className="mr-1 inline h-3 w-3" />
                      {usedModel ? "WingsForShare Studio" : "Studio Render"}
                      {remaining !== null ? ` · ${remaining} left` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={downloadResult}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-500 px-4 text-xs font-semibold text-[#0b1610] hover:bg-emerald-400"
                    >
                      <Download className="h-3.5 w-3.5" /> Download PNG
                    </button>
                  </div>
                  {mode === "flat-label" && onApplyTo3D && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyTo3D(resultUrl);
                        onClose();
                      }}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <Check className="h-3.5 w-3.5" /> Apply to 3D Pack + Dieline + .GLB
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65">
                  {isOwnerMode ? "Owner Test Secret" : "Paid Order Token"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsOwnerMode((v) => !v);
                    setError(null);
                  }}
                  className="text-[10px] font-semibold text-accent underline underline-offset-2"
                >
                  {isOwnerMode ? "Use customer token" : "Owner test mode"}
                </button>
              </div>
              <input
                type="password"
                value={tokenOrSecret}
                onChange={(e) => setTokenOrSecret(e.target.value)}
                placeholder={
                  isOwnerMode
                    ? "Enter ADMIN_SECRET from .env.local"
                    : "Paste verified token received after UPI"
                }
                className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-accent"
              />

              {error && (
                <p className="rounded-lg border border-red-400/30 bg-red-500/15 px-3 py-2 text-[11px] text-red-200">
                  {error}
                </p>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={generatePhoto}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent px-5 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#ff7442] disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {loading ? "Generating…" : "Generate Commercial Photo"}
              </button>

              {onRequestPay && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequestPay("single", `${productType} — ${brandName} (1 Studio Photo)`);
                    }}
                    className="rounded-full border border-white/20 py-2 text-[11px] font-semibold text-white/85 hover:border-accent hover:text-white"
                  >
                    Pay ₹99 · 1 Shot
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequestPay("bundle", `${productType} — ${brandName} (Full Pack + 3D)`);
                    }}
                    className="rounded-full border border-white/20 py-2 text-[11px] font-semibold text-white/85 hover:border-accent hover:text-white"
                  >
                    Pay ₹499 · Full Kit
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
