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
 * A curated shelf of finished packaging looks. One click sets the pack format,
 * artwork, palette, finish, backdrop and label copy — no blank-page moment.
 */
export const DESIGN_LIBRARY: PackDesignPreset[] = [
  // ----- Food & spices -----
  { id: "malabar-roast", name: "Malabar Roast", category: "food", templateId: "pouch", photoId: "coffee", designStyle: "editorial", accentHex: "#14532d", secondaryHex: "#d4a853", finish: "matte", stage: "podium", brand: "MALABAR ROAST", subtitle: "Filter Coffee", weight: "250 g" },
  { id: "deccan-masala", name: "Deccan Masala", category: "food", templateId: "sachet", photoId: "spice", designStyle: "heritage", accentHex: "#9a3412", secondaryHex: "#f59e0b", finish: "matte", stage: "daylight", brand: "DECCAN MASALA", subtitle: "Garam Masala", weight: "50 g" },
  { id: "coorg-honey", name: "Coorg Honey", category: "food", templateId: "jar", photoId: "honey", designStyle: "editorial", accentHex: "#14532d", secondaryHex: "#d4a853", finish: "gloss", stage: "warm", brand: "COORG APIARY", subtitle: "Wild Forest Honey", weight: "200 g" },
  { id: "cacao-noir", name: "Cacao Noir", category: "food", templateId: "bar", photoId: "cacao", designStyle: "heritage", accentHex: "#3f1d0b", secondaryHex: "#e59a3c", finish: "foil", stage: "warm", brand: "CACAO NOIR", subtitle: "70% Dark Chocolate", weight: "100 g" },
  { id: "truffle-atelier", name: "Truffle Atelier", category: "food", templateId: "box", photoId: "cacao", designStyle: "luxe", accentHex: "#141821", secondaryHex: "#d4a853", finish: "gloss", stage: "dark", brand: "TRUFFLE ATELIER", subtitle: "Assorted Truffles", weight: "200 g" },
  { id: "kashmir-saffron", name: "Kashmir Saffron", category: "food", templateId: "pouch", photoId: "spice", designStyle: "heritage", accentHex: "#991b1b", secondaryHex: "#eab308", finish: "foil", stage: "warm", brand: "KASHMIR SAFFRON", subtitle: "Mongra Saffron", weight: "10 g" },
  { id: "konkan-cashew", name: "Konkan Cashew", category: "food", templateId: "pouch", photoId: "spice", designStyle: "bold", accentHex: "#9a3412", secondaryHex: "#eab308", finish: "matte", stage: "daylight", brand: "KONKAN CASHEW", subtitle: "Roasted & Salted", weight: "200 g" },

  // ----- Beverages -----
  { id: "cold-brew", name: "Cold Brew Co", category: "beverage", templateId: "can", photoId: "tonic", designStyle: "colorblock", accentHex: "#1e3a8a", secondaryHex: "#38bdf8", finish: "gloss", stage: "daylight", brand: "COLD BREW CO", subtitle: "Craft Cold Brew", weight: "330 ml" },
  { id: "kolkata-chai", name: "Kolkata Chai", category: "beverage", templateId: "carton", photoId: "spice", designStyle: "heritage", accentHex: "#9a3412", secondaryHex: "#f59e0b", finish: "matte", stage: "warm", brand: "KOLKATA CHAI", subtitle: "Masala Chai", weight: "100 g" },
  { id: "boost-max", name: "Boost Max", category: "beverage", templateId: "tin", photoId: "malt", designStyle: "bold", accentHex: "#991b1b", secondaryHex: "#eab308", finish: "gloss", stage: "daylight", brand: "BOOST MAX", subtitle: "Chocolate Malt", weight: "500 g" },
  { id: "river-tonic", name: "River Tonic 6-Pack", category: "beverage", templateId: "mailer", photoId: "tonic", designStyle: "colorblock", accentHex: "#115e59", secondaryHex: "#5eead4", finish: "matte", stage: "daylight", brand: "RIVER TONIC", subtitle: "Citrus Tonic · 6 × 250 ml", weight: "1.5 L" },
  { id: "nilgiri-tea", name: "Nilgiri Estate Tea", category: "beverage", templateId: "tin", photoId: "spice", designStyle: "editorial", accentHex: "#14532d", secondaryHex: "#d4a853", finish: "matte", stage: "podium", brand: "NILGIRI ESTATE", subtitle: "Leaf Tea", weight: "250 g" },
  { id: "coastal-lime", name: "Coastal Lime", category: "beverage", templateId: "can", photoId: "tonic", designStyle: "bold", accentHex: "#14532d", secondaryHex: "#d4a853", finish: "matte", stage: "daylight", brand: "COASTAL LIME", subtitle: "Lime Soda", weight: "330 ml" },

  // ----- Cosmetics & skincare -----
  { id: "serum-noir", name: "Serum Noir", category: "cosmetics", templateId: "bottle", photoId: "serum", designStyle: "luxe", accentHex: "#141821", secondaryHex: "#d4a853", finish: "gloss", stage: "dark", brand: "SERUM NOIR", subtitle: "Night Repair Serum", weight: "30 ml" },
  { id: "mint-care", name: "Mint Care", category: "cosmetics", templateId: "tube", photoId: "mint", designStyle: "minimal", accentHex: "#115e59", secondaryHex: "#5eead4", finish: "matte", stage: "daylight", brand: "MINT CARE", subtitle: "Charcoal Toothpaste", weight: "100 g" },
  { id: "rose-balm", name: "Rose Balm", category: "cosmetics", templateId: "jar", photoId: "honey", designStyle: "editorial", accentHex: "#581c87", secondaryHex: "#f472b6", finish: "gloss", stage: "warm", brand: "ROSE BALM", subtitle: "Lip & Skin Balm", weight: "50 g" },
  { id: "saffron-glow", name: "Saffron Glow Serum", category: "cosmetics", templateId: "bottle", photoId: "serum", designStyle: "luxe", accentHex: "#991b1b", secondaryHex: "#eab308", finish: "foil", stage: "dark", brand: "SAFFRON GLOW", subtitle: "Vitamin C Serum", weight: "30 ml" },

  // ----- Shampoo & personal care -----
  { id: "lotus-lotion", name: "Lotus Body Lotion", category: "shampoo", templateId: "pump", photoId: "serum", designStyle: "minimal", accentHex: "#581c87", secondaryHex: "#f472b6", finish: "gloss", stage: "daylight", brand: "LOTUS AYURVEDA", subtitle: "Body Lotion", weight: "200 ml" },
  { id: "neem-shampoo", name: "Neem Shampoo", category: "shampoo", templateId: "pump", photoId: "serum", designStyle: "minimal", accentHex: "#14532d", secondaryHex: "#d4a853", finish: "matte", stage: "daylight", brand: "NEEM SHAMPOO", subtitle: "Anti-Dandruff", weight: "300 ml" },
  { id: "kumkumadi-wash", name: "Kumkumadi Face Wash", category: "shampoo", templateId: "tube", photoId: "mint", designStyle: "minimal", accentHex: "#9a3412", secondaryHex: "#f59e0b", finish: "matte", stage: "warm", brand: "KUMKUMADI", subtitle: "Face Wash", weight: "100 g" },

  // ----- Medicine & pharma -----
  { id: "vitamin-c", name: "Vitamin C Tub", category: "medicine", templateId: "tub", photoId: "malt", designStyle: "bold", accentHex: "#1e3a8a", secondaryHex: "#38bdf8", finish: "gloss", stage: "daylight", brand: "VITAMIN C", subtitle: "Immunity Booster", weight: "60 tabs" },
  { id: "ashwagandha", name: "Ashwagandha", category: "medicine", templateId: "bottle", photoId: "serum", designStyle: "minimal", accentHex: "#14532d", secondaryHex: "#d4a853", finish: "matte", stage: "daylight", brand: "ASHWAGANDHA", subtitle: "Calm & Restore", weight: "60 caps" },
  { id: "cold-relief", name: "Cold Relief Syrup", category: "medicine", templateId: "carton", photoId: "mint", designStyle: "minimal", accentHex: "#1e3a8a", secondaryHex: "#38bdf8", finish: "matte", stage: "daylight", brand: "COLD RELIEF", subtitle: "Cough Syrup", weight: "100 ml" },
  { id: "daily-multi", name: "Daily Multivitamin", category: "medicine", templateId: "tub", photoId: "malt", designStyle: "bold", accentHex: "#991b1b", secondaryHex: "#eab308", finish: "gloss", stage: "daylight", brand: "DAILY MULTI", subtitle: "30 Tablets", weight: "30 tabs" },

  // ----- Home & lifestyle / other -----
  { id: "veda-agarbatti", name: "Veda Agarbatti", category: "home", templateId: "hexbox", photoId: "spice", designStyle: "heritage", accentHex: "#9a3412", secondaryHex: "#f59e0b", finish: "matte", stage: "warm", brand: "VEDA", subtitle: "Sandal Agarbatti", weight: "20 sticks" },
  { id: "amber-candle", name: "Amber Candle", category: "home", templateId: "box", photoId: "cacao", designStyle: "luxe", accentHex: "#141821", secondaryHex: "#d4a853", finish: "matte", stage: "dark", brand: "AMBER CANDLE", subtitle: "Soy Wax Candle", weight: "200 g" },
  { id: "canvas-tote", name: "Canvas Tote Bag", category: "other", templateId: "bag", photoId: "coffee", designStyle: "colorblock", accentHex: "#14532d", secondaryHex: "#d4a853", finish: "matte", stage: "daylight", brand: "WINGS", subtitle: "Canvas Tote", weight: "1 pc" },
  { id: "festive-hamper", name: "Festive Hamper", category: "other", templateId: "box", photoId: "honey", designStyle: "editorial", accentHex: "#9a3412", secondaryHex: "#f59e0b", finish: "matte", stage: "warm", brand: "HAMPER", subtitle: "Festive Gift Box", weight: "500 g" },
];
