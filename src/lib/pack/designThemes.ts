import type { MaterialFinishId, TemplateId } from "./industryCatalog";
import type { PhotoArtId } from "./photoArtAssets";

export type LabelDesignStyle =
  | "swiss"
  | "colorblock"
  | "editorial"
  | "bold"
  | "split"
  | "minimal"
  | "heritage"
  | "luxe";

export interface DesignStyleMeta {
  id: LabelDesignStyle;
  name: string;
  vibe: string;
}

export const DESIGN_STYLES: DesignStyleMeta[] = [
  { id: "colorblock", name: "Color Block", vibe: "Modern DTC" },
  { id: "swiss", name: "Swiss Clean", vibe: "Minimal grid" },
  { id: "editorial", name: "Editorial", vibe: "Serif studio" },
  { id: "bold", name: "Bold Pop", vibe: "High impact" },
  { id: "split", name: "Split Duo", vibe: "Half-tone" },
  { id: "minimal", name: "Pure Type", vibe: "Ultra clean" },
  { id: "heritage", name: "Heritage", vibe: "Framed crest" },
  { id: "luxe", name: "Noir Luxe", vibe: "Dark & gold" },
];

export interface StudioPalette {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  surface: string;
}

export const STUDIO_PALETTES: StudioPalette[] = [
  {
    id: "botanical",
    name: "Forest & Sand",
    primary: "#14532d",
    secondary: "#d4a853",
    surface: "#f7f4ed",
  },
  {
    id: "cacao",
    name: "Cacao & Amber",
    primary: "#3f1d0b",
    secondary: "#e59a3c",
    surface: "#faf3e8",
  },
  {
    id: "glacier",
    name: "Cobalt & Ice",
    primary: "#1e3a8a",
    secondary: "#38bdf8",
    surface: "#f4f7fb",
  },
  {
    id: "terracotta",
    name: "Spice & Cream",
    primary: "#9a3412",
    secondary: "#f59e0b",
    surface: "#fdf6ee",
  },
  {
    id: "obsidian",
    name: "Noir & Brass",
    primary: "#141821",
    secondary: "#d4a853",
    surface: "#1b202b",
  },
  {
    id: "berry",
    name: "Plum & Rose",
    primary: "#581c87",
    secondary: "#f472b6",
    surface: "#faf5ff",
  },
  {
    id: "crimson",
    name: "Crimson & Gold",
    primary: "#991b1b",
    secondary: "#eab308",
    surface: "#fef8f6",
  },
  {
    id: "sage",
    name: "Teal & Pearl",
    primary: "#115e59",
    secondary: "#5eead4",
    surface: "#f2fbf9",
  },
];

export interface ShowcasePreset {
  id: string;
  label: string;
  templateId: TemplateId;
  brand: string;
  subtitle: string;
  weight: string;
  primaryHex: string;
  secondaryHex: string;
  style: LabelDesignStyle;
  finish: MaterialFinishId;
  stage: "daylight" | "warm" | "podium" | "dark";
  photoArtId: PhotoArtId;
}

export const SHOWCASE_PRESETS: ShowcasePreset[] = [
  {
    id: "coffee-pouch",
    label: "Coffee Pouch",
    templateId: "pouch",
    brand: "MALABAR ROAST",
    subtitle: "Filter Coffee",
    weight: "250 g",
    primaryHex: "#14532d",
    secondaryHex: "#d4a853",
    style: "editorial",
    finish: "matte",
    stage: "podium",
    photoArtId: "coffee",
  },
  {
    id: "dark-choc",
    label: "Chocolate Bar",
    templateId: "bar",
    brand: "CACAO NOIR",
    subtitle: "Dark Chocolate",
    weight: "100 g",
    primaryHex: "#4d2514",
    secondaryHex: "#e5b057",
    style: "luxe",
    finish: "foil",
    stage: "warm",
    photoArtId: "cacao",
  },
  {
    id: "boost-tin",
    label: "Malt Tin",
    templateId: "tin",
    brand: "BOOST MAX",
    subtitle: "Chocolate Malt",
    weight: "500 g",
    primaryHex: "#8c1515",
    secondaryHex: "#facc15",
    style: "bold",
    finish: "gloss",
    stage: "daylight",
    photoArtId: "malt",
  },
  {
    id: "toothpaste",
    label: "Toothpaste Tube",
    templateId: "tube",
    brand: "MINT CORE",
    subtitle: "Herbal Toothpaste",
    weight: "150 g",
    primaryHex: "#0f4c49",
    secondaryHex: "#5eead4",
    style: "swiss",
    finish: "gloss",
    stage: "daylight",
    photoArtId: "mint",
  },
  {
    id: "cold-brew",
    label: "Drink Can",
    templateId: "can",
    brand: "SOLAR BREW",
    subtitle: "Citrus Tonic",
    weight: "330 ml",
    primaryHex: "#172f72",
    secondaryHex: "#fb923c",
    style: "split",
    finish: "foil",
    stage: "podium",
    photoArtId: "tonic",
  },
  {
    id: "serum-noir",
    label: "Luxury Serum",
    templateId: "bottle",
    brand: "MAISON VEDA",
    subtitle: "Repair Serum",
    weight: "50 ml",
    primaryHex: "#141821",
    secondaryHex: "#d4a853",
    style: "luxe",
    finish: "matte",
    stage: "dark",
    photoArtId: "serum",
  },
  {
    id: "masala-sachet",
    label: "Spice Pack",
    templateId: "sachet",
    brand: "MALABAR SPICE",
    subtitle: "Garam Masala",
    weight: "100 g",
    primaryHex: "#7c2d12",
    secondaryHex: "#f59e0b",
    style: "heritage",
    finish: "kraft",
    stage: "warm",
    photoArtId: "spice",
  },
  {
    id: "raw-honey",
    label: "Raw Honey Jar",
    templateId: "jar",
    brand: "GOLDEN COMB",
    subtitle: "Forest Honey",
    weight: "500 g",
    primaryHex: "#b86b14",
    secondaryHex: "#f59e0b",
    style: "editorial",
    finish: "matte",
    stage: "podium",
    photoArtId: "honey",
  },
  {
    id: "cacao-giftbox",
    label: "Truffle Gift Box",
    templateId: "box",
    brand: "CACAO NOIR",
    subtitle: "Festive Truffles",
    weight: "200 g",
    primaryHex: "#2b1409",
    secondaryHex: "#e5b057",
    style: "luxe",
    finish: "foil",
    stage: "dark",
    photoArtId: "cacao",
  },
  {
    id: "boost-tub",
    label: "Protein Tub",
    templateId: "tub",
    brand: "BOOST MAX",
    subtitle: "Whey Isolate",
    weight: "1 kg",
    primaryHex: "#111827",
    secondaryHex: "#facc15",
    style: "bold",
    finish: "gloss",
    stage: "daylight",
    photoArtId: "malt",
  },
  {
    id: "mint-carton",
    label: "Retail Carton",
    templateId: "carton",
    brand: "MINT CORE",
    subtitle: "Herbal Toothpaste",
    weight: "150 g",
    primaryHex: "#0f4c49",
    secondaryHex: "#5eead4",
    style: "swiss",
    finish: "matte",
    stage: "daylight",
    photoArtId: "mint",
  },
  {
    id: "veda-pump",
    label: "Pump Lotion",
    templateId: "pump",
    brand: "MAISON VEDA",
    subtitle: "Body Lotion",
    weight: "200 ml",
    primaryHex: "#141821",
    secondaryHex: "#d4a853",
    style: "minimal",
    finish: "matte",
    stage: "podium",
    photoArtId: "serum",
  },
  {
    id: "spice-hex",
    label: "Hex Spice Box",
    templateId: "hexbox",
    brand: "MALABAR SPICE",
    subtitle: "Garam Masala",
    weight: "100 g",
    primaryHex: "#7c2d12",
    secondaryHex: "#f59e0b",
    style: "heritage",
    finish: "kraft",
    stage: "warm",
    photoArtId: "spice",
  },
  {
    id: "tonic-mailer",
    label: "Mailer 6-Pack",
    templateId: "mailer",
    brand: "SOLAR BREW",
    subtitle: "Citrus Tonic · 6 × 330 ml",
    weight: "1.98 kg",
    primaryHex: "#172f72",
    secondaryHex: "#fb923c",
    style: "colorblock",
    finish: "gloss",
    stage: "daylight",
    photoArtId: "tonic",
  },
  {
    id: "coffee-bag",
    label: "Carry Bag",
    templateId: "bag",
    brand: "MALABAR ROAST",
    subtitle: "Whole Bean Gift Bag",
    weight: "500 g",
    primaryHex: "#14532d",
    secondaryHex: "#d4a853",
    style: "editorial",
    finish: "kraft",
    stage: "warm",
    photoArtId: "coffee",
  },
  {
    id: "honey-sachet",
    label: "Honey Sachet",
    templateId: "sachet",
    brand: "GOLDEN COMB",
    subtitle: "Single-Serve Honey",
    weight: "20 g",
    primaryHex: "#b86b14",
    secondaryHex: "#f59e0b",
    style: "split",
    finish: "gloss",
    stage: "daylight",
    photoArtId: "honey",
  },
];

export function hexLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 0.3;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const lin = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function pickContrastInk(bgHex: string): string {
  return hexLuminance(bgHex) > 0.52 ? "#0f172a" : "#ffffff";
}

export function shiftHexLightness(hex: string, delta: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const r = clamp(parseInt(clean.slice(0, 2), 16) + delta);
  const g = clamp(parseInt(clean.slice(2, 4), 16) + delta);
  const b = clamp(parseInt(clean.slice(4, 6), 16) + delta);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}
