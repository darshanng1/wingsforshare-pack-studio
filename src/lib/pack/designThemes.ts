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
  { id: "editorial", name: "Atelier Serif", vibe: "Quiet luxury" },
  { id: "luxe", name: "Noir Foil", vibe: "Obsidian & brass" },
  { id: "minimal", name: "Apothecary", vibe: "Ultra minimal" },
  { id: "swiss", name: "Gallery Grid", vibe: "Modern Swiss" },
  { id: "heritage", name: "Maison Crest", vibe: "Framed classic" },
  { id: "split", name: "Duo Split", vibe: "Architectural" },
  { id: "colorblock", name: "Soft Arch", vibe: "Boutique DTC" },
  { id: "bold", name: "Monolith", vibe: "High contrast" },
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
    id: "obsidian",
    name: "Obsidian & Champagne",
    primary: "#151413",
    secondary: "#cbb07a",
    surface: "#1f1d1b",
  },
  {
    id: "eucalyptus",
    name: "Eucalyptus & Alabaster",
    primary: "#2f4034",
    secondary: "#c4b08e",
    surface: "#f4f1ea",
  },
  {
    id: "oxblood",
    name: "Oxblood & Brass",
    primary: "#4a1c20",
    secondary: "#d1b078",
    surface: "#f6efe8",
  },
  {
    id: "espresso",
    name: "Espresso & Linen",
    primary: "#2b1d16",
    secondary: "#c99a62",
    surface: "#f3ece1",
  },
  {
    id: "matcha",
    name: "Matcha & Parchment",
    primary: "#3f5038",
    secondary: "#d4c39c",
    surface: "#f5f1e6",
  },
  {
    id: "midnight",
    name: "Midnight & Silver",
    primary: "#1b263b",
    secondary: "#c5ccd6",
    surface: "#f1f3f5",
  },
  {
    id: "terracotta",
    name: "Terracotta & Bone",
    primary: "#8a422b",
    secondary: "#e2be96",
    surface: "#f6efe6",
  },
  {
    id: "fig",
    name: "Deep Fig & Rose",
    primary: "#3d2236",
    secondary: "#d7a9a0",
    surface: "#f7f0f2",
  },
  {
    id: "slate",
    name: "Coastal Slate & Pearl",
    primary: "#2d414d",
    secondary: "#b8c7ce",
    surface: "#f2f5f6",
  },
  {
    id: "sand",
    name: "Warm Sand & Ink",
    primary: "#6f5942",
    secondary: "#e6dbc8",
    surface: "#faf6ef",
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
    label: "Estate Coffee",
    templateId: "pouch",
    brand: "MALABAR ESTATE",
    subtitle: "Filter Coffee",
    weight: "250 g",
    primaryHex: "#064e3b",
    secondaryHex: "#f5b856",
    style: "editorial",
    finish: "matte",
    stage: "daylight",
    photoArtId: "coffee",
  },
  {
    id: "cold-brew",
    label: "Citrus Soda Can",
    templateId: "can",
    brand: "SOLAR FIZZ",
    subtitle: "Blood Orange Soda",
    weight: "330 ml",
    primaryHex: "#1d3fa3",
    secondaryHex: "#ff7e29",
    style: "bold",
    finish: "gloss",
    stage: "daylight",
    photoArtId: "tonic",
  },
  {
    id: "dark-choc",
    label: "Molten Cacao Bar",
    templateId: "bar",
    brand: "VELVET CACAO",
    subtitle: "Dark Caramel Bar",
    weight: "100 g",
    primaryHex: "#3a1019",
    secondaryHex: "#f2b857",
    style: "luxe",
    finish: "foil",
    stage: "warm",
    photoArtId: "cacao",
  },
  {
    id: "glow-serum",
    label: "Glow Serum",
    templateId: "bottle",
    brand: "SOLIS GLOW",
    subtitle: "Radiance Serum",
    weight: "30 ml",
    primaryHex: "#0f4c5c",
    secondaryHex: "#c9964c",
    style: "minimal",
    finish: "gloss",
    stage: "daylight",
    photoArtId: "parfumerie",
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
