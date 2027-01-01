"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowUp,
  Barcode,
  Copy,
  Image as ImageIcon,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import {
  applyThemeToLayeredDoc,
  composeLayeredCanvas,
  createStarterLayeredDoc,
  generatePackagingDesigns,
  LAYERED_THEME_PRESETS,
  makeLayerId,
  type CanvasSide,
  type DesignLayer,
  type LayeredDesignDoc,
  type LogoLayerPlate,
} from "@/lib/pack/designLayers";
import { getLangMeta, LABEL_LANGUAGES, type LabelLang } from "@/lib/pack/languages";

const SWATCHES = [
  "#144954",
  "#042820",
  "#171412",
  "#7f1d1d",
  "#92400e",
  "#1e3a8a",
  "#d4af64",
  "#e85a2a",
  "#f7f3eb",
  "#ffffff",
];

interface Props {
  doc: LayeredDesignDoc;
  logoDataUrl: string | null;
  brandName: string;
  subtitle: string;
  weightText: string;
  labelLang: LabelLang;
  accentHex: string;
  secondaryHex: string;
  isPortrait: boolean;
  onChange: (next: LayeredDesignDoc) => void;
  onUploadLogo: (dataUrl: string) => void;
  onQuickExport?: (side: CanvasSide) => void;
}

export function LayeredCanvasEditor({
  doc,
  logoDataUrl,
  brandName,
  subtitle,
  weightText,
  labelLang,
  accentHex,
  secondaryHex,
  isPortrait,
  onChange,
  onUploadLogo,
  onQuickExport,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);

  const [side, setSide] = useState<CanvasSide>("front");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showSafe, setShowSafe] = useState(true);
  const [guides, setGuides] = useState<{ vCenter?: boolean; hCenter?: boolean }>({});
  const [history, setHistory] = useState<LayeredDesignDoc[]>([]);
  const [imgTick, setImgTick] = useState(0);

  const commitChange = (next: LayeredDesignDoc, recordUndo = true) => {
    if (recordUndo) {
      setHistory((h) => [...h.slice(-19), doc]);
    }
    onChange(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    onChange(prev);
  };

  const canvasW = isPortrait ? 1024 : 1200;
  const canvasH = isPortrait ? 1280 : 900;

  // Load clean background image
  useEffect(() => {
    let cancel = false;
    if (!doc.bgImageUrl) {
      bgImgRef.current = null;
      return;
    }
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancel) {
        bgImgRef.current = img;
        setImgTick((t) => t + 1);
      }
    };
    img.src = doc.bgImageUrl;
    return () => {
      cancel = true;
    };
  }, [doc.bgImageUrl]);

  // Load logo image
  useEffect(() => {
    let cancel = false;
    if (!logoDataUrl) {
      logoImgRef.current = null;
      return;
    }
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancel) {
        logoImgRef.current = img;
        setImgTick((t) => t + 1);
      }
    };
    img.src = logoDataUrl;
    return () => {
      cancel = true;
    };
  }, [logoDataUrl]);

  // Redraw live artboard whenever doc/selection/images change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    composeLayeredCanvas(ctx, {
      doc,
      side,
      width: canvasW,
      height: canvasH,
      bgImage: side === "front" ? bgImgRef.current : null,
      logoImage: logoImgRef.current,
      selectedId: selectedId ?? "__none__",
      showSafeZones: showSafe,
      showGuides: guides,
    });
  }, [doc, side, selectedId, showSafe, guides, imgTick, canvasW, canvasH]);

  const selected = doc.layers.find((l) => l.id === selectedId && l.side === side) ?? null;

  const updateLayer = (id: string, patch: Partial<DesignLayer>) => {
    onChange({
      ...doc,
      layers: doc.layers.map((l) => (l.id === id ? ({ ...l, ...patch } as DesignLayer) : l)),
    });
  };

  const addLayer = (el: DesignLayer) => {
    commitChange({ ...doc, enabled: true, layers: [...doc.layers, el] });
    setSelectedId(el.id);
  };

  const deleteSelected = () => {
    if (!selected) return;
    commitChange({ ...doc, layers: doc.layers.filter((l) => l.id !== selected.id) });
    setSelectedId(null);
  };

  const duplicateSelected = () => {
    if (!selected) return;
    const copy = {
      ...selected,
      id: makeLayerId(selected.type),
      x: Math.min(0.9, selected.x + 0.04),
      y: Math.min(0.92, selected.y + 0.04),
    } as DesignLayer;
    addLayer(copy);
  };

  const moveZ = (dir: 1 | -1) => {
    if (!selected) return;
    const idx = doc.layers.findIndex((l) => l.id === selected.id);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= doc.layers.length) return;
    const copy = [...doc.layers];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    onChange({ ...doc, layers: copy });
  };

  const hitTest = (nx: number, ny: number): DesignLayer | null => {
    const sideLayers = doc.layers.filter((l) => l.side === side);
    for (let i = sideLayers.length - 1; i >= 0; i--) {
      const el = sideLayers[i];
      if (el.type === "motif") continue; // background illustration should never steal text/logo clicks
      let hw = 0.14;
      let hh = 0.06;
      if (el.type === "rect") {
        hw = el.width / 2;
        hh = el.height / 2;
      } else if (el.type === "divider") {
        hw = el.width / 2;
        hh = 0.035;
      } else if (el.type === "badge") {
        hw = el.kind === "pill" ? 0.16 : 0.09;
        hh = el.kind === "pill" ? 0.045 : 0.08;
      } else if (el.type === "barcode") {
        hw = 0.2 * el.scale;
        hh = 0.085 * el.scale;
      } else if (el.type === "logo") {
        hw = 0.12 * el.scale;
        hh = 0.09 * el.scale;
      } else if (el.type === "text") {
        hw = Math.min(0.45, Math.max(0.12, el.text.length * el.fontSize * 0.00032));
        hh = Math.max(0.045, (el.fontSize / 1024) * 0.9);
      }
      if (Math.abs(nx - el.x) <= hw && Math.abs(ny - el.y) <= hh) {
        return el;
      }
    }
    return null;
  };

  const getNormCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      nx: (e.clientX - rect.left) / Math.max(1, rect.width),
      ny: (e.clientY - rect.top) / Math.max(1, rect.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { nx, ny } = getNormCoords(e);
    const hit = hitTest(nx, ny);
    if (!hit) {
      setSelectedId(null);
      return;
    }
    setSelectedId(hit.id);
    dragRef.current = { id: hit.id, startX: nx, startY: ny, origX: hit.x, origY: hit.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const { nx, ny } = getNormCoords(e);
    let nextX = Math.max(0.04, Math.min(0.96, drag.origX + (nx - drag.startX)));
    let nextY = Math.max(0.04, Math.min(0.96, drag.origY + (ny - drag.startY)));
    let vCenter = false;
    let hCenter = false;
    if (Math.abs(nextX - 0.5) < 0.022) {
      nextX = 0.5;
      vCenter = true;
    }
    if (Math.abs(nextY - 0.5) < 0.022) {
      nextY = 0.5;
      hCenter = true;
    }
    setGuides({ vCenter, hCenter });
    updateLayer(drag.id, { x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setGuides({});
  };

  const handleBgUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ ...doc, enabled: true, bgImageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onUploadLogo(reader.result);
        // Ensure a logo layer exists on the active side so it appears immediately
        const hasLogo = doc.layers.some((l) => l.side === side && l.type === "logo");
        if (!hasLogo) {
          addLayer({
            id: makeLayerId("logo"),
            side,
            type: "logo",
            x: 0.5,
            y: 0.16,
            scale: 0.95,
            plate: "white",
          });
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const sideLayers = doc.layers.filter((l) => l.side === side);
  const generatedConcepts = generatePackagingDesigns({
    brandName,
    subtitle,
    weightText,
    labelLang,
    bgImageUrl: null,
  });

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-y-auto bg-[#ece6dc] p-3 text-[#171412] lg:flex-row lg:overflow-hidden lg:p-4">
      {/* Center Drag-and-Drop Artboard */}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {/* 1-Click Packaging Design Generator Strip */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-black/10 bg-[#171412] px-3 py-2 text-white shadow-sm">
          <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ff9b75]">
            Design Generator
          </span>
          {generatedConcepts.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                commitChange(c.doc);
                setSelectedId(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:border-[#e85a2a] hover:bg-white hover:text-[#171412]"
            >
              <span
                className="h-3 w-3 shrink-0 rounded-full border border-white/30"
                style={{
                  background: `linear-gradient(135deg, ${c.swatch[0]} 33%, ${c.swatch[1]} 33% 66%, ${c.swatch[2]} 66%)`,
                }}
              />
              {c.name}
            </button>
          ))}
        </div>

        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-black/10 bg-white px-3 py-2 shadow-sm">
          <div className="flex rounded-full border border-black/15 p-0.5 text-[11px] font-bold">
            {(["front", "back"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSide(s);
                  setSelectedId(null);
                }}
                className={`rounded-full px-3 py-1 uppercase transition-colors ${
                  side === s ? "bg-[#171412] text-white" : "text-black/65 hover:text-black"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <span className="mx-1 hidden h-5 w-px bg-black/15 sm:inline-block" />

          <button
            type="button"
            onClick={() => {
              const l = getLangMeta(labelLang);
              addLayer({
                id: makeLayerId("txt"),
                side,
                type: "text",
                x: 0.5,
                y: 0.45,
                text: labelLang === "en" ? "New Text Line" : l.sampleExtraRow,
                fontSize: 38,
                color: "#f7f3eb",
                bgColor: "rgba(0,0,0,0.45)",
                fontWeight: 700,
                align: "center",
                lang: labelLang,
              });
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[#171412] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#e85a2a] hover:text-[#141210]"
          >
            <Type className="h-3 w-3" /> + Text
          </button>

          <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/20 bg-white px-2.5 py-1 text-[11px] font-semibold hover:border-[#e85a2a]">
            <Upload className="h-3 w-3" /> + Logo
            <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
          </label>

          <button
            type="button"
            onClick={() =>
              addLayer({
                id: makeLayerId("veg"),
                side,
                type: "badge",
                kind: "veg",
                x: 0.16,
                y: 0.85,
                scale: 0.9,
                color: "#15803d",
                bgColor: "#ffffff",
              })
            }
            className="rounded-full border border-emerald-700/35 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
          >
            + Veg
          </button>

          <button
            type="button"
            onClick={() =>
              addLayer({
                id: makeLayerId("seal"),
                side,
                type: "badge",
                kind: "seal",
                x: 0.8,
                y: 0.72,
                scale: 0.9,
                text: "100%\nPURE",
                color: "#171412",
                bgColor: "#d4af64",
              })
            }
            className="rounded-full border border-amber-700/35 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
          >
            + Seal
          </button>

          <button
            type="button"
            onClick={() =>
              addLayer({
                id: makeLayerId("bc"),
                side,
                type: "barcode",
                x: 0.5,
                y: 0.82,
                code: "8901234567890",
                scale: 0.95,
                color: "#141210",
              })
            }
            className="inline-flex items-center gap-1 rounded-full border border-black/20 px-2.5 py-1 text-[11px] font-semibold hover:border-[#e85a2a]"
          >
            <Barcode className="h-3 w-3" /> + Barcode
          </button>

          <button
            type="button"
            onClick={() =>
              addLayer({
                id: makeLayerId("rect"),
                side,
                type: "rect",
                x: 0.5,
                y: 0.5,
                width: 0.85,
                height: 0.16,
                color: "#f7f3eb",
                borderColor: "#d4af64",
                radius: 12,
                opacity: 0.94,
              })
            }
            className="inline-flex items-center gap-1 rounded-full border border-black/20 px-2.5 py-1 text-[11px] font-semibold hover:border-[#e85a2a]"
          >
            <Square className="h-3 w-3" /> + Banner
          </button>

          <button
            type="button"
            onClick={() =>
              addLayer({
                id: makeLayerId("div"),
                side,
                type: "divider",
                x: 0.5,
                y: 0.4,
                width: 0.45,
                thickness: 4,
                color: "#d4af64",
              })
            }
            className="inline-flex items-center gap-1 rounded-full border border-black/20 px-2.5 py-1 text-[11px] font-semibold hover:border-[#e85a2a]"
          >
            <Minus className="h-3 w-3" /> + Line
          </button>

          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={handleUndo}
              title="Undo last change"
              className="rounded-full border border-black/15 px-2.5 py-1 text-[10px] font-semibold text-black/75 hover:border-black disabled:opacity-35"
            >
              ↶ Undo
            </button>
            <button
              type="button"
              onClick={() => setShowSafe((s) => !s)}
              className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${
                showSafe ? "border-sky-600 bg-sky-50 text-sky-900" : "border-black/15 text-black/60"
              }`}
            >
              Safe Guides
            </button>
            <button
              type="button"
              title="Reset starter layout"
              onClick={() => {
                onChange(
                  createStarterLayeredDoc({
                    brandName,
                    subtitle,
                    weightText,
                    labelLang,
                    accentHex,
                    secondaryHex,
                    bgImageUrl: null,
                  }),
                );
                setSelectedId(null);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-black/15 px-2.5 py-1 text-[10px] font-semibold text-black/70 hover:border-black"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>

        {/* Interactive Canvas Stage */}
        <div className="flex min-h-[340px] flex-1 items-center justify-center overflow-auto rounded-2xl border border-black/10 bg-[#ded6c9] p-4 shadow-inner">
          <canvas
            ref={canvasRef}
            width={canvasW}
            height={canvasH}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="max-h-full w-auto max-w-full cursor-move touch-none rounded-lg shadow-2xl"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-black/65">
          <span>
            Click any item to edit · Drag to move · Auto-syncs live to <strong>3D Preview</strong> &amp; <strong>Video</strong>.
          </span>
          {onQuickExport && (
            <button
              type="button"
              onClick={() => onQuickExport(side)}
              className="rounded-full bg-[#171412] px-3.5 py-1 text-[11px] font-bold text-white hover:bg-[#e85a2a] hover:text-[#141210]"
            >
              Export Flat {side.toUpperCase()} PNG
            </button>
          )}
        </div>
      </div>

      {/* Right Layer Inspector */}
      <aside className="flex w-full shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-black/10 bg-white p-4 shadow-sm lg:w-72">
        {selected ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#d94b1e]">
                Edit {selected.type}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title="Send backward"
                  onClick={() => moveZ(-1)}
                  className="rounded-lg border border-black/15 p-1 hover:border-black"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Bring forward"
                  onClick={() => moveZ(1)}
                  className="rounded-lg border border-black/15 p-1 hover:border-black"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Duplicate"
                  onClick={duplicateSelected}
                  className="rounded-lg border border-black/15 p-1 hover:border-black"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete layer"
                  onClick={deleteSelected}
                  className="rounded-lg border border-red-300 p-1 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {selected.type === "text" && (
              <>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                    Text Content (supports multi-line)
                  </span>
                  <textarea
                    rows={2}
                    value={selected.text}
                    onChange={(e) => updateLayer(selected.id, { text: e.target.value })}
                    style={{ fontFamily: getLangMeta(selected.lang).fontFamily }}
                    className="w-full rounded-xl border border-black/15 bg-[#f7f4ef] px-3 py-2 text-xs outline-none focus:border-[#e85a2a]"
                  />
                </label>

                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                    Script / Language
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {LABEL_LANGUAGES.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() =>
                          updateLayer(selected.id, {
                            lang: l.id,
                            uppercase: l.id === "en" ? selected.uppercase : false,
                          })
                        }
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                          (selected.lang ?? "en") === l.id
                            ? "border-[#171412] bg-[#171412] text-white"
                            : "border-black/15 text-black/75"
                        }`}
                      >
                        {l.native}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="mb-1 flex justify-between text-[10px] font-bold uppercase text-black/55">
                    <span>Font Size</span>
                    <span className="font-mono">{selected.fontSize}px</span>
                  </span>
                  <input
                    type="range"
                    min={16}
                    max={140}
                    value={selected.fontSize}
                    onChange={(e) => updateLayer(selected.id, { fontSize: Number(e.target.value) })}
                    className="w-full accent-[#e85a2a]"
                  />
                </label>

                <div className="flex flex-wrap gap-1.5">
                  {(["left", "center", "right"] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => updateLayer(selected.id, { align: a })}
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${
                        (selected.align ?? "center") === a
                          ? "border-[#171412] bg-[#171412] text-white"
                          : "border-black/15"
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => updateLayer(selected.id, { uppercase: !selected.uppercase })}
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                      selected.uppercase ? "border-[#e85a2a] bg-[#e85a2a]/15" : "border-black/15"
                    }`}
                  >
                    AA
                  </button>
                  <button
                    type="button"
                    onClick={() => updateLayer(selected.id, { serif: !selected.serif })}
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                      selected.serif ? "border-[#e85a2a] bg-[#e85a2a]/15" : "border-black/15"
                    }`}
                  >
                    Serif
                  </button>
                </div>

                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                    Text Color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateLayer(selected.id, { color: hex })}
                        className="h-5 w-5 rounded-full border border-black/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                    Pill Background (Optional)
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateLayer(selected.id, { bgColor: "transparent" })}
                      className="rounded-full border border-black/20 px-2 py-0.5 text-[10px] font-semibold"
                    >
                      None
                    </button>
                    {["#f7f3eb", "#171412", "#d4af64", "#e85a2a"].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateLayer(selected.id, { bgColor: hex })}
                        className="h-5 w-5 rounded-full border border-black/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            {selected.type === "logo" && (
              <>
                <label className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#171412] text-xs font-semibold text-white hover:bg-[#e85a2a] hover:text-[#141210]">
                  <Upload className="h-3.5 w-3.5" /> {logoDataUrl ? "Replace Logo File" : "Upload Logo (PNG/SVG)"}
                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
                </label>
                <label className="block">
                  <span className="mb-1 flex justify-between text-[10px] font-bold uppercase text-black/55">
                    <span>Logo Size</span>
                    <span className="font-mono">{Math.round(selected.scale * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0.35}
                    max={2}
                    step={0.05}
                    value={selected.scale}
                    onChange={(e) => updateLayer(selected.id, { scale: Number(e.target.value) })}
                    className="w-full accent-[#e85a2a]"
                  />
                </label>
                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                    Logo Plate / Badge
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {(["none", "white", "dark", "gold"] as LogoLayerPlate[]).map((pl) => (
                      <button
                        key={pl}
                        type="button"
                        onClick={() => updateLayer(selected.id, { plate: pl })}
                        className={`rounded-lg border py-1 text-[10px] font-bold capitalize ${
                          selected.plate === pl
                            ? "border-[#171412] bg-[#171412] text-white"
                            : "border-black/15"
                        }`}
                      >
                        {pl}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {selected.type === "badge" && (
              <>
                {(selected.kind === "seal" || selected.kind === "pill") && (
                  <label className="block">
                    <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                      Badge Text
                    </span>
                    <input
                      type="text"
                      value={selected.text || ""}
                      onChange={(e) => updateLayer(selected.id, { text: e.target.value })}
                      className="w-full rounded-xl border border-black/15 bg-[#f7f4ef] px-3 py-2 text-xs"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="mb-1 flex justify-between text-[10px] font-bold uppercase text-black/55">
                    <span>Scale</span>
                    <span className="font-mono">{Math.round(selected.scale * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={1.8}
                    step={0.05}
                    value={selected.scale}
                    onChange={(e) => updateLayer(selected.id, { scale: Number(e.target.value) })}
                    className="w-full accent-[#e85a2a]"
                  />
                </label>
              </>
            )}

            {selected.type === "barcode" && (
              <>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                    Barcode Digits (EAN-13)
                  </span>
                  <input
                    type="text"
                    maxLength={13}
                    value={selected.code}
                    onChange={(e) =>
                      updateLayer(selected.id, { code: e.target.value.replace(/\D/g, "") })
                    }
                    className="w-full rounded-xl border border-black/15 bg-[#f7f4ef] px-3 py-2 font-mono text-xs"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 flex justify-between text-[10px] font-bold uppercase text-black/55">
                    <span>Size</span>
                    <span className="font-mono">{Math.round(selected.scale * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0.6}
                    max={1.6}
                    step={0.05}
                    value={selected.scale}
                    onChange={(e) => updateLayer(selected.id, { scale: Number(e.target.value) })}
                    className="w-full accent-[#e85a2a]"
                  />
                </label>
              </>
            )}

            {(selected.type === "rect" || selected.type === "divider") && (
              <>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                    Width ({Math.round(selected.width * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.02}
                    value={selected.width}
                    onChange={(e) => updateLayer(selected.id, { width: Number(e.target.value) })}
                    className="w-full accent-[#e85a2a]"
                  />
                </label>
                <div>
                  <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                    Color
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateLayer(selected.id, { color: hex })}
                        className="h-5 w-5 rounded-full border border-black/25"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="flex gap-1.5 border-t border-black/10 pt-2">
              <button
                type="button"
                onClick={() => updateLayer(selected.id, { x: 0.5 })}
                className="flex-1 rounded-full border border-black/15 py-1 text-[10px] font-bold hover:border-[#e85a2a]"
              >
                Center H
              </button>
              <button
                type="button"
                onClick={() => updateLayer(selected.id, { y: 0.5 })}
                className="flex-1 rounded-full border border-black/15 py-1 text-[10px] font-bold hover:border-[#e85a2a]"
              >
                Center V
              </button>
            </div>
            <label className="block pt-1">
              <span className="mb-1 flex justify-between text-[10px] font-bold uppercase text-black/55">
                <span>Rotate</span>
                <span className="font-mono">{selected.rotation ?? 0}°</span>
              </span>
              <input
                type="range"
                min={-45}
                max={45}
                value={selected.rotation ?? 0}
                onChange={(e) => updateLayer(selected.id, { rotation: Number(e.target.value) })}
                className="w-full accent-[#e85a2a]"
              />
            </label>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#171412]">
              <ImageIcon className="h-3.5 w-3.5 text-[#d94b1e]" /> 1-Click Color Themes
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {LAYERED_THEME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => commitChange(applyThemeToLayeredDoc(doc, preset))}
                  className="flex items-center gap-2 rounded-xl border border-black/10 bg-[#f7f4ef] px-2.5 py-1.5 text-left text-[10px] font-bold text-[#171412] hover:border-[#e85a2a]"
                >
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border border-black/15"
                    style={{
                      background: `linear-gradient(135deg, ${preset.bgColor} 55%, ${preset.gold} 100%)`,
                    }}
                  />
                  <span className="truncate">{preset.name}</span>
                </button>
              ))}
            </div>
            <div className="border-t border-black/10 pt-2">
              <span className="mb-1 block text-[10px] font-bold uppercase text-black/55">
                Custom Base Color
              </span>
              <div className="flex flex-wrap gap-1.5">
                {SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onChange({ ...doc, bgColor: hex })}
                    className="h-6 w-6 rounded-full border border-black/25"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            <label className="flex items-center justify-between text-xs font-medium">
              <span>Soft Gradient</span>
              <input
                type="checkbox"
                checked={Boolean(doc.bgGradient)}
                onChange={(e) => onChange({ ...doc, bgGradient: e.target.checked })}
                className="accent-[#e85a2a]"
              />
            </label>
            <label className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-black/20 text-xs font-semibold hover:border-[#e85a2a]">
              <Plus className="h-3.5 w-3.5" /> Upload Clean Background
              <input type="file" accept="image/*" className="hidden" onChange={handleBgUpload} />
            </label>
            {doc.bgImageUrl && (
              <>
                <label className="block">
                  <span className="mb-1 flex justify-between text-[10px] font-bold uppercase text-black/55">
                    <span>Readability Overlay</span>
                    <span className="font-mono">{Math.round((doc.bgDim ?? 0) * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={0.65}
                    step={0.05}
                    value={doc.bgDim ?? 0.18}
                    onChange={(e) => onChange({ ...doc, bgDim: Number(e.target.value) })}
                    className="w-full accent-[#e85a2a]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onChange({ ...doc, bgImageUrl: null })}
                  className="text-[11px] font-semibold text-red-600 underline"
                >
                  Remove background image
                </button>
              </>
            )}
          </div>
        )}

        {/* Layer Stack List */}
        <div className="mt-auto border-t border-black/10 pt-3">
          <p className="mb-1.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-black/55">
            <Layers className="h-3 w-3" /> {side} Layers ({sideLayers.length})
          </p>
          <div className="max-h-36 space-y-1 overflow-y-auto">
            {[...sideLayers].reverse().map((el) => (
              <button
                key={el.id}
                type="button"
                onClick={() => setSelectedId(el.id)}
                className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-left text-[11px] ${
                  selectedId === el.id
                    ? "bg-[#171412] font-semibold text-white"
                    : "bg-[#f7f4ef] text-black/75 hover:bg-black/10"
                }`}
              >
                <span className="truncate">
                  {el.type === "text"
                    ? el.text.slice(0, 22)
                    : el.type === "badge"
                      ? `Badge (${el.kind})`
                      : el.type === "logo"
                        ? "Brand Logo"
                        : el.type === "barcode"
                          ? `Barcode ${el.code}`
                          : el.type === "motif"
                            ? `Art (${el.kind})`
                            : el.type === "rect"
                              ? "Banner / Frame"
                              : "Divider Line"}
                </span>
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
