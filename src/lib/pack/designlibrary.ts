import type { MaterialFinishId, TemplateId } from "./industryCatalog";
import type { LabelDesignStyle } from "./designThemes";
import type { PhotoArtId } from "./photoArtAssets";
import type { PortalCategoryId } from "./portalstore";

export interface PackDesignPreset {
  id: string;
  name: string;
  category: PortalCategoryId;
  templateId: TemplateId;
  photoId: PhotoArtId | null;
  designStyle: LabelDesignStyle;
  accentHex: string;
  secondaryHex: string;
  finish: MaterialFinishId;
  stage: "daylight" | "warm" | "podium" | "dark";
  brand: string;
  subtitle: string;
  weight: string;
}

/**
 * Curated shelf of contemporary luxury & boutique packaging designs.
 * Each preset pairs a refined editorial layout, quiet luxury palette,
 * physical finish, lighting stage, and authentic brand typography.
 */
export const DESIGN_LIBRARY: PackDesignPreset[] = [
  // ----- Flagship New Editions (2026 Luxury Editorial) -----
  { id: "kuro-matcha", name: "Kuro Matcha", category: "beverage", templateId: "tin", photoId: "matcha", designStyle: "minimal", accentHex: "#3f5038", secondaryHex: "#c4b08e", finish: "matte", stage: "podium", brand: "KURO MATCHA", subtitle: "Ceremonial Grade", weight: "100 g" },
  { id: "velvet-roast", name: "Velvet Roast", category: "food", templateId: "pouch", photoId: "espresso", designStyle: "editorial", accentHex: "#2b1d16", secondaryHex: "#c99a62", finish: "matte", stage: "warm", brand: "VELVET ROAST", subtitle: "Single Origin", weight: "250 g" },
  { id: "maison-solis", name: "Maison Solis", category: "cosmetics", templateId: "bottle", photoId: "parfumerie", designStyle: "editorial", accentHex: "#6f5942", secondaryHex: "#c8a982", finish: "matte", stage: "daylight", brand: "MAISON SOLIS", subtitle: "Botanical Serum", weight: "30 ml" },
  { id: "atelier-no4", name: "Atelier No. 04", category: "cosmetics", templateId: "bottle", photoId: null, designStyle: "luxe", accentHex: "#151413", secondaryHex: "#cbb07a", finish: "matte", stage: "dark", brand: "ATELIER NO.04", subtitle: "Botanical Oil Serum", weight: "30 ml" },
  { id: "kyoto-carton", name: "Kanso Oolong", category: "beverage", templateId: "carton", photoId: "matcha", designStyle: "editorial", accentHex: "#2f4034", secondaryHex: "#c4b08e", finish: "matte", stage: "podium", brand: "KANSO TEA", subtitle: "Roasted Oolong", weight: "120 g" },
  { id: "solis-cream", name: "Vespera Silk", category: "cosmetics", templateId: "jar", photoId: "parfumerie", designStyle: "minimal", accentHex: "#6f5942", secondaryHex: "#e6dbc8", finish: "gloss", stage: "warm", brand: "VESPERA", subtitle: "Silk Night Balm", weight: "50 ml" },

  // ----- Artisan Food & Confectionery -----
  { id: "vermeil-cacao", name: "Vermeil Cacao", category: "food", templateId: "bar", photoId: null, designStyle: "luxe", accentHex: "#2b1d16", secondaryHex: "#d1b078", finish: "foil", stage: "dark", brand: "VERMEIL", subtitle: "82% Dark Cacao", weight: "90 g" },
  { id: "saffron-reserve", name: "Maison Saffron", category: "food", templateId: "jar", photoId: null, designStyle: "heritage", accentHex: "#4a1c20", secondaryHex: "#d1b078", finish: "matte", stage: "warm", brand: "MAISON SAFFRON", subtitle: "Wild Flower Honey", weight: "250 g" },
  { id: "terra-spice", name: "Terra Atelier", category: "food", templateId: "sachet", photoId: null, designStyle: "swiss", accentHex: "#8a422b", secondaryHex: "#e2be96", finish: "kraft", stage: "daylight", brand: "TERRA ATELIER", subtitle: "Heirloom Masala", weight: "80 g" },
  { id: "nordic-oat", name: "Nordic Oat", category: "food", templateId: "pouch", photoId: null, designStyle: "split", accentHex: "#6f5942", secondaryHex: "#e6dbc8", finish: "kraft", stage: "daylight", brand: "NORDIC OAT", subtitle: "Toasted Granola", weight: "400 g" },
  { id: "roast-tote", name: "Roastery Tote", category: "food", templateId: "bag", photoId: "espresso", designStyle: "editorial", accentHex: "#2b1d16", secondaryHex: "#c99a62", finish: "kraft", stage: "warm", brand: "VELVET ROAST", subtitle: "Whole Bean Reserve", weight: "500 g" },

  // ----- Craft Beverages -----
  { id: "onyx-tonic", name: "Onyx Brew", category: "beverage", templateId: "can", photoId: null, designStyle: "luxe", accentHex: "#151413", secondaryHex: "#cbb07a", finish: "foil", stage: "dark", brand: "ONYX BREW", subtitle: "Botanical Cold Brew", weight: "330 ml" },
  { id: "marais-spritz", name: "Marais Spritz", category: "beverage", templateId: "can", photoId: null, designStyle: "colorblock", accentHex: "#8a422b", secondaryHex: "#e2be96", finish: "matte", stage: "warm", brand: "MARAIS", subtitle: "Blood Orange Spritz", weight: "250 ml" },
  { id: "slate-reserve", name: "Verdant Co 4-Pack", category: "beverage", templateId: "mailer", photoId: null, designStyle: "swiss", accentHex: "#1b263b", secondaryHex: "#c5ccd6", finish: "matte", stage: "daylight", brand: "VERDANT CO", subtitle: "Tasting Box · 4 Cans", weight: "1.32 L" },

  // ----- Hair, Body & Skincare -----
  { id: "sable-wash", name: "Sable & Fig", category: "shampoo", templateId: "pump", photoId: null, designStyle: "minimal", accentHex: "#151413", secondaryHex: "#cbb07a", finish: "matte", stage: "podium", brand: "SABLE & FIG", subtitle: "Botanical Hand Wash", weight: "300 ml" },
  { id: "hinoki-wash", name: "Hinoki House", category: "shampoo", templateId: "pump", photoId: "matcha", designStyle: "editorial", accentHex: "#2f4034", secondaryHex: "#c4b08e", finish: "matte", stage: "daylight", brand: "HINOKI HOUSE", subtitle: "Cedar & Scalp Care", weight: "250 ml" },
  { id: "solis-spf", name: "Solis Mineral SPF", category: "cosmetics", templateId: "tube", photoId: null, designStyle: "swiss", accentHex: "#6f5942", secondaryHex: "#e6dbc8", finish: "matte", stage: "daylight", brand: "SOLIS SKIN", subtitle: "Mineral Daily SPF", weight: "75 ml" },
  { id: "coastal-gel", name: "Mariner Gel", category: "shampoo", templateId: "tube", photoId: null, designStyle: "split", accentHex: "#2d414d", secondaryHex: "#b8c7ce", finish: "matte", stage: "daylight", brand: "MARINER", subtitle: "Mineral Gel Cleanser", weight: "150 ml" },

  // ----- Wellness & Supplements -----
  { id: "luma-collagen", name: "Luma Collagen", category: "medicine", templateId: "tub", photoId: null, designStyle: "minimal", accentHex: "#1b263b", secondaryHex: "#c5ccd6", finish: "matte", stage: "podium", brand: "LUMA LABS", subtitle: "Marine Collagen", weight: "300 g" },
  { id: "aurea-drops", name: "Aurea Adaptogen", category: "medicine", templateId: "carton", photoId: null, designStyle: "swiss", accentHex: "#2f4034", secondaryHex: "#c4b08e", finish: "matte", stage: "daylight", brand: "AUREA", subtitle: "Daily Adaptogen", weight: "60 caps" },
  { id: "calm-elixir", name: "Nocturne Rest", category: "medicine", templateId: "tub", photoId: null, designStyle: "luxe", accentHex: "#151413", secondaryHex: "#cbb07a", finish: "foil", stage: "dark", brand: "NOCTURNE", subtitle: "Magnesium Rest", weight: "240 g" },

  // ----- Home Fragrance & Gifting -----
  { id: "dune-incense", name: "Dune Incense", category: "home", templateId: "hexbox", photoId: null, designStyle: "heritage", accentHex: "#8a422b", secondaryHex: "#e2be96", finish: "kraft", stage: "warm", brand: "DUNE HOUSE", subtitle: "Sandalwood Sticks", weight: "40 sticks" },
  { id: "maison-candle", name: "Maison Oud Box", category: "home", templateId: "box", photoId: null, designStyle: "luxe", accentHex: "#151413", secondaryHex: "#cbb07a", finish: "foil", stage: "dark", brand: "MAISON OUD", subtitle: "Hand-Poured Candle", weight: "220 g" },
  { id: "soiree-hamper", name: "Soirée Gift Box", category: "other", templateId: "box", photoId: "parfumerie", designStyle: "heritage", accentHex: "#4a1c20", secondaryHex: "#d1b078", finish: "matte", stage: "warm", brand: "SOIRÉE", subtitle: "Curated Reserve", weight: "500 g" },
];
