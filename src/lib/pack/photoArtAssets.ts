import type { MaterialFinishId, TemplateId } from "./industryCatalog";

const matchaArtUrl = "/art/matcha_editorial_art.jpg";
const espressoArtUrl = "/art/espresso_reserve_art.jpg";
const parfumerieArtUrl = "/art/parfumerie_silk_art.jpg";
const coffeeArtUrl = "/art/coffee_pack_art_1797698876247.webp";
const cacaoArtUrl = "/art/cacao_bar_art_1797698876755.webp";
const maltArtUrl = "/art/malt_tin_art_1797698876746.webp";
const mintArtUrl = "/art/mint_tube_art_1797698876066.webp";
const tonicArtUrl = "/art/tonic_can_art_1797698875148.webp";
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
    id: "matcha",
    label: "Kyoto Matcha",
    src: matchaArtUrl,
    layout: "top-center-dark",
    serifTitle: true,
    inkHex: "#263325",
    mutedInkHex: "#556452",
    accentHex: "#c4b08e",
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
    mutedInkHex: "#5f493b",
    accentHex: "#c99a62",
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
    id: "parfumerie",
    label: "Silk Botanical",
    src: parfumerieArtUrl,
    layout: "top-center-dark",
    serifTitle: true,
    inkHex: "#2a2018",
    mutedInkHex: "#6f5d4e",
    accentHex: "#c8a982",
    primaryHex: "#6f5942",
    eyebrow: "HAUTE BOTANIQUE · NO. 04",
    footerTag: "COLD-PRESSED ELIXIR",
    vegMark: false,
    defaultTemplateId: "bottle",
    defaultBrand: "MAISON SOLIS",
    defaultSubtitle: "Botanical Serum",
    defaultWeight: "30 ml",
    defaultFinish: "matte",
    defaultStage: "daylight",
  },
  {
    id: "coffee",
    label: "Coffee",
    src: coffeeArtUrl,
    layout: "top-center",
    serifTitle: true,
    inkHex: "#fcfaf4",
    mutedInkHex: "#e6dec9",
    accentHex: "#d4a853",
    primaryHex: "#14532d",
    eyebrow: "SINGLE ORIGIN · ESTATE LOT",
    footerTag: "MEDIUM-DARK ROAST",
    vegMark: true,
    defaultTemplateId: "pouch",
    defaultBrand: "MALABAR ROAST",
    defaultSubtitle: "Filter Coffee",
    defaultWeight: "250 g",
    defaultFinish: "matte",
    defaultStage: "podium",
  },
  {
    id: "cacao",
    label: "Chocolate",
    src: cacaoArtUrl,
    layout: "left-align",
    serifTitle: true,
    inkHex: "#fdf8f0",
    mutedInkHex: "#e2cfb5",
    accentHex: "#e5b057",
    primaryHex: "#4d2514",
    eyebrow: "BEAN TO BAR · 70% CACAO",
    footerTag: "SMALL BATCH RESERVE",
    vegMark: true,
    defaultTemplateId: "bar",
    defaultBrand: "CACAO NOIR",
    defaultSubtitle: "Dark Chocolate",
    defaultWeight: "100 g",
    defaultFinish: "foil",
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
    id: "tonic",
    label: "Craft Can",
    src: tonicArtUrl,
    layout: "top-center",
    serifTitle: false,
    inkHex: "#ffffff",
    mutedInkHex: "#dbeafe",
    accentHex: "#fb923c",
    primaryHex: "#172f72",
    eyebrow: "SPARKLING BOTANICAL",
    footerTag: "BLOOD ORANGE & ROSEMARY",
    vegMark: false,
    defaultTemplateId: "can",
    defaultBrand: "SOLAR BREW",
    defaultSubtitle: "Citrus Tonic",
    defaultWeight: "330 ml",
    defaultFinish: "foil",
    defaultStage: "podium",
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
