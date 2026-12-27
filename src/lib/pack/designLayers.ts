import { getLangMeta, type LabelLang } from "./languages";

export type CanvasSide = "front" | "back";
export type LogoLayerPlate = "none" | "white" | "dark" | "gold";
export type BadgeKind = "veg" | "nonveg" | "seal" | "pill";

export interface BaseLayer {
  id: string;
  side: CanvasSide;
  x: number; // 0..1 normalized horizontal center
  y: number; // 0..1 normalized vertical center
  rotation?: number; // degrees
}

export interface TextLayer extends BaseLayer {
  type: "text";
  text: string;
  fontSize: number; // px on 1024px reference width
  color: string;
  bgColor?: string;
  fontWeight?: 400 | 600 | 700 | 900;
  align?: "left" | "center" | "right";
  lang?: LabelLang;
  uppercase?: boolean;
  letterSpacing?: number;
  serif?: boolean;
}

export interface LogoLayer extends BaseLayer {
  type: "logo";
  scale: number; // 0.3..2.0
  plate: LogoLayerPlate;
}

export interface BadgeLayer extends BaseLayer {
  type: "badge";
  kind: BadgeKind;
  scale: number; // 0.4..2.0
  text?: string;
  color: string;
  bgColor: string;
}

export interface BarcodeLayer extends BaseLayer {
  type: "barcode";
  code: string;
  scale: number; // 0.5..1.8
  color: string;
}

export interface DividerLayer extends BaseLayer {
  type: "divider";
  width: number; // 0.08..0.95 of canvas width
  thickness: number; // px on 1024 reference
  color: string;
}

export interface RectLayer extends BaseLayer {
  type: "rect";
  width: number; // 0.08..1.0
  height: number; // 0.04..1.0
  color: string;
  borderColor?: string;
  radius?: number; // px on 1024 ref
  opacity?: number; // 0.05..1
}

export type DesignLayer =
  | TextLayer
  | LogoLayer
  | BadgeLayer
  | BarcodeLayer
  | DividerLayer
  | RectLayer;

export interface LayeredDesignDoc {
  enabled: boolean;
  bgColor: string;
  bgColor2?: string;
  bgGradient?: boolean;
  bgImageUrl?: string | null;
  bgDim?: number; // 0..0.65 overlay for readability
  layers: DesignLayer[];
}

export interface LayeredThemePreset {
  id: string;
  name: string;
  bgColor: string;
  bgColor2: string;
  gold: string;
  bannerBg: string;
  titleColor: string;
  subtitleColor: string;
}

export const LAYERED_THEME_PRESETS: LayeredThemePreset[] = [
  {
    id: "peacock-gold",
    name: "Peacock Gold",
    bgColor: "#144954",
    bgColor2: "#0a272f",
    gold: "#d4af64",
    bannerBg: "#f7f3eb",
    titleColor: "#f7f3eb",
    subtitleColor: "#144954",
  },
  {
    id: "emerald-chai",
    name: "Emerald Chai",
    bgColor: "#0b4232",
    bgColor2: "#04241b",
    gold: "#e0bd6c",
    bannerBg: "#faf6ec",
    titleColor: "#faf6ec",
    subtitleColor: "#0b4232",
  },
  {
    id: "royal-spice",
    name: "Royal Maroon",
    bgColor: "#6e1d26",
    bgColor2: "#3b0d13",
    gold: "#f2c14e",
    bannerBg: "#fff8eb",
    titleColor: "#fff8eb",
    subtitleColor: "#6e1d26",
  },
  {
    id: "noir-copper",
    name: "Noir Copper",
    bgColor: "#1e2430",
    bgColor2: "#0d1017",
    gold: "#d99b66",
    bannerBg: "#f5efe6",
    titleColor: "#f5efe6",
    subtitleColor: "#1e2430",
  },
  {
    id: "cobalt-pop",
    name: "Cobalt Pop",
    bgColor: "#1d4ed8",
    bgColor2: "#1e3a8a",
    gold: "#facc15",
    bannerBg: "#ffffff",
    titleColor: "#ffffff",
    subtitleColor: "#1e3a8a",
  },
];

export function applyThemeToLayeredDoc(
  doc: LayeredDesignDoc,
  preset: LayeredThemePreset,
): LayeredDesignDoc {
  return {
    ...doc,
    bgColor: preset.bgColor,
    bgColor2: preset.bgColor2,
    bgGradient: true,
    layers: doc.layers.map((l) => {
      if (l.type === "divider") return { ...l, color: preset.gold };
      if (l.type === "rect" && l.color === "transparent") return { ...l, borderColor: preset.gold };
      if (l.type === "rect" && l.color !== "transparent") {
        return { ...l, color: preset.bannerBg, borderColor: preset.gold };
      }
      if (l.type === "badge" && l.kind === "seal") {
        return { ...l, bgColor: preset.gold, color: "#141210" };
      }
      if (l.type === "text" && l.y < 0.4) return { ...l, color: preset.titleColor };
      if (l.type === "text" && l.y >= 0.45 && l.y <= 0.58 && !l.bgColor) {
        return { ...l, color: preset.subtitleColor };
      }
      return l;
    }),
  };
}

export function makeLayerId(prefix = "el"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Rich, 100% editable commercial starter layout (front + back) so users
 * never start from an intimidating blank canvas.
 */
function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.58;
}

export function createStarterLayeredDoc(params?: {
  brandName?: string;
  subtitle?: string;
  weightText?: string;
  labelLang?: LabelLang;
  accentHex?: string;
  secondaryHex?: string;
  bgImageUrl?: string | null;
}): LayeredDesignDoc {
  const lang: LabelLang = params?.labelLang ?? "en";
  // Ensure the starter pack base always has rich dark contrast so ivory typography pops sharply!
  const rawAccent = params?.accentHex || "#144954";
  const accent = isLightHex(rawAccent) ? "#144954" : rawAccent;
  const gold = params?.secondaryHex || "#d4af64";
  const brand = (params?.brandName || "COORG ESTATE").trim();
  const sub = (params?.subtitle || "Degree Filter Coffee").trim();
  const weight = (params?.weightText || "250 g").trim();

  const layers: DesignLayer[] = [
    // FRONT — framed commercial label layout
    {
      id: makeLayerId("rect"),
      side: "front",
      type: "rect",
      x: 0.5,
      y: 0.5,
      width: 0.88,
      height: 0.86,
      color: "transparent",
      borderColor: gold,
      radius: 26,
      opacity: 0.9,
    },
    {
      id: makeLayerId("rect"),
      side: "front",
      type: "rect",
      x: 0.5,
      y: 0.54,
      width: 0.92,
      height: 0.24,
      color: "#f7f3eb",
      borderColor: gold,
      radius: 0,
      opacity: 0.96,
    },
    {
      id: makeLayerId("logo"),
      side: "front",
      type: "logo",
      x: 0.5,
      y: 0.16,
      scale: 0.95,
      plate: "white",
    },
    {
      id: makeLayerId("txt"),
      side: "front",
      type: "text",
      x: 0.5,
      y: 0.31,
      text: brand,
      fontSize: 82,
      color: "#f7f3eb",
      fontWeight: 900,
      align: "center",
      lang,
      uppercase: lang === "en",
      serif: true,
    },
    {
      id: makeLayerId("div"),
      side: "front",
      type: "divider",
      x: 0.5,
      y: 0.39,
      width: 0.32,
      thickness: 4,
      color: gold,
    },
    {
      id: makeLayerId("txt"),
      side: "front",
      type: "text",
      x: 0.5,
      y: 0.52,
      text: sub,
      fontSize: 50,
      color: "#144954",
      fontWeight: 700,
      align: "center",
      lang,
    },
    {
      id: makeLayerId("txt"),
      side: "front",
      type: "text",
      x: 0.5,
      y: 0.61,
      text: "SMALL BATCH · PREMIUM QUALITY",
      fontSize: 22,
      color: "#3f3a34",
      fontWeight: 600,
      align: "center",
      lang: "en",
      uppercase: true,
    },
    {
      id: makeLayerId("badge"),
      side: "front",
      type: "badge",
      kind: "seal",
      x: 0.8,
      y: 0.77,
      scale: 0.9,
      text: "100%\nPURE",
      color: "#171412",
      bgColor: gold,
    },
    {
      id: makeLayerId("badge"),
      side: "front",
      type: "badge",
      kind: "veg",
      x: 0.16,
      y: 0.85,
      scale: 0.9,
      color: "#15803d",
      bgColor: "#ffffff",
    },
    {
      id: makeLayerId("txt"),
      side: "front",
      type: "text",
      x: 0.5,
      y: 0.85,
      text: `NET ${weight}`,
      fontSize: 34,
      color: "#f7f3eb",
      bgColor: "rgba(0,0,0,0.35)",
      fontWeight: 700,
      align: "center",
      lang,
    },

    // BACK — ready-to-print nutrition / compliance / barcode layout
    {
      id: makeLayerId("txt"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.15,
      text: brand,
      fontSize: 54,
      color: "#f7f3eb",
      fontWeight: 900,
      align: "center",
      lang,
      uppercase: lang === "en",
      serif: true,
    },
    {
      id: makeLayerId("div"),
      side: "back",
      type: "divider",
      x: 0.5,
      y: 0.22,
      width: 0.72,
      thickness: 3,
      color: gold,
    },
    {
      id: makeLayerId("txt"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.31,
      text: "INGREDIENTS: 100% Selected Natural Produce",
      fontSize: 26,
      color: "#f7f3eb",
      fontWeight: 600,
      align: "center",
      lang: "en",
    },
    {
      id: makeLayerId("txt"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.42,
      text: "Store in a cool, dry airtight place away from direct sunlight.",
      fontSize: 22,
      color: "rgba(247,243,235,0.8)",
      fontWeight: 400,
      align: "center",
      lang: "en",
    },
    {
      id: makeLayerId("txt"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.55,
      text: "MRP ₹____  (Incl. of all taxes)  ·  Best before 12 months",
      fontSize: 24,
      color: "#171412",
      bgColor: "#f7f3eb",
      fontWeight: 700,
      align: "center",
      lang: "en",
    },
    {
      id: makeLayerId("txt"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.65,
      text: "FSSAI Lic. No.: YOUR LICENSE NO.",
      fontSize: 22,
      color: gold,
      fontWeight: 700,
      align: "center",
      lang: "en",
    },
    {
      id: makeLayerId("bc"),
      side: "back",
      type: "barcode",
      x: 0.5,
      y: 0.81,
      code: "8901234567890",
      scale: 1,
      color: "#141210",
    },
  ];

  return {
    enabled: true,
    bgColor: accent,
    bgColor2: "#0a272f",
    bgGradient: true,
    bgImageUrl: params?.bgImageUrl ?? null,
    bgDim: 0.18,
    layers,
  };
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  code: string,
  bw: number,
  bh: number,
  color: string,
) {
  const pad = bw * 0.08;
  ctx.fillStyle = "#ffffff";
  roundRectPath(ctx, cx - bw / 2, cy - bh / 2, bw, bh, bh * 0.08);
  ctx.fill();

  const innerW = bw - pad * 2;
  const barTop = cy - bh / 2 + bh * 0.12;
  const barH = bh * 0.58;
  const digits = (code || "8901234567890").replace(/\D/g, "").padEnd(13, "0").slice(0, 13);

  ctx.fillStyle = color;
  let x = cx - innerW / 2;
  const unit = innerW / (digits.length * 6 + 6);
  // Start guard
  ctx.fillRect(x, barTop, unit, barH + bh * 0.06);
  ctx.fillRect(x + unit * 2, barTop, unit, barH + bh * 0.06);
  x += unit * 4;
  for (let i = 0; i < digits.length; i++) {
    const d = Number(digits[i]);
    const w1 = ((d % 3) + 1) * unit * 0.9;
    const g1 = (((d >> 1) % 2) + 1) * unit * 0.7;
    const w2 = (((d + 2) % 3) + 1) * unit * 0.7;
    ctx.fillRect(x, barTop, w1, barH);
    ctx.fillRect(x + w1 + g1, barTop, w2, barH);
    x += unit * 5.8;
  }
  ctx.fillRect(cx + innerW / 2 - unit * 3, barTop, unit, barH + bh * 0.06);
  ctx.fillRect(cx + innerW / 2 - unit, barTop, unit, barH + bh * 0.06);

  ctx.font = `700 ${Math.round(bh * 0.16)}px "IBM Plex Mono", monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(digits, cx, cy + bh / 2 - bh * 0.07);
}

export interface ComposeLayeredOptions {
  doc: LayeredDesignDoc;
  side: CanvasSide;
  width: number;
  height: number;
  bgImage?: HTMLImageElement | null;
  logoImage?: HTMLImageElement | null;
  selectedId?: string | null;
  showSafeZones?: boolean;
  showGuides?: { vCenter?: boolean; hCenter?: boolean };
}

/**
 * Renders a layered design document deterministically at ANY resolution
 * (preview canvas, 1536×1920 3D texture, or 4K print export).
 */
export function composeLayeredCanvas(
  ctx: CanvasRenderingContext2D,
  opts: ComposeLayeredOptions,
) {
  const { doc, side, width, height, bgImage, logoImage, selectedId, showSafeZones, showGuides } =
    opts;
  const unit = width / 1024;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Layer 0: Background color / gradient
  if (doc.bgGradient && doc.bgColor2) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, doc.bgColor);
    grad.addColorStop(1, doc.bgColor2);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = doc.bgColor || "#144954";
  }
  ctx.fillRect(0, 0, width, height);

  // Optional clean text-free background image
  if (bgImage && bgImage.naturalWidth > 0) {
    const iw = bgImage.naturalWidth;
    const ih = bgImage.naturalHeight;
    const scale = Math.max(width / iw, height / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(bgImage, (width - dw) / 2, (height - dh) / 2, dw, dh);
    if ((doc.bgDim ?? 0) > 0) {
      ctx.fillStyle = `rgba(0,0,0,${Math.min(0.7, doc.bgDim ?? 0)})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // Layers 1..N (filtered by side, exact z-order)
  const sideLayers = doc.layers.filter((l) => l.side === side);
  for (const el of sideLayers) {
    const cx = el.x * width;
    const cy = el.y * height;

    ctx.save();
    ctx.translate(cx, cy);
    if (el.rotation) ctx.rotate((el.rotation * Math.PI) / 180);

    let selW = 120 * unit;
    let selH = 60 * unit;

    if (el.type === "rect") {
      const rw = el.width * width;
      const rh = el.height * height;
      selW = rw;
      selH = rh;
      ctx.globalAlpha = el.opacity ?? 1;
      roundRectPath(ctx, -rw / 2, -rh / 2, rw, rh, (el.radius ?? 0) * unit);
      if (el.color && el.color !== "transparent") {
        ctx.fillStyle = el.color;
        ctx.fill();
      }
      if (el.borderColor) {
        ctx.strokeStyle = el.borderColor;
        ctx.lineWidth = 4 * unit;
        ctx.stroke();
      }
    } else if (el.type === "divider") {
      const dw = el.width * width;
      const th = Math.max(2, el.thickness * unit);
      selW = dw;
      selH = Math.max(24 * unit, th * 4);
      ctx.fillStyle = el.color;
      roundRectPath(ctx, -dw / 2, -th / 2, dw, th, th / 2);
      ctx.fill();
    } else if (el.type === "logo") {
      const box = 165 * el.scale * unit;
      selW = box;
      selH = box * 0.78;
      if (logoImage && logoImage.naturalWidth > 0) {
        const aspect = logoImage.naturalWidth / Math.max(1, logoImage.naturalHeight);
        let lw = box * 0.85;
        let lh = lw / aspect;
        if (lh > box * 0.65) {
          lh = box * 0.65;
          lw = lh * aspect;
        }
        if (el.plate !== "none") {
          const pw = lw + 34 * unit;
          const ph = lh + 26 * unit;
          selW = pw;
          selH = ph;
          ctx.fillStyle =
            el.plate === "dark"
              ? "rgba(20,18,16,0.9)"
              : el.plate === "gold"
                ? "#d4af64"
                : "rgba(255,255,255,0.96)";
          roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, 18 * unit);
          ctx.fill();
        }
        ctx.drawImage(logoImage, -lw / 2, -lh / 2, lw, lh);
      } else if (selectedId !== null) {
        // Editor placeholder when no logo uploaded yet
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.setLineDash([8 * unit, 6 * unit]);
        ctx.lineWidth = 2.5 * unit;
        roundRectPath(ctx, -selW / 2, -selH / 2, selW, selH, 14 * unit);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(255,255,255,0.72)";
        ctx.font = `700 ${Math.round(18 * unit)}px "DM Sans", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("LOGO SLOT", 0, 0);
      }
    } else if (el.type === "badge") {
      if (el.kind === "veg" || el.kind === "nonveg") {
        const s = 68 * el.scale * unit;
        selW = s;
        selH = s;
        const c = el.kind === "veg" ? "#15803d" : "#991b1b";
        ctx.fillStyle = "#ffffff";
        roundRectPath(ctx, -s / 2, -s / 2, s, s, 6 * unit);
        ctx.fill();
        ctx.strokeStyle = c;
        ctx.lineWidth = 5 * unit;
        ctx.stroke();
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else if (el.kind === "seal") {
        const r = 74 * el.scale * unit;
        selW = r * 2;
        selH = r * 2;
        ctx.fillStyle = el.bgColor || "#d4af64";
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = el.color || "#171412";
        ctx.lineWidth = 3 * unit;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = el.color || "#171412";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `900 ${Math.round(24 * el.scale * unit)}px "DM Sans", sans-serif`;
        const parts = (el.text || "100%\nPURE").split("\n");
        parts.forEach((p, idx) => {
          const dy = (idx - (parts.length - 1) / 2) * 26 * el.scale * unit;
          ctx.fillText(p, 0, dy);
        });
      } else {
        const txt = el.text || "NEW";
        ctx.font = `800 ${Math.round(24 * el.scale * unit)}px "DM Sans", sans-serif`;
        const tw = ctx.measureText(txt).width;
        const pw = tw + 46 * el.scale * unit;
        const ph = 46 * el.scale * unit;
        selW = pw;
        selH = ph;
        ctx.fillStyle = el.bgColor || "#e85a2a";
        roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2);
        ctx.fill();
        ctx.fillStyle = el.color || "#141210";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(txt, 0, 1);
      }
    } else if (el.type === "barcode") {
      const bw = 340 * el.scale * unit;
      const bh = 148 * el.scale * unit;
      selW = bw;
      selH = bh;
      drawBarcode(ctx, 0, 0, el.code, bw, bh, el.color || "#141210");
    } else if (el.type === "text") {
      const langMeta = getLangMeta(el.lang);
      const display = el.uppercase ? el.text.toUpperCase() : el.text;
      const fontFam = el.serif && (el.lang ?? "en") === "en"
        ? '"Cormorant Garamond", Georgia, serif'
        : langMeta.fontFamily;
      const fsize = Math.max(12, el.fontSize * unit);
      ctx.font = `${el.fontWeight ?? 700} ${fsize}px ${fontFam}`;
      const maxTextW = width * 0.86;
      const lines = display.split("\n");
      const maxLineW = Math.max(...lines.map((ln) => ctx.measureText(ln).width), 60 * unit);
      const clampedW = Math.min(maxLineW, maxTextW);
      const lineH = fsize * 1.18;
      const totalH = lines.length * lineH;

      selW = clampedW + 32 * unit;
      selH = totalH + 20 * unit;

      if (el.bgColor && el.bgColor !== "transparent") {
        ctx.fillStyle = el.bgColor;
        roundRectPath(ctx, -selW / 2, -selH / 2, selW, selH, 14 * unit);
        ctx.fill();
      }

      ctx.fillStyle = el.color || "#ffffff";
      ctx.textAlign = el.align ?? "center";
      ctx.textBaseline = "middle";
      const tx = el.align === "left" ? -clampedW / 2 : el.align === "right" ? clampedW / 2 : 0;
      lines.forEach((ln, idx) => {
        const ly = (idx - (lines.length - 1) / 2) * lineH;
        ctx.fillText(ln, tx, ly, maxTextW);
      });
    }

    // Selection bounding box (editor canvas only!)
    if (selectedId && el.id === selectedId) {
      ctx.strokeStyle = "#e85a2a";
      ctx.lineWidth = 4 * unit;
      ctx.setLineDash([12 * unit, 8 * unit]);
      ctx.strokeRect(-selW / 2 - 6 * unit, -selH / 2 - 6 * unit, selW + 12 * unit, selH + 12 * unit);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // Magnetic snap guidelines
  if (showGuides?.vCenter) {
    ctx.strokeStyle = "rgba(232,90,42,0.85)";
    ctx.lineWidth = 2.5 * unit;
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();
  }
  if (showGuides?.hCenter) {
    ctx.strokeStyle = "rgba(232,90,42,0.85)";
    ctx.lineWidth = 2.5 * unit;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
  }

  // Print safe-zone guides
  if (showSafeZones) {
    ctx.strokeStyle = "rgba(56,189,248,0.85)";
    ctx.lineWidth = 3 * unit;
    ctx.setLineDash([14 * unit, 10 * unit]);
    const mx = width * 0.06;
    const my = height * 0.06;
    ctx.strokeRect(mx, my, width - mx * 2, height - my * 2);
    ctx.setLineDash([]);
  }

  ctx.restore();
}
