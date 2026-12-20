export type TemplateId =
  | "pouch"
  | "sachet"
  | "bar"
  | "bottle"
  | "pump"
  | "jar"
  | "tin"
  | "can"
  | "box"
  | "carton"
  | "hexbox"
  | "tub"
  | "tube"
  | "mailer"
  | "bag";

export type IndustryId =
  | "all"
  | "food"
  | "beverage"
  | "cosmetics"
  | "pharma"
  | "ecommerce"
  | "incense"
  | "gifting"
  | "apparel";

export type MaterialFinishId = "matte" | "gloss" | "kraft" | "foil";

export interface PackagingTemplateMeta {
  id: TemplateId;
  name: string;
  shortName: string;
  industry: Exclude<IndustryId, "all">;
  industryLabel: string;
  defaultBrand: string;
  defaultSubtitle: string;
  defaultWeight: string;
  defaultHex: string;
  widthMm: number;
  heightMm: number;
  depthMm: number;
  dimensionMode: "box" | "round";
  dimensionsLabel: string;
  hardware: string;
  printSpec: string;
  dielineKind: "pouch" | "box" | "hex" | "wrap" | "mailer" | "bag";
  packPriceInr: number;
  packPriceUsd: number;
}

export const INDUSTRY_FILTERS: { id: IndustryId; label: string }[] = [
  { id: "all", label: "All Industries (15)" },
  { id: "food", label: "Food & Spices" },
  { id: "beverage", label: "Beverages & Tea" },
  { id: "cosmetics", label: "Cosmetics & Skincare" },
  { id: "pharma", label: "Pharma & Supplements" },
  { id: "gifting", label: "Bakery & Gifting" },
  { id: "incense", label: "Incense & Home" },
  { id: "ecommerce", label: "E-Commerce & D2C" },
  { id: "apparel", label: "Apparel & Retail" },
];

export const MATERIAL_FINISHES: {
  id: MaterialFinishId;
  label: string;
  roughness: number;
  metalness: number;
  envMapIntensity: number;
}[] = [
  { id: "matte", label: "Matte", roughness: 0.62, metalness: 0.04, envMapIntensity: 0.34 },
  { id: "gloss", label: "Gloss", roughness: 0.16, metalness: 0.08, envMapIntensity: 0.85 },
  { id: "kraft", label: "Kraft", roughness: 0.9, metalness: 0.0, envMapIntensity: 0.18 },
  { id: "foil", label: "Foil", roughness: 0.24, metalness: 0.82, envMapIntensity: 1.05 },
];

export const FINISH_SWATCHES = [
  { id: "forest", name: "Forest", hex: "#14532d" },
  { id: "cobalt", name: "Cobalt", hex: "#1e3a8a" },
  { id: "obsidian", name: "Obsidian", hex: "#181c24" },
  { id: "kraft", name: "Kraft", hex: "#8a623c" },
  { id: "spice", name: "Spice", hex: "#9a3412" },
  { id: "plum", name: "Plum", hex: "#581c87" },
  { id: "crimson", name: "Crimson", hex: "#991b1b" },
  { id: "ivory", name: "Ivory", hex: "#e7e2d5" },
];

export function formatDimensionsLabel(
  widthMm: number,
  heightMm: number,
  depthMm: number,
  mode: "box" | "round"
): string {
  const w = Math.round(widthMm);
  const h = Math.round(heightMm);
  const d = Math.round(depthMm);
  if (mode === "round") {
    return `${w} × ${h} mm Ø`;
  }
  return `${w} × ${h} × ${d} mm`;
}

export const PACKAGING_CATALOG: PackagingTemplateMeta[] = [
  {
    id: "pouch",
    name: "Stand-Up Zipper Pouch",
    shortName: "Stand-Up Pouch",
    industry: "food",
    industryLabel: "Food & Spices",
    defaultBrand: "MALABAR ROAST",
    defaultSubtitle: "Filter Coffee",
    defaultWeight: "250 g",
    defaultHex: "#14532d",
    widthMm: 160,
    heightMm: 230,
    depthMm: 80,
    dimensionMode: "box",
    dimensionsLabel: "160 × 230 × 80 mm",
    hardware: "Zipper · Valve · Tear Notch",
    printSpec: "Front 4:5 · Back Info · 3mm Bleed",
    dielineKind: "pouch",
    packPriceInr: 99,
    packPriceUsd: 3,
  },
  {
    id: "bar",
    name: "Chocolate Bar Flow Wrap",
    shortName: "Chocolate Bar",
    industry: "food",
    industryLabel: "Food & Spices",
    defaultBrand: "CACAO NOIR",
    defaultSubtitle: "70% Dark Chocolate",
    defaultWeight: "100 g",
    defaultHex: "#451a03",
    widthMm: 160,
    heightMm: 78,
    depthMm: 16,
    dimensionMode: "box",
    dimensionsLabel: "160 × 78 × 16 mm",
    hardware: "Foil Flow-Wrap · Side Crimps · Fin Seal",
    printSpec: "Front + Back Horizontal Wrap",
    dielineKind: "pouch",
    packPriceInr: 99,
    packPriceUsd: 3,
  },
  {
    id: "sachet",
    name: "Pillow Sachet Packet",
    shortName: "Sachet",
    industry: "food",
    industryLabel: "Food & Spices",
    defaultBrand: "DECCAN MASALA",
    defaultSubtitle: "Garam Masala",
    defaultWeight: "50 g",
    defaultHex: "#9a3412",
    widthMm: 95,
    heightMm: 130,
    depthMm: 24,
    dimensionMode: "box",
    dimensionsLabel: "95 × 130 × 24 mm",
    hardware: "Heat-Seal Crimps · Tear Notch",
    printSpec: "Front & Back Flat · 3mm Bleed",
    dielineKind: "pouch",
    packPriceInr: 99,
    packPriceUsd: 3,
  },
  {
    id: "jar",
    name: "Ceramic / Honey Jar",
    shortName: "Honey Jar",
    industry: "food",
    industryLabel: "Food & Spices",
    defaultBrand: "COORG APIARY",
    defaultSubtitle: "Wild Forest Honey",
    defaultWeight: "200 g",
    defaultHex: "#181c24",
    widthMm: 105,
    heightMm: 140,
    depthMm: 105,
    dimensionMode: "round",
    dimensionsLabel: "105 × 140 mm Ø",
    hardware: "Wood Lid · Brass Band · Foot",
    printSpec: "Wrap Label 220 × 70 mm",
    dielineKind: "wrap",
    packPriceInr: 99,
    packPriceUsd: 3,
  },
  {
    id: "tin",
    name: "Cylindrical Tea Canister",
    shortName: "Metal Tin",
    industry: "beverage",
    industryLabel: "Beverages & Tea",
    defaultBrand: "ASSAM ESTATE",
    defaultSubtitle: "Whole Leaf Tea",
    defaultWeight: "150 g",
    defaultHex: "#14532d",
    widthMm: 85,
    heightMm: 135,
    depthMm: 85,
    dimensionMode: "round",
    dimensionsLabel: "85 × 135 mm Ø",
    hardware: "Rolled Steel Rim · Slip Lid",
    printSpec: "Wrap Label 267 × 95 mm",
    dielineKind: "wrap",
    packPriceInr: 99,
    packPriceUsd: 3,
  },
  {
    id: "can",
    name: "Beverage Aluminum Can",
    shortName: "Drink Can",
    industry: "beverage",
    industryLabel: "Beverages & Tea",
    defaultBrand: "SOLAR BREW",
    defaultSubtitle: "Cold Brew Tonic",
    defaultWeight: "330 ml",
    defaultHex: "#1e3a8a",
    widthMm: 66,
    heightMm: 115,
    depthMm: 66,
    dimensionMode: "round",
    dimensionsLabel: "66 × 115 mm Ø",
    hardware: "Aluminum Chime · Pull Tab",
    printSpec: "Shrink Sleeve 207 × 92 mm",
    dielineKind: "wrap",
    packPriceInr: 99,
    packPriceUsd: 3,
  },
  {
    id: "bottle",
    name: "Dropper Serum Bottle",
    shortName: "Dropper",
    industry: "cosmetics",
    industryLabel: "Cosmetics & Skincare",
    defaultBrand: "KAYA VEDA",
    defaultSubtitle: "Kumkumadi Elixir",
    defaultWeight: "50 ml",
    defaultHex: "#9a3412",
    widthMm: 38,
    heightMm: 112,
    depthMm: 38,
    dimensionMode: "round",
    dimensionsLabel: "38 × 112 mm Ø",
    hardware: "Glass Body · Gold Collar · Bulb",
    printSpec: "Wrap Label 100 × 45 mm",
    dielineKind: "wrap",
    packPriceInr: 99,
    packPriceUsd: 3,
  },
  {
    id: "pump",
    name: "Pump Lotion Bottle",
    shortName: "Pump Bottle",
    industry: "cosmetics",
    industryLabel: "Cosmetics & Skincare",
    defaultBrand: "NIRVA SKIN",
    defaultSubtitle: "Daily Body Lotion",
    defaultWeight: "250 ml",
    defaultHex: "#581c87",
    widthMm: 68,
    heightMm: 188,
    depthMm: 68,
    dimensionMode: "round",
    dimensionsLabel: "68 × 188 mm Ø",
    hardware: "Locking Collar · Pump Nozzle",
    printSpec: "Wrap Label 180 × 95 mm",
    dielineKind: "wrap",
    packPriceInr: 149,
    packPriceUsd: 4,
  },
  {
    id: "tube",
    name: "Squeeze Cosmetic Tube",
    shortName: "Squeeze Tube",
    industry: "cosmetics",
    industryLabel: "Cosmetics & Skincare",
    defaultBrand: "VEDA CARE",
    defaultSubtitle: "Herbal Face Wash",
    defaultWeight: "100 ml",
    defaultHex: "#14532d",
    widthMm: 50,
    heightMm: 160,
    depthMm: 34,
    dimensionMode: "box",
    dimensionsLabel: "50 × 160 × 34 mm",
    hardware: "Crimped Tail · Flip-Top Cap",
    printSpec: "Front Print 120 × 110 mm",
    dielineKind: "wrap",
    packPriceInr: 149,
    packPriceUsd: 4,
  },
  {
    id: "carton",
    name: "Tuck-End Retail Carton",
    shortName: "Retail Carton",
    industry: "pharma",
    industryLabel: "Pharma & Supplements",
    defaultBrand: "AYUR PLUS",
    defaultSubtitle: "Herbal Capsules",
    defaultWeight: "60 Tabs",
    defaultHex: "#1e3a8a",
    widthMm: 85,
    heightMm: 145,
    depthMm: 45,
    dimensionMode: "box",
    dimensionsLabel: "85 × 145 × 45 mm",
    hardware: "Reverse Tuck · Barcode Side",
    printSpec: "4-Panel Folding Carton Net",
    dielineKind: "box",
    packPriceInr: 149,
    packPriceUsd: 4,
  },
  {
    id: "tub",
    name: "Protein / Supplement Tub",
    shortName: "Protein Tub",
    industry: "pharma",
    industryLabel: "Pharma & Supplements",
    defaultBrand: "PRANA FIT",
    defaultSubtitle: "Plant Protein",
    defaultWeight: "1 kg",
    defaultHex: "#181c24",
    widthMm: 120,
    heightMm: 185,
    depthMm: 120,
    dimensionMode: "round",
    dimensionsLabel: "120 × 185 mm Ø",
    hardware: "Ribbed Screw Lid · Tamper Band",
    printSpec: "Wrap Label 377 × 115 mm",
    dielineKind: "wrap",
    packPriceInr: 199,
    packPriceUsd: 5,
  },
  {
    id: "box",
    name: "Telescoping Gift Box",
    shortName: "Gift Box",
    industry: "gifting",
    industryLabel: "Bakery & Gifting",
    defaultBrand: "MYSORE SWEETS",
    defaultSubtitle: "Royal Mithai Box",
    defaultWeight: "500 g",
    defaultHex: "#991b1b",
    widthMm: 190,
    heightMm: 155,
    depthMm: 135,
    dimensionMode: "box",
    dimensionsLabel: "190 × 155 × 135 mm",
    hardware: "Lid · Brass Trim · Ribbon · Seal",
    printSpec: "Rigid Box Wrap + Lid Top",
    dielineKind: "box",
    packPriceInr: 99,
    packPriceUsd: 3,
  },
  {
    id: "hexbox",
    name: "Hexagonal Agarbatti Box",
    shortName: "Hex Box",
    industry: "incense",
    industryLabel: "Incense & Home",
    defaultBrand: "KASHI AROMA",
    defaultSubtitle: "Sandalwood Incense",
    defaultWeight: "100 Sticks",
    defaultHex: "#581c87",
    widthMm: 42,
    heightMm: 235,
    depthMm: 42,
    dimensionMode: "round",
    dimensionsLabel: "42 × 235 mm Hex",
    hardware: "6-Side Prism · Gold End Caps",
    printSpec: "6-Panel Hexagonal Dieline",
    dielineKind: "hex",
    packPriceInr: 149,
    packPriceUsd: 4,
  },
  {
    id: "mailer",
    name: "E-Commerce Mailer Box",
    shortName: "Mailer Box",
    industry: "ecommerce",
    industryLabel: "E-Commerce & D2C",
    defaultBrand: "URBAN CRAFT",
    defaultSubtitle: "Direct Unboxing",
    defaultWeight: "3-Ply Kraft",
    defaultHex: "#8a623c",
    widthMm: 260,
    heightMm: 90,
    depthMm: 180,
    dimensionMode: "box",
    dimensionsLabel: "260 × 180 × 90 mm",
    hardware: "Locking Flaps · Hinged Lid",
    printSpec: "Outer + Inner Lid Flat Net",
    dielineKind: "mailer",
    packPriceInr: 199,
    packPriceUsd: 5,
  },
  {
    id: "bag",
    name: "Retail Tote Carry Bag",
    shortName: "Carry Bag",
    industry: "apparel",
    industryLabel: "Apparel & Retail",
    defaultBrand: "LOOM & SILK",
    defaultSubtitle: "Boutique Edition",
    defaultWeight: "250 GSM",
    defaultHex: "#181c24",
    widthMm: 220,
    heightMm: 280,
    depthMm: 100,
    dimensionMode: "box",
    dimensionsLabel: "220 × 280 × 100 mm",
    hardware: "Turnover Cuff · Rope Handles",
    printSpec: "Front/Back + Gusset Flat",
    dielineKind: "bag",
    packPriceInr: 149,
    packPriceUsd: 4,
  },
];

export function getTemplateMeta(id: TemplateId): PackagingTemplateMeta {
  return PACKAGING_CATALOG.find((item) => item.id === id) || PACKAGING_CATALOG[0];
}
