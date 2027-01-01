import { getLangMeta, type LabelLang } from "./languages";

export type CanvasSide = "front" | "back";
export type LogoLayerPlate = "none" | "white" | "dark" | "gold";
export type BadgeKind = "veg" | "nonveg" | "seal" | "pill";
export type MotifKind = "arch-crest" | "sunburst-hills" | "wave-pop" | "art-deco" | "botanical-corners";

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

export interface MotifLayer extends BaseLayer {
  type: "motif";
  kind: MotifKind;
  scale: number; // 0.5..1.5
  color: string;
  color2?: string;
  color3?: string;
  opacity?: number;
}

export type DesignLayer =
  | TextLayer
  | LogoLayer
  | BadgeLayer
  | BarcodeLayer
  | DividerLayer
  | RectLayer
  | MotifLayer;

export interface LayeredDesignDoc {
  enabled: boolean;
  bgColor: string;
  bgColor2?: string;
  bgGradient?: boolean;
  bgImageUrl?: string | null;
  bgDim?: number;
  paperGrain?: boolean;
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
      if (l.type === "motif") return { ...l, color: preset.gold };
      if (l.type === "rect" && l.color === "transparent") return { ...l, borderColor: preset.gold };
      if (l.type === "rect" && l.color !== "transparent") {
        return { ...l, color: preset.bannerBg, borderColor: preset.gold };
      }
      if (l.type === "badge" && l.kind === "seal") {
        return { ...l, bgColor: preset.gold, color: "#141210" };
      }
      if (l.type === "text" && l.y < 0.4 && !l.bgColor) return { ...l, color: preset.titleColor };
      if (l.type === "text" && l.y >= 0.45 && l.y <= 0.6 && !l.bgColor) {
        return { ...l, color: preset.subtitleColor };
      }
      return l;
    }),
  };
}

export function makeLayerId(prefix = "el"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function isLightHex(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58;
}

function buildBackPanelLayers(params: {
  brand: string;
  weight: string;
  lang: LabelLang;
  textColor: string;
  mutedColor: string;
  accent: string;
  cardBg: string;
  cardInk: string;
}): DesignLayer[] {
  const { brand, lang, textColor, mutedColor, accent, cardBg, cardInk } = params;
  return [
    {
      id: makeLayerId("bmotif"),
      side: "back",
      type: "motif",
      kind: "botanical-corners",
      x: 0.5,
      y: 0.5,
      scale: 1,
      color: accent,
      opacity: 0.55,
    },
    {
      id: makeLayerId("btitle"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.13,
      text: brand,
      fontSize: 52,
      color: textColor,
      fontWeight: 900,
      align: "center",
      lang,
      uppercase: lang === "en",
      serif: true,
    },
    {
      id: makeLayerId("bdiv"),
      side: "back",
      type: "divider",
      x: 0.5,
      y: 0.2,
      width: 0.72,
      thickness: 3,
      color: accent,
    },
    {
      id: makeLayerId("bcard"),
      side: "back",
      type: "rect",
      x: 0.5,
      y: 0.36,
      width: 0.84,
      height: 0.24,
      color: cardBg,
      borderColor: accent,
      radius: 18,
      opacity: 0.96,
    },
    {
      id: makeLayerId("bing"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.3,
      text: "INGREDIENTS & QUALITY",
      fontSize: 22,
      color: cardInk,
      fontWeight: 900,
      align: "center",
      lang: "en",
      uppercase: true,
    },
    {
      id: makeLayerId("bing2"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.37,
      text: "100% Selected Natural Produce\nZero Artificial Colours · Small Batch",
      fontSize: 22,
      color: cardInk,
      fontWeight: 600,
      align: "center",
      lang: "en",
    },
    {
      id: makeLayerId("bstore"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.53,
      text: "Store in a cool, dry airtight container away from sunlight.",
      fontSize: 20,
      color: mutedColor,
      fontWeight: 400,
      align: "center",
      lang: "en",
    },
    {
      id: makeLayerId("bmrp"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.61,
      text: "MRP ₹____ (Incl. of all taxes) · Best before 12 months",
      fontSize: 21,
      color: cardInk,
      bgColor: cardBg,
      fontWeight: 700,
      align: "center",
      lang: "en",
    },
    {
      id: makeLayerId("bfssai"),
      side: "back",
      type: "text",
      x: 0.5,
      y: 0.69,
      text: "FSSAI Lic. No.: YOUR LICENSE NO.",
      fontSize: 21,
      color: accent,
      fontWeight: 700,
      align: "center",
      lang: "en",
    },
    {
      id: makeLayerId("bbc"),
      side: "back",
      type: "barcode",
      x: 0.5,
      y: 0.83,
      code: "8901234567890",
      scale: 0.98,
      color: "#141210",
    },
  ];
}

export interface GeneratedDesignConcept {
  id: string;
  name: string;
  tagline: string;
  swatch: [string, string, string];
  doc: LayeredDesignDoc;
}

/**
 * Generates 4 genuinely distinct, modern, agency-grade, 100% EDITABLE layered
 * Front + Back packaging concepts tailored to the user's brand, copy & regional language.
 */
export function generatePackagingDesigns(params?: {
  brandName?: string;
  subtitle?: string;
  weightText?: string;
  labelLang?: LabelLang;
  bgImageUrl?: string | null;
}): GeneratedDesignConcept[] {
  const lang: LabelLang = params?.labelLang ?? "en";
  const brand = (params?.brandName || "COORG ESTATE").trim();
  const sub = (params?.subtitle || "Degree Filter Coffee").trim();
  const weight = (params?.weightText || "250 g").trim();
  const bgImg = params?.bgImageUrl ?? null;

  // 1. SUNLIT MODERN POP (Warm cream stock, golden sunburst + emerald & terracotta rolling hills)
  const sunlit: LayeredDesignDoc = {
    enabled: true,
    bgColor: "#faf4e6",
    bgColor2: "#f1e6cf",
    bgGradient: true,
    bgImageUrl: bgImg,
    bgDim: 0,
    paperGrain: true,
    layers: [
      {
        id: makeLayerId("motif"),
        side: "front",
        type: "motif",
        kind: "sunburst-hills",
        x: 0.5,
        y: 0.78,
        scale: 1,
        color: "#006b4f",
        color2: "#d94b1e",
        color3: "#f0a500",
        opacity: 1,
      },
      { id: makeLayerId("logo"), side: "front", type: "logo", x: 0.5, y: 0.13, scale: 0.88, plate: "none" },
      {
        id: makeLayerId("eye"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.25,
        text: "FRESH SMALL BATCH",
        fontSize: 21,
        color: "#006b4f",
        fontWeight: 700,
        align: "center",
        lang: "en",
        uppercase: true,
      },
      {
        id: makeLayerId("brand"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.33,
        text: brand,
        fontSize: 88,
        color: "#151916",
        fontWeight: 900,
        align: "center",
        lang,
        uppercase: lang === "en",
      },
      { id: makeLayerId("div"), side: "front", type: "divider", x: 0.5, y: 0.40, width: 0.18, thickness: 4, color: "#006b4f" },
      {
        id: makeLayerId("sub"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.46,
        text: sub,
        fontSize: 48,
        color: "#d94b1e",
        fontWeight: 700,
        align: "center",
        lang,
      },
      {
        id: makeLayerId("seal"),
        side: "front",
        type: "badge",
        kind: "seal",
        x: 0.83,
        y: 0.52,
        scale: 0.78,
        text: "100%\nPURE",
        color: "#ffffff",
        bgColor: "#006b4f",
      },
      { id: makeLayerId("veg"), side: "front", type: "badge", kind: "veg", x: 0.14, y: 0.9, scale: 0.85, color: "#15803d", bgColor: "#ffffff" },
      {
        id: makeLayerId("wt"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.9,
        text: `NET ${weight}`,
        fontSize: 32,
        color: "#faf4e6",
        bgColor: "rgba(0,0,0,0.28)",
        fontWeight: 700,
        align: "center",
        lang,
      },
      ...buildBackPanelLayers({
        brand,
        weight,
        lang,
        textColor: "#151916",
        mutedColor: "#4a463d",
        accent: "#006b4f",
        cardBg: "#ffffff",
        cardInk: "#151916",
      }),
    ],
  };

  // 2. HERITAGE ARCH CREST (Peacock Teal & Brushed Gold arched window with botanical leaves)
  const heritage: LayeredDesignDoc = {
    enabled: true,
    bgColor: "#144954",
    bgColor2: "#0a272f",
    bgGradient: true,
    bgImageUrl: bgImg,
    bgDim: bgImg ? 0.22 : 0,
    paperGrain: true,
    layers: [
      {
        id: makeLayerId("motif"),
        side: "front",
        type: "motif",
        kind: "arch-crest",
        x: 0.5,
        y: 0.5,
        scale: 1,
        color: "#d4af64",
        color2: "#f5efe0",
        opacity: 1,
      },
      { id: makeLayerId("logo"), side: "front", type: "logo", x: 0.5, y: 0.14, scale: 0.85, plate: "white" },
      {
        id: makeLayerId("brand"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.29,
        text: brand,
        fontSize: 78,
        color: "#f5efe0",
        fontWeight: 900,
        align: "center",
        lang,
        uppercase: lang === "en",
        serif: true,
      },
      {
        id: makeLayerId("sub"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.55,
        text: sub,
        fontSize: 46,
        color: "#144954",
        fontWeight: 700,
        align: "center",
        lang,
      },
      {
        id: makeLayerId("notes"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.63,
        text: "ARTISAN CRAFT · FINEST ORIGIN",
        fontSize: 20,
        color: "#574d3b",
        fontWeight: 600,
        align: "center",
        lang: "en",
        uppercase: true,
      },
      {
        id: makeLayerId("seal"),
        side: "front",
        type: "badge",
        kind: "seal",
        x: 0.8,
        y: 0.78,
        scale: 0.82,
        text: "EST.\n2026",
        color: "#141210",
        bgColor: "#d4af64",
      },
      { id: makeLayerId("veg"), side: "front", type: "badge", kind: "veg", x: 0.15, y: 0.87, scale: 0.82, color: "#15803d", bgColor: "#ffffff" },
      {
        id: makeLayerId("wt"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.87,
        text: `NET ${weight}`,
        fontSize: 32,
        color: "#f5efe0",
        fontWeight: 700,
        align: "center",
        lang,
      },
      ...buildBackPanelLayers({
        brand,
        weight,
        lang,
        textColor: "#f5efe0",
        mutedColor: "rgba(245,239,224,0.8)",
        accent: "#d4af64",
        cardBg: "#f5efe0",
        cardInk: "#144954",
      }),
    ],
  };

  // 3. SUPERMARKET BOLD WAVE POP (Electric Cobalt + Sunshine Yellow + Coral Ribbon)
  const wavePop: LayeredDesignDoc = {
    enabled: true,
    bgColor: "#ff5c28",
    bgColor2: "#d92b4b",
    bgGradient: true,
    bgImageUrl: bgImg,
    bgDim: bgImg ? 0.18 : 0,
    paperGrain: false,
    layers: [
      {
        id: makeLayerId("motif"),
        side: "front",
        type: "motif",
        kind: "wave-pop",
        x: 0.5,
        y: 0.62,
        scale: 1,
        color: "#ffda3a",
        color2: "#fffaf0",
        color3: "#1d4ed8",
        opacity: 1,
      },
      { id: makeLayerId("logo"), side: "front", type: "logo", x: 0.5, y: 0.12, scale: 0.85, plate: "white" },
      {
        id: makeLayerId("pill"),
        side: "front",
        type: "badge",
        kind: "pill",
        x: 0.5,
        y: 0.23,
        scale: 0.9,
        text: "BESTSELLER",
        color: "#141210",
        bgColor: "#ffda3a",
      },
      {
        id: makeLayerId("brand"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.30,
        text: brand,
        fontSize: 90,
        color: "#ffffff",
        fontWeight: 900,
        align: "center",
        lang,
        uppercase: lang === "en",
        rotation: -2,
      },
      {
        id: makeLayerId("sub"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.58,
        text: sub,
        fontSize: 52,
        color: "#1d4ed8",
        fontWeight: 900,
        align: "center",
        lang,
      },
      {
        id: makeLayerId("tag"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.67,
        text: "BOLD FLAVOUR · ZERO PRESERVATIVES",
        fontSize: 21,
        color: "#171412",
        fontWeight: 700,
        align: "center",
        lang: "en",
      },
      { id: makeLayerId("veg"), side: "front", type: "badge", kind: "veg", x: 0.14, y: 0.9, scale: 0.85, color: "#15803d", bgColor: "#ffffff" },
      {
        id: makeLayerId("wt"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.9,
        text: weight,
        fontSize: 36,
        color: "#ffffff",
        bgColor: "#1d4ed8",
        fontWeight: 900,
        align: "center",
        lang,
      },
      ...buildBackPanelLayers({
        brand,
        weight,
        lang,
        textColor: "#ffffff",
        mutedColor: "rgba(255,255,255,0.88)",
        accent: "#ffda3a",
        cardBg: "#fffaf0",
        cardInk: "#171412",
      }),
    ],
  };

  // 4. LUXURY ART-DECO FOIL (Obsidian / Royal Navy + Copper-Gold Geometric Diamond Frame)
  const artDeco: LayeredDesignDoc = {
    enabled: true,
    bgColor: "#171b24",
    bgColor2: "#0a0c11",
    bgGradient: true,
    bgImageUrl: bgImg,
    bgDim: bgImg ? 0.28 : 0,
    paperGrain: true,
    layers: [
      {
        id: makeLayerId("motif"),
        side: "front",
        type: "motif",
        kind: "art-deco",
        x: 0.5,
        y: 0.5,
        scale: 1,
        color: "#e2a96e",
        color2: "#f5efe6",
        opacity: 1,
      },
      { id: makeLayerId("logo"), side: "front", type: "logo", x: 0.5, y: 0.17, scale: 0.85, plate: "gold" },
      {
        id: makeLayerId("brand"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.34,
        text: brand,
        fontSize: 80,
        color: "#e2a96e",
        fontWeight: 900,
        align: "center",
        lang,
        uppercase: lang === "en",
        serif: true,
      },
      { id: makeLayerId("div"), side: "front", type: "divider", x: 0.5, y: 0.43, width: 0.42, thickness: 3, color: "#e2a96e" },
      {
        id: makeLayerId("sub"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.48,
        text: sub,
        fontSize: 44,
        color: "#f5efe6",
        fontWeight: 600,
        align: "center",
        lang,
      },
      {
        id: makeLayerId("notes"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.77,
        text: "SIGNATURE RESERVE EDITION",
        fontSize: 20,
        color: "#e2a96e",
        fontWeight: 600,
        align: "center",
        lang: "en",
        uppercase: true,
      },
      { id: makeLayerId("veg"), side: "front", type: "badge", kind: "veg", x: 0.17, y: 0.84, scale: 0.8, color: "#15803d", bgColor: "#ffffff" },
      {
        id: makeLayerId("wt"),
        side: "front",
        type: "text",
        x: 0.5,
        y: 0.84,
        text: `NET ${weight}`,
        fontSize: 30,
        color: "#f5efe6",
        fontWeight: 600,
        align: "center",
        lang,
      },
      ...buildBackPanelLayers({
        brand,
        weight,
        lang,
        textColor: "#e2a96e",
        mutedColor: "rgba(245,239,224,0.72)",
        accent: "#e2a96e",
        cardBg: "rgba(255,255,255,0.08)",
        cardInk: "#f5efe6",
      }),
    ],
  };

  return [
    { id: "sunlit", name: "Sunlit Pop", tagline: "Cream · Sunburst · Hills", swatch: ["#faf4e6", "#006b4f", "#d94b1e"], doc: sunlit },
    { id: "heritage", name: "Arch Crest", tagline: "Peacock Teal · Gold Arch", swatch: ["#144954", "#d4af64", "#f5efe0"], doc: heritage },
    { id: "wave-pop", name: "Bold Wave", tagline: "Coral · Yellow · Cobalt", swatch: ["#ff5c28", "#ffda3a", "#1d4ed8"], doc: wavePop },
    { id: "art-deco", name: "Noir Foil", tagline: "Obsidian · Copper Diamond", swatch: ["#171b24", "#e2a96e", "#f5efe6"], doc: artDeco },
  ];
}

/**
 * Pure full-bleed artwork doc (ZERO front text/sun/wave layers) so a finished
 * studio photo or uploaded flat design wraps cleanly with zero double-printing.
 */
export function createFullBleedArtDoc(params: {
  imageUrl: string;
  brandName?: string;
  weightText?: string;
  labelLang?: LabelLang;
  accentHex?: string;
}): LayeredDesignDoc {
  const lang: LabelLang = params.labelLang ?? "en";
  const brand = (params.brandName || "BRAND").trim();
  const weight = (params.weightText || "250 g").trim();
  const accent = params.accentHex || "#141210";
  return {
    enabled: true,
    bgColor: accent,
    bgColor2: accent,
    bgGradient: false,
    bgImageUrl: params.imageUrl,
    bgDim: 0,
    paperGrain: false,
    layers: buildBackPanelLayers({
      brand,
      weight,
      lang,
      textColor: "#f5efe0",
      mutedColor: "rgba(245,239,224,0.8)",
      accent: "#d4af64",
      cardBg: "#f5efe0",
      cardInk: "#141210",
    }),
  };
}

/** Starter doc defaults to our sharpest modern Sunlit Botanical Pop / Heritage Arch Crest. */
export function createStarterLayeredDoc(params?: {
  brandName?: string;
  subtitle?: string;
  weightText?: string;
  labelLang?: LabelLang;
  accentHex?: string;
  secondaryHex?: string;
  bgImageUrl?: string | null;
}): LayeredDesignDoc {
  // If a clean custom background photo is provided, skip opaque vector hills/waves
  // so the photo shows cleanly behind crisp editable white typography.
  if (params?.bgImageUrl) {
    const lang: LabelLang = params.labelLang ?? "en";
    const brand = (params.brandName || "COORG ESTATE").trim();
    const sub = (params.subtitle || "Degree Filter Coffee").trim();
    const weight = (params.weightText || "250 g").trim();
    return {
      enabled: true,
      bgColor: "#141210",
      bgColor2: "#0a0908",
      bgGradient: false,
      bgImageUrl: params.bgImageUrl,
      bgDim: 0.28,
      paperGrain: false,
      layers: [
        { id: makeLayerId("logo"), side: "front", type: "logo", x: 0.5, y: 0.14, scale: 0.85, plate: "white" },
        {
          id: makeLayerId("brand"),
          side: "front",
          type: "text",
          x: 0.5,
          y: 0.31,
          text: brand,
          fontSize: 82,
          color: "#ffffff",
          fontWeight: 900,
          align: "center",
          lang,
          uppercase: lang === "en",
          serif: true,
        },
        { id: makeLayerId("div"), side: "front", type: "divider", x: 0.5, y: 0.38, width: 0.2, thickness: 4, color: "#f2c14e" },
        {
          id: makeLayerId("sub"),
          side: "front",
          type: "text",
          x: 0.5,
          y: 0.44,
          text: sub,
          fontSize: 44,
          color: "#f7f3eb",
          fontWeight: 700,
          align: "center",
          lang,
        },
        { id: makeLayerId("veg"), side: "front", type: "badge", kind: "veg", x: 0.15, y: 0.88, scale: 0.82, color: "#15803d", bgColor: "#ffffff" },
        {
          id: makeLayerId("wt"),
          side: "front",
          type: "text",
          x: 0.5,
          y: 0.88,
          text: `NET ${weight}`,
          fontSize: 32,
          color: "#faf4e6",
          bgColor: "rgba(0,0,0,0.48)",
          fontWeight: 700,
          align: "center",
          lang,
        },
        ...buildBackPanelLayers({
          brand,
          weight,
          lang,
          textColor: "#f5efe0",
          mutedColor: "rgba(245,239,224,0.8)",
          accent: "#d4af64",
          cardBg: "#f5efe0",
          cardInk: "#141210",
        }),
      ],
    };
  }
  const concepts = generatePackagingDesigns(params);
  // If user selected a dark rich preset color, open Heritage Arch Crest; else vibrant Sunlit Pop!
  const raw = params?.accentHex || "";
  if (raw && !isLightHex(raw)) {
    const doc = concepts[1].doc;
    return {
      ...doc,
      bgColor: raw,
      bgColor2: "#09181d",
    };
  }
  return concepts[0].doc;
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

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -len * 0.34, len, 0);
  ctx.quadraticCurveTo(len * 0.45, len * 0.34, 0, 0);
  ctx.fill();
  ctx.restore();
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  el: MotifLayer,
  width: number,
  height: number,
) {
  ctx.globalAlpha = el.opacity ?? 1;
  const hw = width / 2;
  const hh = height / 2;

  if (el.kind === "sunburst-hills") {
    const hillTop = -hh * 0.25;
    // Golden sunburst semicircle + crisp editorial rays
    ctx.save();
    ctx.translate(0, -height * 0.08);
    ctx.fillStyle = el.color3 || "#f0a500";
    ctx.beginPath();
    ctx.arc(0, 0, width * 0.16, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = el.color3 || "#f0a500";
    ctx.lineWidth = width * 0.008;
    for (let i = 0; i <= 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * width * 0.19, Math.sin(a) * width * 0.19);
      ctx.lineTo(Math.cos(a) * width * 0.26, Math.sin(a) * width * 0.26);
      ctx.stroke();
    }
    ctx.restore();

    // Rolling terracotta hill
    ctx.fillStyle = el.color2 || "#d94b1e";
    ctx.beginPath();
    ctx.moveTo(-hw, height * 0.35);
    ctx.lineTo(-hw, hillTop + height * 0.04);
    ctx.bezierCurveTo(-hw * 0.3, hillTop - height * 0.1, hw * 0.3, hillTop + height * 0.14, hw, hillTop + height * 0.02);
    ctx.lineTo(hw, height * 0.35);
    ctx.closePath();
    ctx.fill();

    // Foreground deep emerald hill
    ctx.fillStyle = el.color || "#006b4f";
    ctx.beginPath();
    ctx.moveTo(-hw, height * 0.35);
    ctx.lineTo(-hw, hillTop + height * 0.14);
    ctx.bezierCurveTo(-hw * 0.25, hillTop + height * 0.02, hw * 0.25, hillTop + height * 0.22, hw, hillTop + height * 0.1);
    ctx.lineTo(hw, height * 0.35);
    ctx.closePath();
    ctx.fill();
  } else if (el.kind === "arch-crest") {
    const fw = width * 0.86;
    const fh = height * 0.86;
    // Outer double gold foil border
    ctx.strokeStyle = el.color || "#d4af64";
    ctx.lineWidth = width * 0.006;
    roundRectPath(ctx, -fw / 2, -fh / 2, fw, fh, width * 0.03);
    ctx.stroke();
    ctx.lineWidth = width * 0.0025;
    roundRectPath(ctx, -fw / 2 + width * 0.018, -fh / 2 + width * 0.018, fw - width * 0.036, fh - width * 0.036, width * 0.02);
    ctx.stroke();

    // Central arched ivory window plaque
    const aw = width * 0.72;
    const ah = height * 0.34;
    const ay = height * 0.05;
    ctx.fillStyle = el.color2 || "#f5efe0";
    ctx.beginPath();
    ctx.arc(0, ay - ah * 0.1, aw * 0.34, Math.PI, 0);
    ctx.lineTo(aw / 2, ay - ah * 0.1);
    ctx.lineTo(aw / 2, ay + ah * 0.48);
    ctx.lineTo(-aw / 2, ay + ah * 0.48);
    ctx.lineTo(-aw / 2, ay - ah * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = el.color || "#d4af64";
    ctx.lineWidth = width * 0.005;
    ctx.stroke();

    // Botanical gold leaf sprigs flanking the arch
    const lx = aw * 0.38;
    const ly = ay - ah * 0.25;
    for (let i = 0; i < 3; i++) {
      drawLeaf(ctx, -lx - i * width * 0.018, ly + i * height * 0.025, width * 0.055, -2.2 + i * 0.35, el.color || "#d4af64");
      drawLeaf(ctx, lx + i * width * 0.018, ly + i * height * 0.025, width * 0.055, -0.9 - i * 0.35, el.color || "#d4af64");
    }
  } else if (el.kind === "wave-pop") {
    // Yellow energetic pop burst cleanly below brand title (zero contrast clash!)
    ctx.fillStyle = el.color || "#ffda3a";
    ctx.beginPath();
    ctx.ellipse(0, -height * 0.08, width * 0.44, height * 0.14, -0.04, 0, Math.PI * 2);
    ctx.fill();

    // Bold cream middle wave sweeping across the pouch
    ctx.fillStyle = el.color2 || "#fffaf0";
    ctx.beginPath();
    ctx.moveTo(-hw, -height * 0.12);
    ctx.bezierCurveTo(-hw * 0.4, -height * 0.2, hw * 0.4, -height * 0.04, hw, -height * 0.12);
    ctx.lineTo(hw, height * 0.16);
    ctx.bezierCurveTo(hw * 0.4, height * 0.22, -hw * 0.4, height * 0.08, -hw, height * 0.16);
    ctx.closePath();
    ctx.fill();

    // Deep cobalt lower grounding band
    ctx.fillStyle = el.color3 || "#1d4ed8";
    ctx.beginPath();
    ctx.moveTo(-hw, height * 0.18);
    ctx.bezierCurveTo(-hw * 0.4, height * 0.1, hw * 0.4, height * 0.26, hw, height * 0.18);
    ctx.lineTo(hw, height * 0.45);
    ctx.lineTo(-hw, height * 0.45);
    ctx.closePath();
    ctx.fill();
  } else if (el.kind === "art-deco") {
    const fw = width * 0.84;
    const fh = height * 0.86;
    ctx.strokeStyle = el.color || "#e2a96e";
    ctx.lineWidth = width * 0.005;
    roundRectPath(ctx, -fw / 2, -fh / 2, fw, fh, 0);
    ctx.stroke();

    // Art-deco geometric diamond centerpiece cleanly framed between subtitle & notes
    const dr = width * 0.14;
    ctx.save();
    ctx.translate(0, height * 0.13);
    ctx.lineWidth = width * 0.004;
    ctx.beginPath();
    ctx.moveTo(0, -dr);
    ctx.lineTo(dr, 0);
    ctx.lineTo(0, dr);
    ctx.lineTo(-dr, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.lineWidth = width * 0.002;
    ctx.beginPath();
    ctx.moveTo(0, -dr * 0.72);
    ctx.lineTo(dr * 0.72, 0);
    ctx.lineTo(0, dr * 0.72);
    ctx.lineTo(-dr * 0.72, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // Corner stepped chevrons
    const cs = width * 0.07;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
      const cx = sx * (fw / 2);
      const cy = sy * (fh / 2);
      ctx.fillStyle = el.color || "#e2a96e";
      ctx.fillRect(cx - sx * cs, cy - sy * width * 0.008, sx * cs, sy * width * 0.008);
      ctx.fillRect(cx - sx * width * 0.008, cy - sy * cs, sx * width * 0.008, sy * cs);
    });
  } else {
    // botanical-corners
    [[-1, -1, 0.7], [1, -1, 2.4], [1, 1, -2.4], [-1, 1, -0.7]].forEach(([sx, sy, a]) => {
      drawLeaf(ctx, sx * width * 0.42, sy * height * 0.42, width * 0.08, a, el.color || "#d4af64");
      drawLeaf(ctx, sx * width * 0.38, sy * height * 0.44, width * 0.06, a + 0.4, el.color || "#d4af64");
    });
  }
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
    ctx.fillStyle = doc.bgColor || "#faf4e6";
  }
  ctx.fillRect(0, 0, width, height);

  // Subtle tactile paper fiber grain (makes prints look real & rich!)
  if (doc.paperGrain) {
    ctx.fillStyle = "rgba(0,0,0,0.018)";
    for (let i = 0; i < 420; i++) {
      const gx = ((i * 197) % 997) / 997 * width;
      const gy = ((i * 353) % 991) / 991 * height;
      ctx.fillRect(gx, gy, 2 * unit, 2 * unit);
    }
  }

  // Optional clean text-free background image (front panel only — never bleed under back barcode/nutrition)
  if (side === "front" && bgImage && bgImage.naturalWidth > 0) {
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

  const sideLayers = doc.layers.filter((l) => l.side === side);
  for (const el of sideLayers) {
    const cx = el.x * width;
    const cy = el.y * height;

    ctx.save();
    ctx.translate(cx, cy);
    if (el.rotation) ctx.rotate((el.rotation * Math.PI) / 180);

    let selW = 120 * unit;
    let selH = 60 * unit;

    if (el.type === "motif") {
      drawMotif(ctx, el, width * el.scale, height * el.scale);
      selW = width * 0.4;
      selH = height * 0.25;
    } else if (el.type === "rect") {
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
        ctx.strokeStyle = "rgba(128,128,128,0.55)";
        ctx.setLineDash([8 * unit, 6 * unit]);
        ctx.lineWidth = 2.5 * unit;
        roundRectPath(ctx, -selW / 2, -selH / 2, selW, selH, 14 * unit);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(128,128,128,0.85)";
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
      const fontFam =
        el.serif && (el.lang ?? "en") === "en"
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

    if (selectedId && el.id === selectedId && el.type !== "motif") {
      ctx.strokeStyle = "#e85a2a";
      ctx.lineWidth = 4 * unit;
      ctx.setLineDash([12 * unit, 8 * unit]);
      ctx.strokeRect(-selW / 2 - 6 * unit, -selH / 2 - 6 * unit, selW + 12 * unit, selH + 12 * unit);
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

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
