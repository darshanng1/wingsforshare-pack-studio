import type { MaterialFinishId, TemplateId } from "./industryCatalog";

const matchaArtUrl = "/art/matcha_editorial_art.jpg";
const espressoArtUrl = "/art/espresso_reserve_art.jpg";
const parfumerieArtUrl = "/art/botanical_glow_art.jpg";
const coffeeArtUrl = "/art/estate_coffee_art.jpg";
const cacaoArtUrl = "/art/molten_cacao_art.jpg";
const maltArtUrl = "/art/malt_tin_art_1797698876746.webp";
const mintArtUrl = "/art/mint_tube_art_1797698876066.webp";
const tonicArtUrl = "/art/citrus_pop_art.jpg";
const serumArtUrl = "/art/serum_noir_art_1797698900498.webp";
const spiceArtUrl = "/art/spice_pack_art_1797698900694.webp";
const honeyArtUrl = "/art/honey_jar_art_1797698902686.webp";

export type PhotoArtId =
  | "matcha"
  | "espresso"
  | "parfumerie"
  | "coffee"
  | "cacao"
  | "malt"
  | "mint"
  | "tonic"
  | "serum"
  | "spice"
  | "honey";

export interface PhotoArtAsset {
  id: PhotoArtId;
  label: string;
  src: string;
  layout: "top-center" | "left-align" | "top-center-dark";
  serifTitle: boolean;
  inkHex: string;
  mutedInkHex: string;
  accentHex: string;
  primaryHex: string;
  eyebrow: string;
  footerTag: string;
  vegMark?: boolean;
  defaultTemplateId: TemplateId;
  defaultBrand: string;
  defaultSubtitle: string;
  defaultWeight: string;
  defaultFinish: MaterialFinishId;
  defaultStage: "daylight" | "warm" | "podium" | "dark";
}

export const PHOTO_ART_ASSETS: PhotoArtAsset[] = [
  {
    id: "coffee",
    label: "Estate Coffee",
    src: coffeeArtUrl,
    layout: "top-center",
    serifTitle: true,
    inkHex: "#ffffff",
    mutedInkHex: "#e6f5ec",
    accentHex: "#f5b856",
    primaryHex: "#064e3b",
    eyebrow: "SINGLE ORIGIN · 100% ARABICA",
    footerTag: "MEDIUM-DARK ROAST",
    vegMark: true,
    defaultTemplateId: "pouch",
    defaultBrand: "MALABAR ESTATE",
    defaultSubtitle: "Filter Coffee",
    defaultWeight: "250 g",
    defaultFinish: "matte",
    defaultStage: "daylight",
  },
  {
    id: "tonic",
    label: "Citrus Soda",
    src: tonicArtUrl,
    layout: "top-center",
    serifTitle: false,
    inkHex: "#ffffff",
    mutedInkHex: "#fff2e0",
    accentHex: "#ff7e29",
    primaryHex: "#1d3fa3",
    eyebrow: "SPARKLING · ZERO ADDED SUGAR",
    footerTag: "BLOOD ORANGE & TANGERINE",
    vegMark: false,
    defaultTemplateId: "can",
    defaultBrand: "SOLAR FIZZ",
    defaultSubtitle: "Blood Orange Soda",
    defaultWeight: "330 ml",
    defaultFinish: "gloss",
    defaultStage: "daylight",
  },
  {
    id: "cacao",
    label: "Molten Cacao",
    src: cacaoArtUrl,
    layout: "left-align",
    serifTitle: true,
    inkHex: "#fffaf2",
    mutedInkHex: "#f5dfc0",
    accentHex: "#f2b857",
    primaryHex: "#3a1019",
    eyebrow: "BEAN TO BAR · 72% CACAO",
    footerTag: "SALTED CARAMEL SWIRL",
    vegMark: true,
    defaultTemplateId: "bar",
    defaultBrand: "VELVET CACAO",
    defaultSubtitle: "Dark Caramel Bar",
    defaultWeight: "100 g",
    defaultFinish: "foil",
    defaultStage: "warm",
  },
  {
    id: "parfumerie",
    label: "Glow Serum",
    src: parfumerieArtUrl,
    layout: "top-center-dark",
    serifTitle: true,
    inkHex: "#0b3642",
    mutedInkHex: "#1f5968",
    accentHex: "#c9964c",
    primaryHex: "#0f4c5c",
    eyebrow: "CLINICAL BOTANICAL · NO. 04",
    footerTag: "VITAMIN C & EUCALYPTUS",
    vegMark: false,
    defaultTemplateId: "bottle",
    defaultBrand: "SOLIS GLOW",
    defaultSubtitle: "Radiance Serum",
    defaultWeight: "30 ml",
    defaultFinish: "gloss",
    defaultStage: "daylight",
  },
  {
    id: "matcha",
    label: "Kyoto Matcha",
    src: matchaArtUrl,
    layout: "top-center-dark",
    serifTitle: true,
    inkHex: "#203020",
    mutedInkHex: "#394d38",
    accentHex: "#9b8456",
    primaryHex: "#3f5038",
    eyebrow: "FIRST HARVEST · UJI, KYOTO",
    footerTag: "CEREMONIAL GRADE TEA",
    vegMark: false,
    defaultTemplateId: "tin",
    defaultBrand: "KURO MATCHA",
    defaultSubtitle: "Ceremonial Tea",
    defaultWeight: "100 g",
    defaultFinish: "matte",
    defaultStage: "podium",
  },
  {
    id: "espresso",
    label: "Atelier Roast",
    src: espressoArtUrl,
    layout: "top-center-dark",
    serifTitle: true,
    inkHex: "#231711",
    mutedInkHex: "#4d382b",
    accentHex: "#b57b3c",
    primaryHex: "#2b1d16",
    eyebrow: "SINGLE ESTATE · MICRO LOT",
    footerTag: "SLOW ROASTED RESERVE",
    vegMark: false,
    defaultTemplateId: "pouch",
    defaultBrand: "VELVET ROAST",
    defaultSubtitle: "Filter Coffee",
    defaultWeight: "250 g",
    defaultFinish: "matte",
    defaultStage: "warm",
  },
  {
    id: "malt",
    label: "Malt Drink",
    src: maltArtUrl,
    layout: "left-align",
    serifTitle: false,
    inkHex: "#ffffff",
    mutedInkHex: "#fee2e2",
    accentHex: "#facc15",
    primaryHex: "#8c1515",
    eyebrow: "ENERGY & STAMINA FORMULA",
    footerTag: "VITAMINS & BARLEY MALT",
    vegMark: true,
    defaultTemplateId: "tin",
    defaultBrand: "BOOST MAX",
    defaultSubtitle: "Chocolate Malt",
    defaultWeight: "500 g",
    defaultFinish: "gloss",
    defaultStage: "daylight",
  },
  {
    id: "mint",
    label: "Mint Care",
    src: mintArtUrl,
    layout: "top-center-dark",
    serifTitle: false,
    inkHex: "#0f3d3e",
    mutedInkHex: "#2d6a68",
    accentHex: "#0d9488",
    primaryHex: "#0f4c49",
    eyebrow: "CLINICAL ORAL CARE",
    footerTag: "FRESH PEPPERMINT GEL",
    vegMark: false,
    defaultTemplateId: "tube",
    defaultBrand: "MINT CORE",
    defaultSubtitle: "Herbal Toothpaste",
    defaultWeight: "150 g",
    defaultFinish: "gloss",
    defaultStage: "daylight",
  },
  {
    id: "serum",
    label: "Serum",
    src: serumArtUrl,
    layout: "left-align",
    serifTitle: true,
    inkHex: "#f8f4ea",
    mutedInkHex: "#cbd5e1",
    accentHex: "#d4a853",
    primaryHex: "#141821",
    eyebrow: "FORMULATION NO. 01",
    footerTag: "BOTANICAL NIGHT ELIXIR",
    vegMark: false,
    defaultTemplateId: "bottle",
    defaultBrand: "MAISON VEDA",
    defaultSubtitle: "Repair Serum",
    defaultWeight: "50 ml",
    defaultFinish: "matte",
    defaultStage: "dark",
  },
  {
    id: "spice",
    label: "Spices",
    src: spiceArtUrl,
    layout: "top-center",
    serifTitle: true,
    inkHex: "#fffaf0",
    mutedInkHex: "#f5dec4",
    accentHex: "#f59e0b",
    primaryHex: "#7c2d12",
    eyebrow: "100% WHOLE GROUND SPICES",
    footerTag: "KERALA HARVEST MASALA",
    vegMark: true,
    defaultTemplateId: "sachet",
    defaultBrand: "MALABAR SPICE",
    defaultSubtitle: "Garam Masala",
    defaultWeight: "100 g",
    defaultFinish: "kraft",
    defaultStage: "warm",
  },
  {
    id: "honey",
    label: "Raw Honey",
    src: honeyArtUrl,
    layout: "left-align",
    serifTitle: true,
    inkHex: "#2c1b0e",
    mutedInkHex: "#5c4028",
    accentHex: "#b45309",
    primaryHex: "#b86b14",
    eyebrow: "UNPROCESSED · WILDFLOWERS",
    footerTag: "SINGLE APIARY HARVEST",
    vegMark: true,
    defaultTemplateId: "jar",
    defaultBrand: "GOLDEN COMB",
    defaultSubtitle: "Forest Honey",
    defaultWeight: "500 g",
    defaultFinish: "matte",
    defaultStage: "podium",
  },
];

export function getPhotoArtAsset(id: PhotoArtId | null | undefined): PhotoArtAsset | null {
  if (!id) return null;
  return PHOTO_ART_ASSETS.find((a) => a.id === id) || null;
}

const imageCache = new Map<PhotoArtId, HTMLImageElement>();

export function loadPhotoArtImage(id: PhotoArtId): Promise<HTMLImageElement | null> {
  const existing = imageCache.get(id);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  const meta = getPhotoArtAsset(id);
  if (!meta) return Promise.resolve(null);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageCache.set(id, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = meta.src;
  });
}
