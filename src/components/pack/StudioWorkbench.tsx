"use client";

import dynamic from "next/dynamic";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Camera,
  Check,
  Download,
  Eye,
  FileCode2,
  FileJson,
  FileText,
  Grid3x3,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  Palette,
  RotateCcw,
  RotateCw,
  Ruler,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  Upload,
  User,
  Video,
  Plus,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type {
  CameraPresetId,
  PackConfig,
  PackStudioHandle,
  StageId,
  VideoStyleId,
} from "@/lib/pack/PackStudio";
import {
  INDUSTRY_FILTERS,
  MATERIAL_FINISHES,
  PACKAGING_CATALOG,
  formatDimensionsLabel,
  getTemplateMeta,
  type IndustryId,
  type MaterialFinishId,
  type TemplateId,
} from "@/lib/pack/industryCatalog";
import {
  DESIGN_STYLES,
  STUDIO_PALETTES,
  type LabelDesignStyle,
} from "@/lib/pack/designThemes";
import { PHOTO_ART_ASSETS, type PhotoArtId } from "@/lib/pack/photoArtAssets";
import { DESIGN_LIBRARY, type PackDesignPreset } from "@/lib/pack/designlibrary";
import {
  buildDielineSvg,
  dielineFileName,
  getDielineMeta,
} from "@/lib/pack/dieline";
import { buildDielineDxf, buildDielinePdf } from "@/lib/pack/dielineExport";
import { buildHtmlEmbedSnippet } from "@/lib/pack/htmlViewer";
import { getLangMeta, LABEL_LANGUAGES, type LabelLang } from "@/lib/pack/languages";
import { createStarterLayeredDoc, type LayeredDesignDoc } from "@/lib/pack/designLayers";
import { LayeredCanvasEditor } from "@/components/pack/LayeredCanvasEditor";
import {
  analyzeArtworkImage,
  type ArtworkAnalysis,
} from "@/lib/pack/artworkAnalysis";
import type {
  ArtworkFitMode,
  BackPrintMode,
  LogoPlateMode,
  LogoPosition,
} from "@/lib/pack/textures";
import { BrandLogo } from "@/components/brandlogo";
import { UpiCheckout } from "@/components/pack/UpiCheckout";
import type { UpiOrderItem } from "@/lib/pack/services";
import {
  getSession,
  resetPassword,
  signIn,
  signOut,
  signUp,
  type UnlockRecord,
  type UnlockTier,
  type UserRecord,
} from "@/lib/pack/userStore";
import {
  buildInvoiceMailto,
  openPrintableInvoice,
  type InvoiceData,
} from "@/lib/pack/invoice";
import { AiPhotoshootModal } from "@/components/pack/AiPhotoshootModal";
import { FrontProfileModal } from "@/components/pack/FrontProfileModal";

const PackStudio = dynamic(
  () => import("@/lib/pack/PackStudio").then((m) => m.PackStudio),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#151311]">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white/75 backdrop-blur">
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
          Initializing 3D studio…
        </div>
      </div>
    ),
  },
);

const AUTOSAVE_KEY = "wfs.studio.autosave.v7";
const HANDOFF_KEY = "wfs.studio.handoff";
const ORDERS_KEY = "wfs.orders.v1";
const CART_KEY = "wfs.studio.cart.v1";
const INVOICES_KEY = "wfs.studio.invoices.v1";

interface CartItem {
  id: string;
  kind?: "pack" | "logo-design";
  brand: string;
  templateName: string;
  dimensionsLabel: string;
  finishLabel: string;
  tier: UnlockTier;
  priceInr: number;
  thumbnail: string | null;
  config: PackConfig;
  paid?: boolean;
  orderRef?: string;
}

function buildInvoiceSnapshot(
  orderRef: string,
  utr: string,
  amountInr: number,
  customerName: string,
  customerPhone: string,
  customerEmail: string,
  items: UpiOrderItem[],
): InvoiceData {
  return {
    orderRef,
    utr,
    customerName,
    customerPhone,
    customerEmail,
    issuedAt: Date.now(),
    items,
    totalInr: amountInr,
  };
}

function makeCartItemId(): string {
  return `c${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

type InspectorTab = "shape" | "artwork" | "style" | "stage";
type ViewportMode = "3d" | "canvas" | "dieline";

const CURATED_PUBLIC_ART_IDS = new Set<PhotoArtId>([
  "coffee_pop",
  "coffee",
  "coffee_terracotta",
  "coffee_cobalt",
  "coffee_crimson",
  "coffee_obsidian",
  "tonic",
  "cacao",
  "parfumerie",
]);

const PORTRAIT_SHAPE_IDS = new Set<TemplateId>([
  "pouch",
  "sachet",
  "carton",
  "hexbox",
  "tube",
]);

const PHOTO_STYLES: Record<PhotoArtId, LabelDesignStyle> = {
  coffee_pop: "colorblock",
  coffee: "editorial",
  coffee_terracotta: "colorblock",
  coffee_cobalt: "bold",
  coffee_crimson: "heritage",
  coffee_obsidian: "luxe",
  matcha: "minimal",
  espresso: "editorial",
  parfumerie: "editorial",
  cacao: "heritage",
  malt: "bold",
  mint: "minimal",
  tonic: "colorblock",
  serum: "luxe",
  spice: "heritage",
  honey: "editorial",
};

interface CoffeeDesignOption {
  id: string;
  label: string;
  roast: string;
  swatch: string;
  brand: string;
  subtitle: string;
  weight: string;
  primaryHex: string;
  secondaryHex: string;
  style: LabelDesignStyle;
  finish: MaterialFinishId;
  stage: StageId;
  photoId: PhotoArtId | null;
}

const COFFEE_COLLECTION: CoffeeDesignOption[] = [
  {
    id: "sunlit-pop",
    label: "00 · Sunlit Pop (Flagship)",
    roast: "Modern Light",
    swatch: "linear-gradient(135deg, #f8f3e8 0%, #007f5f 48%, #ffb703 78%, #ff5a36 100%)",
    brand: "MALABAR",
    subtitle: "Filter Coffee",
    weight: "250 g",
    primaryHex: "#f6efe2",
    secondaryHex: "#ff5a36",
    style: "colorblock",
    finish: "matte",
    stage: "daylight",
    photoId: "coffee_pop",
  },
  {
    id: "malabar",
    label: "01 · Malabar Emerald",
    roast: "Medium-Dark",
    swatch: "linear-gradient(135deg, #042820 0%, #f5b856 100%)",
    brand: "MALABAR ESTATE",
    subtitle: "Filter Coffee",
    weight: "250 g",
    primaryHex: "#042820",
    secondaryHex: "#f5b856",
    style: "editorial",
    finish: "matte",
    stage: "daylight",
    photoId: "coffee",
  },
  {
    id: "terracotta",
    label: "02 · Terracotta Cherry",
    roast: "Medium",
    swatch: "linear-gradient(135deg, #8c2f14 0%, #f5c26b 100%)",
    brand: "TERRACOTTA ROAST",
    subtitle: "Whole Bean Coffee",
    weight: "250 g",
    primaryHex: "#8c2f14",
    secondaryHex: "#f5c26b",
    style: "colorblock",
    finish: "matte",
    stage: "daylight",
    photoId: "coffee_terracotta",
  },
  {
    id: "cobalt",
    label: "03 · Cobalt Cold Brew",
    roast: "Cold Steep",
    swatch: "linear-gradient(135deg, #0d2670 0%, #ffd166 100%)",
    brand: "COBALT BREW",
    subtitle: "Cold Brew Grind",
    weight: "250 g",
    primaryHex: "#0d2670",
    secondaryHex: "#ffd166",
    style: "bold",
    finish: "gloss",
    stage: "daylight",
    photoId: "coffee_cobalt",
  },
  {
    id: "crimson",
    label: "04 · Crimson Spiced",
    roast: "Heritage Filter",
    swatch: "linear-gradient(135deg, #5b0d1b 0%, #f3c777 100%)",
    brand: "MADRAS RUBY",
    subtitle: "Heritage Filter",
    weight: "250 g",
    primaryHex: "#5b0d1b",
    secondaryHex: "#f3c777",
    style: "heritage",
    finish: "matte",
    stage: "warm",
    photoId: "coffee_crimson",
  },
  {
    id: "obsidian",
    label: "05 · Midnight Espresso",
    roast: "Dark Foil",
    swatch: "linear-gradient(135deg, #121110 0%, #e6974e 100%)",
    brand: "NOIR ESPRESSO",
    subtitle: "Dark Roast Blend",
    weight: "250 g",
    primaryHex: "#121110",
    secondaryHex: "#e6974e",
    style: "luxe",
    finish: "foil",
    stage: "daylight",
    photoId: "coffee_obsidian",
  },
  {
    id: "atelier",
    label: "06 · Atelier Linen",
    roast: "Micro-Lot",
    swatch: "linear-gradient(135deg, #f3ece1 0%, #b57b3c 100%)",
    brand: "VELVET ROAST",
    subtitle: "Single Estate",
    weight: "250 g",
    primaryHex: "#2b1d16",
    secondaryHex: "#b57b3c",
    style: "editorial",
    finish: "matte",
    stage: "warm",
    photoId: "espresso",
  },
  {
    id: "saffron",
    label: "07 · Saffron House",
    roast: "80:20 Chicory",
    swatch: "linear-gradient(135deg, #9a4a0a 0%, #fde68a 100%)",
    brand: "SAFFRON ROAST",
    subtitle: "Classic Filter",
    weight: "500 g",
    primaryHex: "#9a4a0a",
    secondaryHex: "#f5c26b",
    style: "split",
    finish: "kraft",
    stage: "daylight",
    photoId: null,
  },
  {
    id: "nilgiri",
    label: "08 · Nilgiri Pine",
    roast: "Light Floral",
    swatch: "linear-gradient(135deg, #144232 0%, #a7f3d0 100%)",
    brand: "NILGIRI RESERVE",
    subtitle: "Washed Arabica",
    weight: "250 g",
    primaryHex: "#144232",
    secondaryHex: "#d4c39c",
    style: "swiss",
    finish: "matte",
    stage: "daylight",
    photoId: null,
  },
  {
    id: "coorg",
    label: "09 · Coorg Berry",
    roast: "Honey Process",
    swatch: "linear-gradient(135deg, #4e1d36 0%, #f5b7a5 100%)",
    brand: "COORG HONEY",
    subtitle: "Fruity Pour-Over",
    weight: "250 g",
    primaryHex: "#4e1d36",
    secondaryHex: "#f5b7a5",
    style: "colorblock",
    finish: "matte",
    stage: "daylight",
    photoId: null,
  },
  {
    id: "volcanic",
    label: "10 · Volcanic Gold",
    roast: "Extra Strong",
    swatch: "linear-gradient(135deg, #1c2329 0%, #f5a623 100%)",
    brand: "VOLCANIC ROAST",
    subtitle: "Morning Espresso",
    weight: "500 g",
    primaryHex: "#1c2329",
    secondaryHex: "#f5a623",
    style: "bold",
    finish: "foil",
    stage: "daylight",
    photoId: null,
  },
];

const STAGE_OPTIONS: { id: StageId; label: string; swatch: string }[] = [
  {
    id: "daylight",
    label: "Studio White",
    swatch: "linear-gradient(160deg, #ffffff 0%, #eae8e3 100%)",
  },
  {
    id: "podium",
    label: "Stone Sweep",
    swatch: "linear-gradient(160deg, #f5f2ec 0%, #ddd7cc 100%)",
  },
  {
    id: "warm",
    label: "Warm Linen",
    swatch: "linear-gradient(160deg, #faf1e5 0%, #e2d1ba 100%)",
  },
  {
    id: "dark",
    label: "Obsidian",
    swatch: "linear-gradient(160deg, #4a3b30 0%, #0d0a08 100%)",
  },
];

const CAMERA_OPTIONS: { id: CameraPresetId; label: string }[] = [
  { id: "hero", label: "3/4" },
  { id: "front", label: "Front" },
  { id: "back", label: "Back" },
  { id: "top", label: "Top" },
];

const RESOLUTION_PRESETS = [
  { id: "hd", label: "HD · 1280×960", width: 1280, height: 960 },
  { id: "2k", label: "2K · 2000×1500", width: 2000, height: 1500 },
  { id: "4k", label: "4K · 3600×2700", width: 3600, height: 2700 },
] as const;

const FINISH_HINTS: Record<MaterialFinishId, string> = {
  matte: "Soft paper grain, low glare",
  gloss: "Laminated retail sheen",
  kraft: "Tactile natural fibre bump",
  foil: "Metallic sheen & sharp highlights",
};

function defaultConfig(): PackConfig {
  const hero = PHOTO_ART_ASSETS.find((a) => a.id === "coffee_pop") ?? PHOTO_ART_ASSETS[0];
  return {
    templateId: hero.defaultTemplateId,
    brandName: hero.defaultBrand,
    subtitle: hero.defaultSubtitle,
    weightText: hero.defaultWeight,
    finishId: hero.defaultFinish,
    designStyle: PHOTO_STYLES[hero.id],
    accentHex: hero.primaryHex,
    secondaryHex: hero.accentHex,
    photoId: hero.id,
    stage: "daylight",
    logoDataUrl: null,
    artworkDataUrl: null,
    backArtworkDataUrl: null,
    backMode: "auto",
    fitMode: "cover",
    artScale: 1,
    showSafeZones: false,
    transparentBg: false,
    dimensions: null,
  };
}

function readInitialConfig(): PackConfig {
  if (typeof window === "undefined") return defaultConfig();
  try {
    const handoff = window.sessionStorage.getItem(HANDOFF_KEY);
    if (handoff) {
      window.sessionStorage.removeItem(HANDOFF_KEY);
      return { ...defaultConfig(), ...(JSON.parse(handoff) as Partial<PackConfig>) };
    }
    const saved = window.localStorage.getItem(AUTOSAVE_KEY);
    if (saved) {
      return { ...defaultConfig(), ...(JSON.parse(saved) as Partial<PackConfig>) };
    }
  } catch {
    // Ignore malformed saved state and fall back to default.
  }
  return defaultConfig();
}

function buildUnlockRecord(
  tier: UnlockTier,
  orderRef: string,
  utr: string,
  amountInr: number,
  packLabel: string,
): UnlockRecord {
  const ts = Date.now();
  return { id: `u${ts}`, tier, orderRef, utr, amountInr, packLabel, unlockedAt: ts };
}

const SEARCH_SYNONYMS: Record<string, string[]> = {
  coffee: ["coffe", "cofe", "cafe", "bean", "roast", "espresso", "brew", "arabica", "filter", "cold", "kapi", "caffeine", "pouch"],
  tea: ["chai", "matcha", "oolong", "green", "herbal", "leaf", "tin", "infusion", "darjeeling", "assam"],
  chocolate: ["choc", "choco", "cacao", "cocoa", "bar", "caramel", "candy", "sweet", "dark", "dessert"],
  skincare: ["skin", "serum", "glow", "oil", "face", "cream", "balm", "spf", "beauty", "cosmetic", "dropper", "lotion", "shampoo", "wash", "cleanser"],
  drink: ["soda", "juice", "can", "cola", "tonic", "fizz", "spritz", "beverage", "water", "energy", "citrus", "orange"],
  spice: ["masala", "haldi", "turmeric", "chilli", "pepper", "cardamom", "herb", "kitchen", "sachet", "food"],
  honey: ["jar", "jam", "ghee", "syrup", "sweet", "wild", "organic", "forest", "food"],
  wellness: ["protein", "gym", "vitamin", "supplement", "health", "medicine", "collagen", "magnesium", "tub", "caps"],
  gift: ["box", "perfume", "incense", "home", "candle", "hamper", "luxury", "bag", "tote", "mailer"],
};

function expandSearchTerms(rawQuery: string): string[] {
  const tokens = rawQuery
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  const terms = new Set<string>(tokens);
  for (const tok of tokens) {
    for (const [canonical, alts] of Object.entries(SEARCH_SYNONYMS)) {
      if (
        canonical.includes(tok) ||
        tok.includes(canonical) ||
        alts.some((a) => a.startsWith(tok) || tok.startsWith(a))
      ) {
        terms.add(canonical);
        for (const a of alts) terms.add(a);
      }
    }
  }
  return Array.from(terms);
}

function isNearMatch(word: string, haystack: string): boolean {
  if (haystack.includes(word)) return true;
  if (word.length < 3) return false;
  // Forgiving subsequence/prefix check so typos like "coffe" or "chocl" still match!
  const prefix = word.slice(0, Math.max(3, word.length - 1));
  if (haystack.includes(prefix)) return true;
  const hayWords = haystack.split(/[^a-z0-9]+/);
  return hayWords.some((hw) => {
    if (Math.abs(hw.length - word.length) > 2) return false;
    let mismatches = 0;
    let i = 0;
    let j = 0;
    while (i < word.length && j < hw.length) {
      if (word[i] === hw[j]) {
        i++;
        j++;
      } else {
        mismatches++;
        if (mismatches > 2) return false;
        if (word.length > hw.length) i++;
        else if (hw.length > word.length) j++;
        else {
          i++;
          j++;
        }
      }
    }
    return mismatches + (word.length - i) + (hw.length - j) <= 2;
  });
}

function scoreSearchItem(rawQuery: string, fields: string): number {
  const hay = fields.toLowerCase();
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;
  if (hay.includes(q)) return 100;
  const directTokens = q.split(/\s+/).filter(Boolean);
  let score = 0;
  for (const t of directTokens) {
    if (hay.includes(t)) score += 45;
    else if (isNearMatch(t, hay)) score += 25;
  }
  const expanded = expandSearchTerms(q);
  for (const term of expanded) {
    if (hay.includes(term)) score += 8;
  }
  return score;
}

export function StudioWorkbench() {
  const [config, setConfig] = useState<PackConfig>(defaultConfig);
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<UserRecord | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup" | "reset">("signin");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [unlocks, setUnlocks] = useState<UnlockRecord[]>([]);
  const [adminBypass, setAdminBypass] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiMode, setAiMode] = useState<"photo" | "flat-label">("flat-label");
  const [profileOpen, setProfileOpen] = useState(false);
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);
  const [checkoutSource, setCheckoutSource] = useState<"single" | "cart">("single");
  const [checkoutTier, setCheckoutTier] = useState<UnlockTier | null>(null);
  const [tab, setTab] = useState<InspectorTab>("shape");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewportMode>("3d");
  const [industry, setIndustry] = useState<IndustryId>("all");
  const [preset, setPreset] = useState<CameraPresetId>("hero");
  const [spin, setSpin] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [resolutionId, setResolutionId] = useState<(typeof RESOLUTION_PRESETS)[number]["id"]>("2k");
  const [exportTransparent, setExportTransparent] = useState(false);
  const [videoStyle, setVideoStyle] = useState<VideoStyleId>("turntable");
  const [videoRes, setVideoRes] = useState<"720p" | "1080p" | "2k">("1080p");
  const [includeArtInDieline, setIncludeArtInDieline] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [logoMode, setLogoMode] = useState<"none" | "upload" | "need">("none");
  const [analysis, setAnalysis] = useState<ArtworkAnalysis | null>(null);

  const studioRef = useRef<PackStudioHandle>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const existingUser = getSession();
      if (existingUser) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setSession(existingUser);
      }
      const rawOrders = window.localStorage.getItem(ORDERS_KEY);
      if (rawOrders) {
        setUnlocks(JSON.parse(rawOrders) as UnlockRecord[]);
      }
      const rawCart = window.localStorage.getItem(CART_KEY);
      if (rawCart) {
        setCart(JSON.parse(rawCart) as CartItem[]);
      }
      const rawInv = window.localStorage.getItem(INVOICES_KEY);
      if (rawInv) {
        setInvoices(JSON.parse(rawInv) as InvoiceData[]);
      }
      setAdminBypass(window.localStorage.getItem("wfs.admin.bypass.v1") === "1");
    } catch {
      // ignore corrupted orders
    }
    setConfig(readInitialConfig());
    setHydrated(true);
  }, []);

  const hasRenderUnlock =
    adminBypass || unlocks.some((u) => u.tier === "render" || u.tier === "bundle");
  const hasBundleUnlock = adminBypass || unlocks.some((u) => u.tier === "bundle");

  useEffect(() => {
    if (!hydrated) return;
    try {
      const { ...serializable } = config;
      window.localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(serializable));
    } catch {
      // Quota exceeded (e.g. very large artwork image) — keep working in memory.
    }
  }, [config, hydrated]);

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  const patch = (next: Partial<PackConfig>) =>
    setConfig((prev) => ({ ...prev, ...next }));

  const meta = useMemo(() => getTemplateMeta(config.templateId), [config.templateId]);
  const activeDims = useMemo(
    () =>
      config.dimensions ?? {
        widthMm: meta.widthMm,
        heightMm: meta.heightMm,
        depthMm: meta.depthMm,
      },
    [config.dimensions, meta],
  );
  const dimLabel = useMemo(
    () =>
      formatDimensionsLabel(
        activeDims.widthMm,
        activeDims.heightMm,
        activeDims.depthMm,
        meta.dimensionMode,
      ),
    [activeDims, meta.dimensionMode],
  );
  const dielineMeta = useMemo(
    () => getDielineMeta(config.templateId, activeDims),
    [config.templateId, activeDims],
  );
  const dielineSvg = useMemo(
    () =>
      buildDielineSvg(config.templateId, activeDims, {
        brandName: config.brandName || meta.defaultBrand,
        subtitle: config.subtitle || meta.defaultSubtitle,
        frontArtworkDataUrl: includeArtInDieline ? config.artworkDataUrl : null,
      }),
    [
      config.templateId,
      activeDims,
      config.brandName,
      config.subtitle,
      config.artworkDataUrl,
      includeArtInDieline,
      meta.defaultBrand,
      meta.defaultSubtitle,
    ],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return null;

    const coffeeHits = COFFEE_COLLECTION.map((c) => ({
      kind: "coffee" as const,
      id: `cf-${c.id}`,
      title: c.label,
      meta: `Coffee · ${c.roast} · ${c.finish}`,
      swatch: c.swatch,
      score: scoreSearchItem(q, `coffee coffe pouch ${c.label} ${c.brand} ${c.subtitle} ${c.roast} ${c.finish}`),
      apply: () =>
        patch({
          templateId: "pouch",
          photoId: c.photoId,
          designStyle: c.style,
          brandName: c.brand,
          subtitle: c.subtitle,
          weightText: c.weight,
          accentHex: c.primaryHex,
          secondaryHex: c.secondaryHex,
          finishId: c.finish,
          stage: c.stage,
          artworkDataUrl: null,
          dimensions: null,
        }),
    })).filter((x) => x.score > 0);

    const presetHits = DESIGN_LIBRARY.map((p) => ({
      kind: "preset" as const,
      id: `pr-${p.id}`,
      title: p.name,
      meta: `${p.category} · ${getTemplateMeta(p.templateId).shortName}`,
      swatch: `linear-gradient(135deg, ${p.accentHex} 0%, ${p.secondaryHex} 100%)`,
      score: scoreSearchItem(q, `${p.name} ${p.brand} ${p.subtitle} ${p.category} ${p.templateId} ${p.finish} ${getTemplateMeta(p.templateId).name}`),
      apply: () =>
        patch({
          templateId: p.templateId,
          photoId: p.photoId,
          designStyle: p.designStyle,
          brandName: p.brand,
          subtitle: p.subtitle,
          weightText: p.weight,
          accentHex: p.accentHex,
          secondaryHex: p.secondaryHex,
          finishId: p.finish,
          stage: p.stage,
          artworkDataUrl: null,
          dimensions: null,
        }),
    })).filter((x) => x.score > 0);

    const artHits = PHOTO_ART_ASSETS.map((a) => ({
      kind: "art" as const,
      id: `ar-${a.id}`,
      title: a.label,
      meta: `${a.defaultBrand} · ${getTemplateMeta(a.defaultTemplateId).shortName}`,
      img: a.src,
      score: scoreSearchItem(q, `${a.label} ${a.defaultBrand} ${a.defaultSubtitle} ${a.eyebrow} ${a.footerTag} ${a.defaultTemplateId}`),
      apply: () =>
        patch({
          photoId: a.id,
          templateId: a.defaultTemplateId,
          brandName: a.defaultBrand,
          subtitle: a.defaultSubtitle,
          weightText: a.defaultWeight,
          finishId: a.defaultFinish,
          stage: a.defaultStage,
          designStyle: PHOTO_STYLES[a.id],
          accentHex: a.primaryHex,
          secondaryHex: a.accentHex,
          artworkDataUrl: null,
          dimensions: null,
        }),
    })).filter((x) => x.score > 0);

    const shapeHits = PACKAGING_CATALOG.map((t) => ({
      kind: "shape" as const,
      id: `sh-${t.id}`,
      title: t.name,
      meta: `Shape · ${t.dimensionsLabel}`,
      swatch: `linear-gradient(135deg, ${t.defaultHex} 0%, #3a3530 100%)`,
      score: scoreSearchItem(q, `${t.name} ${t.shortName} ${t.industry} ${t.industryLabel} ${t.defaultBrand} ${t.defaultSubtitle} ${t.id}`),
      apply: () => patch({ templateId: t.id, dimensions: null }),
    })).filter((x) => x.score > 0);

    const merged = [...coffeeHits, ...artHits, ...presetHits, ...shapeHits].sort(
      (a, b) => b.score - a.score,
    );
    const seenTitles = new Set<string>();
    const deduped = merged.filter((item) => {
      const key = item.title.toLowerCase();
      if (seenTitles.has(key)) return false;
      seenTitles.add(key);
      return true;
    });

    if (deduped.length > 0) {
      return { exact: true, items: deduped.slice(0, 18) };
    }

    // Non-strict fallback: always offer popular picks so user is never stuck!
    return {
      exact: false,
      items: COFFEE_COLLECTION.slice(0, 4).map((c) => ({
        kind: "coffee" as const,
        id: `fb-${c.id}`,
        title: c.label,
        meta: `Popular · ${c.roast}`,
        swatch: c.swatch,
        score: 0,
        apply: () =>
          patch({
            templateId: "pouch",
            photoId: c.photoId,
            designStyle: c.style,
            brandName: c.brand,
            subtitle: c.subtitle,
            weightText: c.weight,
            accentHex: c.primaryHex,
            secondaryHex: c.secondaryHex,
            finishId: c.finish,
            stage: c.stage,
            artworkDataUrl: null,
            dimensions: null,
          }),
      })),
    };
  }, [searchQuery]);

  const filteredTemplates = useMemo(
    () =>
      industry === "all"
        ? PACKAGING_CATALOG
        : PACKAGING_CATALOG.filter((t) => t.industry === industry),
    [industry],
  );

  const finishLabel = useMemo(
    () => MATERIAL_FINISHES.find((f) => f.id === config.finishId)?.label ?? "Matte",
    [config.finishId],
  );

  const selectTemplate = (templateId: TemplateId) => {
    setConfig((prev) => ({
      ...prev,
      templateId,
      dimensions: null,
    }));
    setSpin(false);
    setPreset("hero");
  };

  const applyLibraryPreset = (p: PackDesignPreset) => {
    setConfig((prev) => ({
      ...prev,
      templateId: p.templateId,
      brandName: p.brand,
      subtitle: p.subtitle,
      weightText: p.weight,
      finishId: p.finish,
      designStyle: p.designStyle,
      accentHex: p.accentHex,
      secondaryHex: p.secondaryHex,
      photoId: p.photoId,
      stage: p.stage,
      artworkDataUrl: null,
      dimensions: null,
    }));
    setAnalysis(null);
    setPreset("hero");
    setSpin(false);
    notify(`Loaded “${p.name}”`);
  };

  const updateDimension = (key: "widthMm" | "heightMm" | "depthMm", raw: number) => {
    const min = key === "depthMm" ? 10 : 20;
    const clamped = Math.max(min, Math.min(600, Math.round(raw) || min));
    setConfig((prev) => {
      const m = getTemplateMeta(prev.templateId);
      const base = prev.dimensions ?? {
        widthMm: m.widthMm,
        heightMm: m.heightMm,
        depthMm: m.depthMm,
      };
      const next = { ...base, [key]: clamped };
      if (m.dimensionMode === "round" && key === "widthMm") {
        next.depthMm = clamped;
      }
      return { ...prev, dimensions: next };
    });
  };

  const handleFrontArtworkFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Please choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("Image is over 10 MB — please use a smaller file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      patch({ artworkDataUrl: dataUrl });
      setTab("artwork");
      setViewMode("3d");
      const img = new Image();
      img.onload = () => {
        const result = analyzeArtworkImage(img);
        setAnalysis(result);
        notify("Artwork wrapped! Smart palette & shape suggestion ready.");
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const applySmartAnalysis = () => {
    if (!analysis) return;
    patch({
      accentHex: analysis.dominantHex,
      secondaryHex: analysis.secondaryHex,
      templateId: analysis.suggestedTemplate,
      dimensions: null,
      stage: analysis.isDarkBackground ? "dark" : config.stage,
    });
    notify(`Applied palette & switched to ${getTemplateMeta(analysis.suggestedTemplate).shortName}`);
  };

  const handleBackArtworkFile = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Please choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("Back image is over 10 MB — please use a smaller file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      patch({ backArtworkDataUrl: String(reader.result), backMode: "custom" });
      setPreset("back");
      setViewMode("3d");
      notify("Back panel artwork updated.");
    };
    reader.readAsDataURL(file);
  };

  const handleLogoFile = (file: File | null) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      notify("Logo is over 4 MB — please use a smaller image.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      patch({ logoDataUrl: String(reader.result) });
      notify("Logo placed on label.");
    };
    reader.readAsDataURL(file);
  };

  const slug =
    (config.brandName || meta.defaultBrand || "pack")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 28) || "pack";

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const handleExportPng = (forceTransparent?: boolean, forceWatermark?: boolean) => {
    if (viewMode !== "3d") setViewMode("3d");
    const watermark = forceWatermark ?? !hasRenderUnlock;
    const res =
      RESOLUTION_PRESETS.find((r) => r.id === resolutionId) ?? RESOLUTION_PRESETS[1];
    const transparent = forceTransparent ?? (watermark ? false : exportTransparent);
    studioRef.current?.exportPng({
      width: watermark ? 1280 : res.width,
      height: watermark ? 960 : res.height,
      transparent,
      watermark,
      filenameSuffix: watermark
        ? "preview-watermarked"
        : transparent
          ? `${res.id}-cutout`
          : `${res.id}-render`,
    });
    notify(
      watermark
        ? "Watermarked preview PNG downloaded."
        : `Exported clean ${res.label}${transparent ? " (transparent)" : ""}`,
    );
  };

  const handleExportProofSheet = () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 bundle to unlock clean proof sheets.");
      return;
    }
    if (viewMode !== "3d") setViewMode("3d");
    studioRef.current?.exportProofSheet(false);
    notify("Clean 4-angle proof sheet downloaded.");
  };

  const handleExportGlb = async () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 bundle to unlock the 3D .GLB model.");
      return;
    }
    if (!studioRef.current) return;
    try {
      setBusyAction("glb");
      await studioRef.current.exportGlb();
      notify("3D model (.GLB) downloaded.");
    } catch {
      notify("Could not export 3D model. Try again after switching to 3D view.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportVideo = async () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 Full Pack to unlock clean studio videos.");
      return;
    }
    if (!studioRef.current) return;
    const dims =
      videoRes === "2k"
        ? { width: 2560, height: 1440 }
        : videoRes === "1080p"
          ? { width: 1920, height: 1080 }
          : { width: 1280, height: 720 };
    try {
      setBusyAction("video");
      notify(`Recording 5s ${videoRes.toUpperCase()} ${videoStyle} video… keep this tab active.`);
      const res = await studioRef.current.exportVideo({
        ...dims,
        style: videoStyle,
        durationMs: 5000,
        fps: 30,
        watermark: false,
      });
      notify(`Video downloaded (${res.resTag.toUpperCase()} .${res.ext.toUpperCase()})!`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not record video in this browser.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportDieline = () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 bundle to unlock the 1:1 dieline SVG.");
      return;
    }
    const blob = new Blob([dielineSvg], { type: "image/svg+xml;charset=utf-8" });
    downloadBlob(blob, dielineFileName(config.templateId, activeDims));
    notify("Dieline SVG downloaded.");
  };

  const handleExportDielinePdf = () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 Full Pack to unlock the 1:1 print PDF dieline.");
      return;
    }
    const base = dielineFileName(config.templateId, activeDims).replace(/\.svg$/i, ".pdf");
    const blob = buildDielinePdf(dielineSvg, `${config.brandName || "Pack"} — ${config.templateId}`);
    downloadBlob(blob, base);
    notify("1:1 Vector Print PDF dieline downloaded.");
  };

  const handleExportDielineDxf = () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 Full Pack to unlock the AutoCAD DXF dieline.");
      return;
    }
    const base = dielineFileName(config.templateId, activeDims).replace(/\.svg$/i, ".dxf");
    const blob = new Blob([buildDielineDxf(dielineSvg)], { type: "application/dxf;charset=utf-8" });
    downloadBlob(blob, base);
    notify("AutoCAD .DXF dieline (CUT & CREASE layers) downloaded.");
  };

  const handleExportObj = () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 Full Pack to unlock the .OBJ 3D model.");
      return;
    }
    if (!studioRef.current) return;
    studioRef.current.exportObj();
    notify("3D model (.OBJ) downloaded.");
  };

  const handleExportHtmlViewer = () => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 Full Pack to unlock the interactive HTML 3D embed.");
      return;
    }
    const slug = (config.brandName || "pack").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const html = buildHtmlEmbedSnippet({
      brandName: config.brandName || "Pack",
      glbFilename: `${slug}-3d-pack.glb`,
      subtitle: config.subtitle,
    });
    downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), `${slug}-3d-viewer.html`);
    notify("Interactive 3D HTML viewer downloaded (host alongside your .GLB).");
  };

  const handleExportFlat = (side: "front" | "back") => {
    if (!hasBundleUnlock) {
      setExportOpen(true);
      notify("Pay ₹499 bundle to unlock flat print labels.");
      return;
    }
    studioRef.current?.exportFlatArtwork(side, false);
    notify(`${side === "front" ? "Front" : "Back"} flat label PNG downloaded.`);
  };

  const persistCart = (next: CartItem[]) => {
    setCart(next);
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors (e.g. many large artwork images)
    }
  };

  const unpaidCart = useMemo(() => cart.filter((item) => !item.paid), [cart]);
  const cartTotal = useMemo(
    () => unpaidCart.reduce((sum, item) => sum + item.priceInr, 0),
    [unpaidCart],
  );

  const addCurrentToCart = (tier: UnlockTier = "bundle") => {
    const thumb = studioRef.current?.captureThumbnail() ?? null;
    const item: CartItem = {
      id: makeCartItemId(),
      kind: "pack",
      brand: (config.brandName || meta.defaultBrand).toUpperCase(),
      templateName: meta.shortName,
      dimensionsLabel: dimLabel,
      finishLabel,
      tier,
      priceInr: tier === "bundle" ? 499 : 99,
      thumbnail: thumb,
      config: { ...config },
    };
    persistCart([item, ...cart].slice(0, 20));
    setCartOpen(true);
    notify(`Added ${item.brand} to cart.`);
  };

  const addLogoDesignToCart = () => {
    const existing = cart.find((i) => i.kind === "logo-design" && !i.paid);
    if (existing) {
      setCartOpen(true);
      notify("Logo design order is already in your cart.");
      return;
    }
    const brandLabel = (config.brandName || meta.defaultBrand).toUpperCase();
    const item: CartItem = {
      id: makeCartItemId(),
      kind: "logo-design",
      brand: `${brandLabel} — Logo Design`,
      templateName: "Custom Brand Logo",
      dimensionsLabel: "Vector SVG + PNG + PDF",
      finishLabel: "2 concepts · 2 revisions",
      tier: "bundle",
      priceInr: 499,
      thumbnail: null,
      config: { ...config },
    };
    persistCart([item, ...cart].slice(0, 20));
    setCartOpen(true);
    notify("Brand Logo Design (₹499) added to cart.");
  };

  const removeCartItem = (id: string) => {
    persistCart(cart.filter((item) => item.id !== id));
  };

  const updateCartItemTier = (id: string, tier: UnlockTier) => {
    persistCart(
      cart.map((item) =>
        item.id === id
          ? { ...item, tier, priceInr: tier === "bundle" ? 499 : 99 }
          : item,
      ),
    );
  };

  const loadCartItemIntoStudio = (item: CartItem) => {
    setConfig({ ...defaultConfig(), ...item.config });
    setViewMode("3d");
    setPreset("hero");
    setCartOpen(false);
    notify(`Loaded ${item.brand} (${item.templateName}) in 3D.`);
  };

  const startCartCheckout = () => {
    if (unpaidCart.length === 0) return;
    setCartOpen(false);
    setCheckoutSource("cart");
    setCheckoutTier(unpaidCart.some((i) => i.tier === "bundle") ? "bundle" : "render");
  };

  const startUnlockCheckout = (tier: UnlockTier) => {
    setExportOpen(false);
    setCheckoutSource("single");
    setCheckoutTier(tier);
  };

  const checkoutItems: UpiOrderItem[] = useMemo(() => {
    if (!checkoutTier) return [];
    if (checkoutSource === "cart") {
      return unpaidCart.map((item) => ({
        id: item.id,
        title: `${item.brand} · ${item.templateName}`,
        subtitle: `${item.tier === "bundle" ? "Full Bundle" : "Clean Render"} · ${item.dimensionsLabel} · ${item.finishLabel}`,
        priceInr: item.priceInr,
      }));
    }
    const packLabel = `${(config.brandName || meta.defaultBrand).toUpperCase()} · ${meta.shortName} (${dimLabel})`;
    if (checkoutTier === "render") {
      return [
        {
          id: `render-${meta.id}`,
          title: "Single Clean Studio Render",
          subtitle: `${packLabel} · Watermark-free HD/2K/4K PNG & Cutout`,
          priceInr: 99,
        },
      ];
    }
    return [
      {
        id: `bundle-${meta.id}`,
        title: "Full Pack Download Bundle",
        subtitle: `${packLabel} · 4K PNG, Proof Sheet, SVG Dieline, .GLB 3D & Flat Art`,
        priceInr: 499,
      },
    ];
  }, [
    checkoutTier,
    checkoutSource,
    unpaidCart,
    config.brandName,
    meta.defaultBrand,
    meta.id,
    meta.shortName,
    dimLabel,
  ]);

  const handlePaymentConfirm = (info: {
    orderRef: string;
    utr: string;
    amountInr: number;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
  }) => {
    if (!checkoutTier) return;
    const invoiceItems = checkoutItems;
    if (checkoutSource === "cart") {
      const updated = cart.map((item) =>
        item.paid ? item : { ...item, paid: true, orderRef: info.orderRef },
      );
      persistCart(updated);
    }
    const packLabel = `${(config.brandName || meta.defaultBrand).toUpperCase()} · ${meta.shortName}`;
    const rec = buildUnlockRecord(
      checkoutTier,
      info.orderRef,
      info.utr,
      info.amountInr,
      packLabel,
    );
    const next = [rec, ...unlocks].slice(0, 50);
    setUnlocks(next);
    try {
      window.localStorage.setItem(ORDERS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }

    const inv = buildInvoiceSnapshot(
      info.orderRef,
      info.utr,
      info.amountInr,
      info.customerName,
      info.customerPhone,
      info.customerEmail,
      invoiceItems,
    );
    const nextInvoices = [inv, ...invoices].slice(0, 25);
    setInvoices(nextInvoices);
    try {
      window.localStorage.setItem(INVOICES_KEY, JSON.stringify(nextInvoices));
    } catch {
      // ignore storage errors
    }
    setActiveInvoice(inv);
    setCheckoutTier(null);
    notify("Payment recorded! Your invoice & clean files are ready.");
  };

  const handleExportProjectJson = () => {
    const payload = JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), config },
      null,
      2,
    );
    const blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    downloadBlob(blob, `${slug}-project.wfs.json`);
    notify("Project file saved (.wfs.json).");
  };

  const handleImportProjectJson = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          config?: Partial<PackConfig>;
        } & Partial<PackConfig>;
        const nextCfg = parsed.config ?? parsed;
        if (!nextCfg.templateId) throw new Error("Invalid project file");
        setConfig({ ...defaultConfig(), ...nextCfg });
        setAnalysis(null);
        setPreset("hero");
        setSpin(false);
        notify("Project loaded.");
      } catch {
        notify("Invalid .wfs.json project file.");
      }
    };
    reader.readAsText(file);
  };

  const handleAuthSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const email = authEmail.trim().toLowerCase();
      if (!email) throw new Error("Enter your email.");
      if (authPassword.length < 4) throw new Error("Password must be at least 4 characters.");
      const user =
        authMode === "signup"
          ? signUp(email, authName.trim() || email.split("@")[0], authPassword)
          : authMode === "reset"
            ? resetPassword(email, authPassword)
            : signIn(email, authPassword);
      setSession(user);
      setAuthPassword("");
      setAuthOpen(false);
      notify(
        authMode === "reset"
          ? "Password reset & signed in."
          : `Signed in as ${user.name}.`,
      );
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not sign in.");
    }
  };

  const resetAll = () => {
    setConfig(defaultConfig());
    setAnalysis(null);
    setPreset("hero");
    setSpin(false);
    notify("Reset to default pack.");
  };

  if (!hydrated) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#111010] text-sm text-white/60">
        Loading 3D studio…
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#111010] text-[#f4efe7] lg:h-screen lg:overflow-hidden">
      {/* ---------------- Top Workbench Bar ---------------- */}
      {adminBypass && (
        <div className="flex shrink-0 items-center justify-center gap-3 bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white">
          <span>Admin Test Bypass ON — all exports unlocked in this browser</span>
          <a href="/admin" className="underline hover:text-[#141210]">
            Manage in /admin
          </a>
        </div>
      )}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#171514] px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <a
            href="https://www.wingsforshare.com"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
            aria-label="WingsForShare"
          >
            <span className="inline-flex rounded-lg bg-[#f4efe7] px-2 py-1">
              <BrandLogo className="h-5 w-auto" />
            </span>
          </a>
          <span className="hidden h-5 w-px bg-white/15 sm:block" />
          <div className="hidden min-w-0 items-center gap-2 sm:flex">
            <span className="truncate font-aero text-base tracking-wide text-white">
              {(config.brandName || meta.defaultBrand).toUpperCase()}
            </span>
            <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65">
              {meta.shortName}
            </span>
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10px] text-white/80">
              {dimLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportProjectJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            title="Open saved .wfs.json project file"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white/75 transition-colors hover:border-white/45 hover:text-white xl:inline-flex"
          >
            <Upload className="h-3.5 w-3.5" /> Open
          </button>
          <button
            type="button"
            onClick={handleExportProjectJson}
            title="Save .wfs.json project file"
            className="hidden h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white/75 transition-colors hover:border-white/45 hover:text-white xl:inline-flex"
          >
            <FileJson className="h-3.5 w-3.5" /> Save
          </button>
          {session ? (
            <button
              type="button"
              onClick={() => {
                signOut();
                setSession(null);
                notify("Signed out.");
              }}
              title="Sign out"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white/80 transition-colors hover:border-white/45 hover:text-white sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="max-w-[90px] truncate">{session.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setAuthMode("signin");
                setAuthOpen(true);
              }}
              className="hidden h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-white/15 px-3 text-xs font-semibold text-white/80 transition-colors hover:border-accent hover:text-white sm:inline-flex"
            >
              <User className="h-3.5 w-3.5" /> Sign in
            </button>
          )}
          <span
            className={`hidden items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide sm:inline-flex ${
              hasBundleUnlock
                ? "bg-emerald-500/20 text-emerald-300"
                : hasRenderUnlock
                  ? "bg-amber-500/20 text-amber-200"
                  : "border border-white/15 text-white/60"
            }`}
          >
            {hasBundleUnlock ? (
              <>
                <Unlock className="h-3 w-3" /> Bundle Paid
              </>
            ) : hasRenderUnlock ? (
              <>
                <Unlock className="h-3 w-3" /> Render Paid
              </>
            ) : (
              <>
                <Lock className="h-3 w-3" /> Preview
              </>
            )}
          </span>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-white/20 bg-white/[0.04] px-3 text-xs font-semibold text-white transition-colors hover:border-accent"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-accent" />
            <span className="hidden sm:inline">Cart</span>
            {unpaidCart.length > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-[#141210]">
                {unpaidCart.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-accent px-4 text-xs font-semibold uppercase tracking-[0.08em] text-[#141210] transition-colors hover:bg-[#ff7442]"
          >
            {hasRenderUnlock ? <Download className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
            {hasRenderUnlock ? "Download" : "Done — Pay"}
          </button>
        </div>
      </header>

      {/* ---------------- Guided 4-Step End-User Walkway ---------------- */}
      <div className="flex shrink-0 items-center justify-between gap-2 overflow-x-auto border-b border-white/10 bg-[#141312] px-3 py-2 text-[11px] sm:px-5">
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {(
            [
              { n: "1", label: "Pick Shape & Size", active: tab === "shape", onClick: () => setTab("shape") },
              { n: "2", label: "Artwork & Logo", active: tab === "artwork", onClick: () => setTab("artwork") },
              { n: "3", label: "Style & Stage", active: tab === "style" || tab === "stage", onClick: () => setTab("style") },
              { n: "4", label: "Pay & Download", active: exportOpen || cartOpen || checkoutTier !== null, onClick: () => setExportOpen(true) },
            ] as const
          ).map((step, i, arr) => (
            <div key={step.n} className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={step.onClick}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold transition-colors ${
                  step.active
                    ? "bg-accent text-[#141210]"
                    : "bg-white/[0.06] text-white/70 hover:bg-white/15 hover:text-white"
                }`}
              >
                <span className="font-mono text-[10px]">{step.n}</span>
                <span>{step.label}</span>
              </button>
              {i < arr.length - 1 && (
                <span aria-hidden="true" className="text-white/25">
                  →
                </span>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold text-white/80 transition-colors hover:border-accent hover:text-white"
        >
          Samples &amp; About
        </button>
        <button
          type="button"
          onClick={() => setAiOpen(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold text-[#141210] transition-colors hover:bg-[#ff7442]"
        >
          <Sparkles className="h-3 w-3" /> Studio Photo
        </button>
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 px-2.5 py-1 text-[10px] font-semibold text-white/75 transition-colors hover:border-accent hover:text-white"
        >
          <HelpCircle className="h-3.5 w-3.5 text-accent" /> How it works
        </button>
      </div>

      {/* ---------------- Main Split Workspace ---------------- */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Left Input Rail + Inspector */}
        <aside className="order-2 flex min-h-0 w-full flex-col border-t border-white/10 bg-[#141312] lg:order-1 lg:w-[390px] lg:shrink-0 lg:border-r lg:border-t-0">
          {/* Inspector tabs */}
          <nav
            className="grid shrink-0 grid-cols-4 border-b border-white/10 bg-[#181615]"
            aria-label="Studio input tabs"
          >
            {(
              [
                { id: "shape", label: "1. Shape", Icon: Box },
                { id: "artwork", label: "2. Artwork", Icon: ImageIcon },
                { id: "style", label: "3a. Style", Icon: Palette },
                { id: "stage", label: "3b. Stage", Icon: Sun },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  aria-pressed={active}
                  className={`flex flex-col items-center gap-1 border-b-2 py-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
                    active
                      ? "border-accent bg-white/[0.04] text-white"
                      : "border-transparent text-white/55 hover:text-white/90"
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? "text-accent" : ""}`} />
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Plain-English step instruction banner */}
          <div className="shrink-0 border-b border-white/10 bg-accent/[0.08] px-4 py-2.5 text-[11px] leading-snug text-white/85">
            {tab === "shape" && (
              <>
                <strong className="text-accent">Step 1 of 4:</strong> Choose a pack shape, set exact{" "}
                <strong>mm size</strong>, or tap a ready-made preset below.
              </>
            )}
            {tab === "artwork" && (
              <>
                <strong className="text-accent">Step 2 of 4:</strong> Upload your label image (or drag onto the 3D pack), pick <strong>No Logo / Have Logo / Need Logo</strong>, and type your brand text.
              </>
            )}
            {tab === "style" && (
              <>
                <strong className="text-accent">Step 3 of 4:</strong> Choose brand colors, finish (Matte / Gloss / Kraft / Foil) &amp; label layout. Drag the 3D pack to check all angles.
              </>
            )}
            {tab === "stage" && (
              <>
                <strong className="text-accent">Step 3 of 4 (Lighting):</strong> Pick backdrop lighting, then click <strong>Add to Cart &amp; Pay</strong> below for <strong>Step 4</strong> (UPI payment &amp; clean files).
              </>
            )}
          </div>

          {/* Universal Forgiving Search Bar */}
          <div className="shrink-0 border-b border-white/10 bg-[#171514] px-3 py-2.5">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-white/45" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search coffee, tea, serum, chocolate, can…"
                aria-label="Search packaging designs and shapes"
                className="h-9 w-full rounded-full border border-white/15 bg-black/35 pl-8 pr-8 text-xs text-white outline-none transition-colors placeholder:text-white/40 focus:border-accent"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 flex h-5 w-5 items-center justify-center rounded-full text-white/55 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {["Coffee", "Tea", "Chocolate", "Serum", "Drinks", "Spices"].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSearchQuery(chip)}
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                    searchQuery.toLowerCase() === chip.toLowerCase()
                      ? "border-accent bg-accent/20 text-white"
                      : "border-white/10 bg-white/[0.03] text-white/60 hover:border-white/30 hover:text-white"
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Tab Content */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
            {searchResults ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                    {searchResults.exact
                      ? `Matches for "${searchQuery.trim()}" (${searchResults.items.length})`
                      : `No exact match — popular picks`}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-[10px] font-semibold text-white/60 underline hover:text-white"
                  >
                    Clear
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {searchResults.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.apply();
                        setPreset("front");
                      }}
                      className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-2 text-left transition-colors hover:border-accent hover:bg-accent/10"
                    >
                      {"img" in item && item.img ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={item.img}
                          alt=""
                          className="h-9 w-9 shrink-0 rounded-lg border border-white/15 object-cover"
                        />
                      ) : (
                        <span
                          className="h-9 w-9 shrink-0 rounded-lg border border-white/20"
                          style={{ background: "swatch" in item ? item.swatch : "#222" }}
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-white">
                          {item.title}
                        </span>
                        <span className="block truncate text-[10px] text-white/55">
                          {item.meta}
                        </span>
                      </span>
                      <span className="rounded-full border border-white/15 px-2 py-0.5 text-[9px] font-semibold uppercase text-white/70">
                        Use
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
            {tab === "shape" && (
              <div className="space-y-5">
                {/* Real Paid Commercial Proof Strip (Static — ₹0 API cost!) */}
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="flex w-full items-center gap-2.5 rounded-2xl border border-accent/35 bg-accent/[0.08] p-2.5 text-left transition-colors hover:border-accent"
                >
                  <div className="flex shrink-0 -space-x-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/showcase/sample-coffee.jpg"
                      alt="Sample coffee render"
                      className="h-10 w-10 rounded-lg border border-black/40 object-cover"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/showcase/sample-jelly.png"
                      alt="Sample mango jelly render"
                      className="h-10 w-10 rounded-lg border border-black/40 object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-white">Real Commercial Outputs</p>
                    <p className="text-[10px] text-white/65">
                      See what you get (Coffee, Tea, Jelly, Any Product) →
                    </p>
                  </div>
                </button>
                {/* Real Physical Dimensions */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                      <Ruler className="h-3.5 w-3.5 text-accent" /> Dimensions (mm)
                    </h2>
                    <button
                      type="button"
                      onClick={() => patch({ dimensions: null })}
                      className="text-[10px] font-semibold uppercase tracking-wide text-white/50 underline underline-offset-2 hover:text-white"
                    >
                      Reset
                    </button>
                  </div>
                  <div className="space-y-3">
                    {(
                      meta.dimensionMode === "round"
                        ? ([
                            ["widthMm", "Diameter (Ø)"],
                            ["heightMm", "Height"],
                          ] as const)
                        : ([
                            ["widthMm", "Width"],
                            ["heightMm", "Height"],
                            ["depthMm", "Depth / Gusset"],
                          ] as const)
                    ).map(([key, labelText]) => {
                      const val = activeDims[key];
                      const min = key === "depthMm" ? 10 : 20;
                      const max = key === "depthMm" ? 320 : 480;
                      return (
                        <div key={key}>
                          <div className="mb-1 flex items-center justify-between text-[11px]">
                            <span className="text-white/65">{labelText}</span>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={10}
                                max={600}
                                value={Math.round(val)}
                                onChange={(e) =>
                                  updateDimension(key, Number(e.target.value))
                                }
                                aria-label={`${labelText} in millimeters`}
                                className="w-16 rounded-md border border-white/15 bg-black/40 px-2 py-0.5 text-right font-mono text-xs text-white outline-none focus:border-accent"
                              />
                              <span className="text-[10px] text-white/40">mm</span>
                            </div>
                          </div>
                          <input
                            type="range"
                            min={min}
                            max={max}
                            value={Math.min(max, Math.max(min, val))}
                            onChange={(e) =>
                              updateDimension(key, Number(e.target.value))
                            }
                            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#e85a2a]"
                          />
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-3 border-t border-white/10 pt-2.5 text-[11px] text-white/55">
                    Flat sheet:{" "}
                    <span className="font-mono text-white/85">
                      {dielineMeta.flatWidthMm} × {dielineMeta.flatHeightMm} mm
                    </span>{" "}
                    · {dielineMeta.panelSummary}
                  </p>
                </section>

                {/* Pack Format Picker */}
                <section>
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Pack Format ({filteredTemplates.length})
                  </h2>
                  <div className="mb-3 flex flex-wrap gap-1">
                    {INDUSTRY_FILTERS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setIndustry(f.id)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                          industry === f.id
                            ? "bg-accent text-[#141210]"
                            : "bg-white/[0.06] text-white/60 hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        {f.label.replace(" (15)", "")}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {filteredTemplates.map((tpl) => {
                      const active = config.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => selectTemplate(tpl.id)}
                          aria-pressed={active}
                          className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            active
                              ? "border-accent bg-accent/15 text-white"
                              : "border-white/10 bg-white/[0.03] text-white/70 hover:border-white/30 hover:text-white"
                          }`}
                        >
                          <span className="block text-xs font-semibold leading-tight">
                            {tpl.shortName}
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[10px] opacity-60">
                            {tpl.dimensionsLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Quick-Start Design Library */}
                <section>
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
                    Ready-Made Presets ({DESIGN_LIBRARY.length})
                  </h2>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DESIGN_LIBRARY.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => applyLibraryPreset(p)}
                        className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left transition-colors hover:border-white/30"
                      >
                        <span
                          className="h-5 w-5 shrink-0 rounded-full border border-white/20"
                          style={{
                            background: `linear-gradient(135deg, ${p.accentHex} 50%, ${p.secondaryHex} 50%)`,
                          }}
                        />
                        <span className="min-w-0">
                          <span className="block truncate text-[11px] font-semibold text-white">
                            {p.name}
                          </span>
                          <span className="block truncate text-[9px] text-white/50">
                            {getTemplateMeta(p.templateId).shortName}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {tab === "artwork" && (
              <div className="space-y-5">
                {/* Front artwork upload */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Front Label Artwork
                  </h2>
                  <p className="mb-3 text-[11px] leading-snug text-white/55">
                    Upload your own PNG/JPG/WebP label design — or drag &amp; drop an image straight onto the 3D pack.
                  </p>
                  <div className="flex items-center gap-2.5">
                    <label className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/30 bg-white/[0.04] px-3 text-xs font-semibold text-white transition-colors hover:border-accent hover:bg-accent/10">
                      <Upload className="h-3.5 w-3.5 text-accent" />
                      {config.artworkDataUrl ? "Replace front art" : "Upload front art"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) =>
                          handleFrontArtworkFile(e.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                    {config.artworkDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          patch({ artworkDataUrl: null });
                          setAnalysis(null);
                        }}
                        aria-label="Remove front artwork"
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 text-white/60 hover:border-red-400/60 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAiMode("flat-label");
                      setAiOpen(true);
                    }}
                    className="mt-2.5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-accent/45 bg-accent/15 px-3 text-[11px] font-semibold text-white transition-colors hover:bg-accent hover:text-[#141210]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate Custom Flat Label (Wraps onto 3D Pack)
                  </button>

                  {config.artworkDataUrl && (
                    <div className="mt-3 flex items-center gap-3 rounded-xl bg-black/30 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={config.artworkDataUrl}
                        alt="Front artwork preview"
                        className="h-12 w-16 rounded-lg border border-white/15 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-semibold text-white">Custom artwork active</p>
                        <p className="text-[10px] text-white/50">
                          Overrides generated layout on front face
                        </p>
                      </div>
                    </div>
                  )}

                  {analysis && config.artworkDataUrl && (
                    <div className="mt-3 rounded-xl border border-accent/40 bg-accent/10 p-3">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                        <Sparkles className="h-3.5 w-3.5 text-accent" />
                        Smart match detected
                      </p>
                      <p className="mt-1 text-[10px] leading-snug text-white/75">
                        {analysis.suggestionReason}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-5 w-5 rounded-full border border-white/30"
                            style={{ background: analysis.dominantHex }}
                            title={analysis.dominantHex}
                          />
                          <span
                            className="h-5 w-5 rounded-full border border-white/30"
                            style={{ background: analysis.secondaryHex }}
                            title={analysis.secondaryHex}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={applySmartAnalysis}
                          className="rounded-full bg-accent px-3 py-1 text-[10px] font-semibold text-[#141210] hover:bg-[#ff7442]"
                        >
                          Apply colors &amp; shape
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Fit mode & scale */}
                  <div className="mt-4 space-y-3 border-t border-white/10 pt-3">
                    <div>
                      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Artwork fit
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(["cover", "contain", "stretch"] as ArtworkFitMode[]).map(
                          (mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => patch({ fitMode: mode })}
                              className={`rounded-lg border py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                                (config.fitMode ?? "cover") === mode
                                  ? "border-accent bg-accent/15 text-white"
                                  : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
                              }`}
                            >
                              {mode}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="text-white/65">Artwork scale</span>
                        <span className="font-mono text-white/85">
                          {Math.round((config.artScale ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={160}
                        value={Math.round((config.artScale ?? 1) * 100)}
                        onChange={(e) =>
                          patch({ artScale: Number(e.target.value) / 100 })
                        }
                        className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#e85a2a]"
                      />
                    </div>
                    <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-xs">
                      <span className="flex items-center gap-2 text-white/80">
                        <Grid3x3 className="h-3.5 w-3.5 text-accent" />
                        Print bleed &amp; safe zones
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(config.showSafeZones)}
                        onChange={(e) => patch({ showSafeZones: e.target.checked })}
                        className="h-4 w-4 accent-[#e85a2a]"
                      />
                    </label>
                  </div>
                </section>

                {/* Back panel */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Back Panel
                  </h2>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ["auto", "Auto info"],
                        ["mirror", "Mirror"],
                        ["custom", "Custom"],
                      ] as [BackPrintMode, string][]
                    ).map(([mode, lbl]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          patch({ backMode: mode });
                          setPreset("back");
                          setViewMode("3d");
                        }}
                        className={`rounded-lg border py-1.5 text-[11px] font-semibold transition-colors ${
                          (config.backMode ?? "auto") === mode
                            ? "border-accent bg-accent/15 text-white"
                            : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/25 px-3 text-xs font-semibold text-white/85 hover:border-accent">
                      <Upload className="h-3.5 w-3.5 text-accent" />
                      {config.backArtworkDataUrl
                        ? "Replace back art"
                        : "Upload back art"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        onChange={(e) =>
                          handleBackArtworkFile(e.target.files?.[0] ?? null)
                        }
                      />
                    </label>
                    {config.backArtworkDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          patch({ backArtworkDataUrl: null, backMode: "auto" })
                        }
                        aria-label="Remove back artwork"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-white/60 hover:border-red-400/60 hover:text-red-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </section>

                {/* Brand Text & Logo */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Brand Copy &amp; Logo
                  </h2>
                  <div className="space-y-3">
                    <div>
                      <div className="mb-1.5 flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                          Label Language
                        </span>
                        <span className="text-[10px] text-white/45">
                          Live regional script
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {LABEL_LANGUAGES.map((l) => {
                          const active = (config.labelLang ?? "en") === l.id;
                          return (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => {
                                const metaLang = getLangMeta(l.id as LabelLang);
                                patch({
                                  labelLang: l.id,
                                  brandName: config.brandName || metaLang.sampleBrand,
                                  subtitle: config.subtitle || metaLang.sampleSubtitle,
                                  weightText: config.weightText || metaLang.sampleWeight,
                                });
                              }}
                              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                active
                                  ? "border-accent bg-accent text-[#141210]"
                                  : "border-white/15 bg-black/30 text-white/80 hover:border-white/40"
                              }`}
                            >
                              {l.native}
                            </button>
                          );
                        })}
                      </div>
                      {(config.labelLang ?? "en") !== "en" && (
                        <button
                          type="button"
                          onClick={() => {
                            const l = getLangMeta(config.labelLang);
                            patch({
                              brandName: l.sampleBrand,
                              subtitle: l.sampleSubtitle,
                              weightText: l.sampleWeight,
                              extraRows: [l.sampleExtraRow],
                            });
                          }}
                          className="mt-1.5 text-[10px] font-semibold text-accent underline hover:text-white"
                        >
                          Fill sample {getLangMeta(config.labelLang).label} text
                        </button>
                      )}
                    </div>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Brand name
                      </span>
                      <input
                        type="text"
                        maxLength={28}
                        value={config.brandName}
                        onChange={(e) => patch({ brandName: e.target.value })}
                        placeholder={meta.defaultBrand}
                        style={{ fontFamily: getLangMeta(config.labelLang).fontFamily }}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-accent"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Product line / subtitle
                      </span>
                      <input
                        type="text"
                        maxLength={36}
                        value={config.subtitle}
                        onChange={(e) => patch({ subtitle: e.target.value })}
                        placeholder={meta.defaultSubtitle}
                        style={{ fontFamily: getLangMeta(config.labelLang).fontFamily }}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-accent"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Net weight / volume
                      </span>
                      <input
                        type="text"
                        maxLength={18}
                        value={config.weightText}
                        onChange={(e) => patch({ weightText: e.target.value })}
                        placeholder={meta.defaultWeight}
                        style={{ fontFamily: getLangMeta(config.labelLang).fontFamily }}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-accent"
                      />
                    </label>

                    {/* + Add Extra Custom Rows (MRP, FSSAI, tagline, regional line, etc.) */}
                    <div className="border-t border-white/10 pt-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                          Additional Rows ({(config.extraRows ?? []).length}/6)
                        </span>
                        <button
                          type="button"
                          disabled={(config.extraRows ?? []).length >= 6}
                          onClick={() =>
                            patch({
                              extraRows: [...(config.extraRows ?? []), ""],
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold text-[#141210] transition-colors hover:bg-white disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" /> Add Row
                        </button>
                      </div>
                      {(config.extraRows ?? []).length === 0 ? (
                        <p className="text-[10px] text-white/45">
                          Need MRP, FSSAI, tagline, festival wish, or regional line? Click <strong>+ Add Row</strong>.
                        </p>
                      ) : (
                        <div className="space-y-1.5">
                          {(config.extraRows ?? []).map((rowVal, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={42}
                                value={rowVal}
                                onChange={(e) => {
                                  const next = [...(config.extraRows ?? [])];
                                  next[idx] = e.target.value;
                                  patch({ extraRows: next });
                                }}
                                placeholder={`Row ${idx + 1}: e.g. MRP ₹199 · FSSAI / tagline`}
                                style={{ fontFamily: getLangMeta(config.labelLang).fontFamily }}
                                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-white outline-none focus:border-accent"
                              />
                              <button
                                type="button"
                                aria-label="Remove row"
                                onClick={() =>
                                  patch({
                                    extraRows: (config.extraRows ?? []).filter((_, i) => i !== idx),
                                  })
                                }
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/50 hover:border-red-400 hover:text-red-300"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="border-t border-white/10 pt-3">
                      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                        Brand Logo
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            ["none", "No Logo"],
                            ["upload", "Have Logo"],
                            ["need", "Need Logo"],
                          ] as const
                        ).map(([mode, lbl]) => {
                          const active =
                            mode === "upload"
                              ? logoMode === "upload" || Boolean(config.logoDataUrl)
                              : mode === "need"
                                ? logoMode === "need" && !config.logoDataUrl
                                : logoMode === "none" && !config.logoDataUrl;
                          return (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => {
                                setLogoMode(mode);
                                if (mode === "none" || mode === "need") {
                                  patch({ logoDataUrl: null });
                                }
                              }}
                              className={`rounded-lg border py-1.5 text-[10px] font-semibold transition-colors ${
                                active
                                  ? "border-accent bg-accent/20 text-white"
                                  : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
                              }`}
                            >
                              {lbl}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {(logoMode === "upload" || config.logoDataUrl) && (
                      <div className="flex items-center gap-2 pt-1">
                        <label className="inline-flex h-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-accent/60 bg-accent/10 px-3 text-xs font-semibold text-white hover:bg-accent/20">
                          <Upload className="h-3.5 w-3.5 text-accent" />
                          {config.logoDataUrl ? "Replace logo" : "Upload PNG / SVG logo"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            className="sr-only"
                            onChange={(e) => {
                              setLogoMode("upload");
                              handleLogoFile(e.target.files?.[0] ?? null);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        {config.logoDataUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              patch({ logoDataUrl: null });
                              setLogoMode("none");
                            }}
                            aria-label="Remove logo"
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-white/60 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}

                    {logoMode === "need" && !config.logoDataUrl && (
                      <div className="rounded-xl border border-accent/40 bg-accent/10 p-3.5">
                        <p className="text-xs font-semibold text-white">
                          Need a professional brand logo?
                        </p>
                        <p className="mt-1 text-[11px] leading-snug text-white/75">
                          Get a custom vector logo (SVG + PNG + PDF, 2 concepts) designed by WingsForShare to fit your packaging perfectly.
                        </p>
                        <div className="mt-3 grid gap-2">
                          <button
                            type="button"
                            onClick={addLogoDesignToCart}
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-accent text-xs font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
                          >
                            <Sparkles className="h-3.5 w-3.5" /> Add Logo Design to Cart (+₹499)
                          </button>
                          <a
                            href="https://www.wingsforshare.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/25 text-xs font-semibold text-white transition-colors hover:border-accent hover:text-accent"
                          >
                            Connect on wingsforshare.com ↗
                          </a>
                          <a
                            href={`mailto:info@wingsforshare.com?subject=${encodeURIComponent(
                              `Logo Design Request — ${config.brandName || meta.defaultBrand}`,
                            )}`}
                            className="text-center text-[10px] font-semibold text-white/65 underline underline-offset-2 hover:text-white"
                          >
                            Or email info@wingsforshare.com
                          </a>
                        </div>
                      </div>
                    )}
                    {config.logoDataUrl && (
                      <div className="space-y-3 rounded-xl border border-white/15 bg-black/35 p-3">
                        <div className="flex items-center gap-2.5">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={config.logoDataUrl}
                            alt="Uploaded brand logo"
                            className={`h-10 w-14 rounded-md p-1 object-contain ${
                              (config.logoPlate ?? "white") === "dark"
                                ? "bg-[#141210]"
                                : (config.logoPlate ?? "white") === "none"
                                  ? "border border-dashed border-white/25 bg-transparent"
                                  : "bg-white"
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold text-white">Compact logo slot</p>
                            <p className="text-[10px] text-white/55">
                              Sized automatically as a clean retail logo plaque on every pack — never stretched or extended.
                            </p>
                          </div>
                        </div>

                        {/* Position */}
                        <div>
                          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                            Position
                          </span>
                          <div className="grid grid-cols-5 gap-1">
                            {(
                              [
                                ["top", "Top"],
                                ["top-left", "Left"],
                                ["center", "Mid"],
                                ["bottom", "Bot"],
                                ["corner", "Corner"],
                              ] as [LogoPosition, string][]
                            ).map(([pos, lbl]) => (
                              <button
                                key={pos}
                                type="button"
                                onClick={() => patch({ logoPosition: pos })}
                                className={`rounded-lg border py-1 text-[10px] font-semibold transition-colors ${
                                  (config.logoPosition ?? "top") === pos
                                    ? "border-accent bg-accent/20 text-white"
                                    : "border-white/10 text-white/60 hover:text-white"
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Background plate */}
                        <div>
                          <span className="mb-1 block text-[9px] font-semibold uppercase tracking-[0.16em] text-white/55">
                            Logo background
                          </span>
                          <div className="grid grid-cols-3 gap-1">
                            {(
                              [
                                ["white", "White"],
                                ["dark", "Dark"],
                                ["none", "No box"],
                              ] as [LogoPlateMode, string][]
                            ).map(([pl, lbl]) => (
                              <button
                                key={pl}
                                type="button"
                                onClick={() => patch({ logoPlate: pl })}
                                className={`rounded-lg border py-1 text-[10px] font-semibold transition-colors ${
                                  (config.logoPlate ?? "white") === pl
                                    ? "border-accent bg-accent/20 text-white"
                                    : "border-white/10 text-white/60 hover:text-white"
                                }`}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Size & vertical nudge */}
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[10px]">
                              <span className="text-white/60">Size</span>
                              <span className="font-mono text-white/85">
                                {Math.round((config.logoScale ?? 1) * 100)}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={50}
                              max={150}
                              value={Math.round(Math.max(50, Math.min(150, (config.logoScale ?? 1) * 100)))}
                              onChange={(e) => patch({ logoScale: Number(e.target.value) / 100 })}
                              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#e85a2a]"
                            />
                          </div>
                          <div>
                            <div className="mb-1 flex items-center justify-between text-[10px]">
                              <span className="text-white/60">Move up/down</span>
                              <span className="font-mono text-white/85">
                                {config.logoOffsetY ?? 0}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-25}
                              max={25}
                              value={config.logoOffsetY ?? 0}
                              onChange={(e) => patch({ logoOffsetY: Number(e.target.value) })}
                              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#e85a2a]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}

            {tab === "style" && (
              <div className="space-y-5">
                {/* Color Palettes & Custom Hex */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Brand Colours
                  </h2>
                  <div className="grid grid-cols-4 gap-2">
                    {STUDIO_PALETTES.map((p) => {
                      const active =
                        config.accentHex.toLowerCase() === p.primary.toLowerCase();
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            patch({
                              accentHex: p.primary,
                              secondaryHex: p.secondary,
                            })
                          }
                          title={p.name}
                          className={`flex flex-col items-center gap-1 rounded-xl border p-2 transition-colors ${
                            active
                              ? "border-accent bg-accent/15"
                              : "border-white/10 hover:border-white/30"
                          }`}
                        >
                          <span
                            className="h-7 w-7 rounded-full border border-white/20"
                            style={{
                              background: `linear-gradient(135deg, ${p.primary} 50%, ${p.secondary} 50%)`,
                            }}
                          />
                          <span className="max-w-full truncate text-[9px] text-white/70">
                            {p.name.split(" ")[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3">
                    <label className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-2.5 py-2">
                      <input
                        type="color"
                        value={config.accentHex}
                        onChange={(e) => patch({ accentHex: e.target.value })}
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="min-w-0">
                        <span className="block text-[9px] uppercase text-white/50">
                          Primary
                        </span>
                        <span className="block font-mono text-[11px] text-white">
                          {config.accentHex.toUpperCase()}
                        </span>
                      </span>
                    </label>
                    <label className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/30 px-2.5 py-2">
                      <input
                        type="color"
                        value={config.secondaryHex}
                        onChange={(e) => patch({ secondaryHex: e.target.value })}
                        className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
                      />
                      <span className="min-w-0">
                        <span className="block text-[9px] uppercase text-white/50">
                          Secondary
                        </span>
                        <span className="block font-mono text-[11px] text-white">
                          {config.secondaryHex.toUpperCase()}
                        </span>
                      </span>
                    </label>
                  </div>
                </section>

                {/* Material finish */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Material Finish
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {MATERIAL_FINISHES.map((f) => {
                      const active = config.finishId === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => patch({ finishId: f.id })}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? "border-accent bg-accent/15 text-white"
                              : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/30"
                          }`}
                        >
                          <span className="block text-xs font-semibold">
                            {f.label}
                          </span>
                          <span className="mt-0.5 block text-[10px] text-white/50">
                            {FINISH_HINTS[f.id]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Dedicated 10-Design Coffee Collection */}
                <section className="rounded-2xl border border-accent/35 bg-accent/[0.06] p-4">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                      Coffee Designs (10 Ready)
                    </h2>
                    <span className="font-mono text-[10px] text-white/60">1-click swap</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {COFFEE_COLLECTION.map((c) => {
                      const active =
                        !config.artworkDataUrl &&
                        config.brandName === c.brand &&
                        config.accentHex === c.primaryHex;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            patch({
                              templateId: "pouch",
                              photoId: c.photoId,
                              designStyle: c.style,
                              brandName: c.brand,
                              subtitle: c.subtitle,
                              weightText: c.weight,
                              accentHex: c.primaryHex,
                              secondaryHex: c.secondaryHex,
                              finishId: c.finish,
                              stage: c.stage,
                              artworkDataUrl: null,
                              dimensions: null,
                            })
                          }
                          className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-colors ${
                            active
                              ? "border-accent bg-accent/20 text-white"
                              : "border-white/10 bg-black/25 text-white/80 hover:border-white/35"
                          }`}
                        >
                          <span
                            className="h-7 w-7 shrink-0 rounded-lg border border-white/25"
                            style={{ background: c.swatch }}
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-[10px] font-semibold leading-tight">
                              {c.label}
                            </span>
                            <span className="block truncate text-[9px] text-white/55">
                              {c.roast}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Base artwork theme */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Label Base
                  </h2>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => patch({ photoId: null, artworkDataUrl: null })}
                      className={`rounded-xl border p-2 text-center text-[10px] font-semibold transition-colors ${
                        config.photoId === null && !config.artworkDataUrl
                          ? "border-accent bg-accent/15 text-white"
                          : "border-white/10 bg-white/[0.03] text-white/65 hover:border-white/30"
                      }`}
                    >
                      Graphic
                      <span className="mt-0.5 block text-[9px] font-normal opacity-60">
                        Pure layout
                      </span>
                    </button>
                    {PHOTO_ART_ASSETS.filter((a) => CURATED_PUBLIC_ART_IDS.has(a.id)).map((a) => {
                      const active =
                        config.photoId === a.id && !config.artworkDataUrl;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() =>
                            patch({
                              photoId: a.id,
                              templateId: a.defaultTemplateId,
                              brandName: a.defaultBrand,
                              subtitle: a.defaultSubtitle,
                              weightText: a.defaultWeight,
                              finishId: a.defaultFinish,
                              stage: a.defaultStage,
                              designStyle: PHOTO_STYLES[a.id],
                              accentHex: a.primaryHex,
                              secondaryHex: a.accentHex,
                              artworkDataUrl: null,
                              dimensions: null,
                            })
                          }
                          className={`overflow-hidden rounded-xl border text-left transition-colors ${
                            active
                              ? "border-accent ring-1 ring-accent/50"
                              : "border-white/10 hover:border-white/30"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={a.src}
                            alt=""
                            className="h-9 w-full object-cover"
                          />
                          <span className="block truncate px-1.5 py-1 text-[9px] font-semibold text-white/85">
                            {a.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Layout Style */}
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Graphic Layout Style
                  </h2>
                  <div className="grid grid-cols-2 gap-1.5">
                    {DESIGN_STYLES.map((s) => {
                      const active = config.designStyle === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            patch({
                              designStyle: s.id,
                              photoId: null,
                              artworkDataUrl: null,
                            })
                          }
                          className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                            active
                              ? "border-accent bg-accent/15 text-white"
                              : "border-white/10 bg-white/[0.02] text-white/65 hover:border-white/30"
                          }`}
                        >
                          <span className="block text-xs font-semibold">{s.name}</span>
                          <span className="block text-[10px] opacity-60">{s.vibe}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>
            )}

            {tab === "stage" && (
              <div className="space-y-5">
                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Studio Backdrop
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {STAGE_OPTIONS.map((s) => {
                      const active =
                        !config.transparentBg && config.stage === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            patch({ stage: s.id, transparentBg: false })
                          }
                          className={`flex items-center gap-2.5 rounded-xl border p-2.5 transition-colors ${
                            active
                              ? "border-accent bg-accent/15 text-white"
                              : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/30"
                          }`}
                        >
                          <span
                            className="h-7 w-7 shrink-0 rounded-full border border-white/25"
                            style={{ background: s.swatch }}
                          />
                          <span className="text-xs font-semibold">{s.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <label className="mt-3 flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 text-xs">
                    <span className="text-white/85">Transparent background (PNG cutout)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(config.transparentBg)}
                      onChange={(e) => {
                        patch({ transparentBg: e.target.checked });
                        setExportTransparent(e.target.checked);
                      }}
                      className="h-4 w-4 accent-[#e85a2a]"
                    />
                  </label>
                </section>

                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                  <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                    Camera &amp; Actions
                  </h2>
                  <div className="grid grid-cols-2 gap-2">
                    {CAMERA_OPTIONS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSpin(false);
                          setPreset(c.id);
                          setViewMode("3d");
                        }}
                        className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                          preset === c.id
                            ? "border-accent bg-accent/15 text-white"
                            : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/30"
                        }`}
                      >
                        {c.label} View
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSpin((s) => !s)}
                      className={`inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                        spin
                          ? "border-accent bg-accent text-[#141210]"
                          : "border-white/15 bg-white/[0.04] text-white hover:border-white/40"
                      }`}
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      {spin ? "Stop Spin" : "Spin"}
                    </button>
                    <button
                      type="button"
                      onClick={resetAll}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-semibold text-white/75 hover:border-white/40 hover:text-white"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset All
                    </button>
                  </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-xs text-white/65">
                  <p className="font-semibold text-white">Tips</p>
                  <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed">
                    <li>• Scroll or pinch on the 3D canvas to zoom in on finishes.</li>
                    <li>• Drag any image file directly onto the 3D pack to wrap it live.</li>
                    <li>• Export a real <span className="font-mono text-white">.GLB</span> 3D model for Blender, Shopify AR or Spline.</li>
                    <li>• Your work auto-saves locally in this browser — no sign-in needed.</li>
                  </ul>
                </section>
              </div>
            )}
              </>
            )}
          </div>

          {/* Sticky Bottom Step Navigation Walkway */}
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-[#181615] px-4 py-3">
            {tab !== "shape" ? (
              <button
                type="button"
                onClick={() =>
                  setTab(tab === "artwork" ? "shape" : tab === "style" ? "artwork" : "style")
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 px-4 text-xs font-semibold text-white/80 hover:border-white/50 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            ) : (
              <span className="text-[11px] text-white/50">1 / 4</span>
            )}

            {tab !== "stage" ? (
              <button
                type="button"
                onClick={() =>
                  setTab(tab === "shape" ? "artwork" : tab === "artwork" ? "style" : "stage")
                }
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
              >
                {tab === "shape"
                  ? "Next: Add Artwork & Logo"
                  : tab === "artwork"
                    ? "Next: Colors & Finish"
                    : "Next: Stage & Lighting"}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => addCurrentToCart("bundle")}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-accent px-4 text-xs font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
              >
                <ShoppingBag className="h-3.5 w-3.5" /> Add to Cart &amp; Pay
              </button>
            )}
          </div>
        </aside>

        {/* ---------------- Live 3D / 2D Dieline Viewport ---------------- */}
        <main className="order-1 relative flex min-h-[420px] flex-1 flex-col bg-[#1b1917] lg:order-2 lg:min-h-0">
          {/* Viewport top overlay switch */}
          <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2 sm:inset-x-5 sm:top-4">
            <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-black/80 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => setViewMode("3d")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide ${
                  viewMode === "3d"
                    ? "bg-[#f4efe7] text-[#141210]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <Box className="h-3.5 w-3.5" /> 3D Preview
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!config.layeredDoc) {
                    patch({
                      layeredDoc: createStarterLayeredDoc({
                        brandName: config.brandName || meta.defaultBrand,
                        subtitle: config.subtitle || meta.defaultSubtitle,
                        weightText: config.weightText || meta.defaultWeight,
                        labelLang: config.labelLang ?? "en",
                        accentHex: config.accentHex,
                        secondaryHex: config.secondaryHex,
                      }),
                    });
                  } else if (!config.layeredDoc.enabled) {
                    patch({ layeredDoc: { ...config.layeredDoc, enabled: true } });
                  }
                  setViewMode("canvas");
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide ${
                  viewMode === "canvas"
                    ? "bg-accent text-[#141210]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <Palette className="h-3.5 w-3.5" /> Design Canvas
              </button>
              <button
                type="button"
                onClick={() => setViewMode("dieline")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide ${
                  viewMode === "dieline"
                    ? "bg-[#f4efe7] text-[#141210]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" /> 2D Dieline
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {viewMode === "3d" && (
                <button
                  type="button"
                  onClick={() => patch({ showSafeZones: !config.showSafeZones })}
                  aria-pressed={Boolean(config.showSafeZones)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md transition-colors ${
                    config.showSafeZones
                      ? "border-accent bg-accent text-[#141210]"
                      : "border-white/15 bg-black/50 text-white/80 hover:text-white"
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Guides</span>
                </button>
              )}
              <span className="rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/80 backdrop-blur-md">
                {finishLabel} · {dimLabel}
              </span>
            </div>
          </div>

          {/* 3D Canvas (kept mounted so exports work seamlessly) */}
          <div
            className={`relative h-full w-full flex-1 ${viewMode !== "3d" ? "hidden" : "block"}`}
          >
            <PackStudio
              ref={studioRef}
              config={config}
              preset={preset}
              spin={spin}
              enableZoom
              onSpinStop={() => setSpin(false)}
              onArtworkDrop={handleFrontArtworkFile}
            />
            {!hasRenderUnlock && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-16 flex justify-center overflow-hidden"
              >
                <span className="select-none rounded-full border border-black/10 bg-white/55 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-black/45 backdrop-blur-sm">
                  Preview · Watermark removed after payment
                </span>
              </div>
            )}
          </div>

          {/* Interactive Drag-and-Drop 2D Design Canvas (Front & Back Layers) */}
          {viewMode === "canvas" && (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden pt-14 sm:pt-16">
              <LayeredCanvasEditor
                doc={
                  config.layeredDoc ??
                  createStarterLayeredDoc({
                    brandName: config.brandName || meta.defaultBrand,
                    subtitle: config.subtitle || meta.defaultSubtitle,
                    weightText: config.weightText || meta.defaultWeight,
                    labelLang: config.labelLang ?? "en",
                    accentHex: config.accentHex,
                    secondaryHex: config.secondaryHex,
                  })
                }
                logoDataUrl={config.logoDataUrl}
                brandName={config.brandName || meta.defaultBrand}
                subtitle={config.subtitle || meta.defaultSubtitle}
                weightText={config.weightText || meta.defaultWeight}
                labelLang={config.labelLang ?? "en"}
                accentHex={config.accentHex}
                secondaryHex={config.secondaryHex}
                isPortrait={["pouch", "sachet", "tube", "carton", "hexbox", "bottle", "pump", "bag"].includes(
                  config.templateId,
                )}
                onChange={(nextDoc: LayeredDesignDoc) =>
                  patch({
                    layeredDoc: nextDoc,
                    ...(nextDoc.enabled && nextDoc.bgColor ? { accentHex: nextDoc.bgColor } : {}),
                  })
                }
                onUploadLogo={(dataUrl) => patch({ logoDataUrl: dataUrl })}
                onQuickExport={(exportSide) => handleExportFlat(exportSide)}
              />
            </div>
          )}

          {/* 2D Live Dieline Viewer */}
          {viewMode === "dieline" && (
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 overflow-auto bg-[#ebe5da] px-4 pb-5 pt-16 text-[#191410] sm:px-6 sm:pt-20">
              <div className="flex min-h-0 w-full max-w-4xl flex-1 items-center justify-center overflow-auto rounded-2xl border border-black/10 bg-white p-4 shadow-2xl sm:p-6">
                <div
                  className="flex h-full w-full items-center justify-center [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:w-auto [&_svg]:max-w-full"
                  dangerouslySetInnerHTML={{ __html: dielineSvg }}
                />
              </div>
              <div className="flex shrink-0 flex-wrap items-center justify-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-[#191410] shadow-sm">
                  <input
                    type="checkbox"
                    checked={includeArtInDieline}
                    onChange={(e) => setIncludeArtInDieline(e.target.checked)}
                    disabled={!config.artworkDataUrl}
                    className="h-3.5 w-3.5 accent-[#e85a2a]"
                  />
                  Overlay uploaded front artwork
                </label>
                <button
                  type="button"
                  onClick={handleExportDieline}
                  className="inline-flex items-center gap-2 rounded-full bg-[#191410] px-5 py-2 text-xs font-semibold text-[#f4efe7] hover:bg-accent hover:text-[#141210]"
                >
                  <FileCode2 className="h-3.5 w-3.5" /> Download 1:1 Dieline SVG
                </button>
              </div>
            </div>
          )}

          {/* Bottom Viewport Control Bar (3D mode) */}
          {viewMode === "3d" && (
            <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2 sm:inset-x-5 sm:bottom-4">
              <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-white/15 bg-black/55 p-1 backdrop-blur-xl">
                {CAMERA_OPTIONS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => {
                      setSpin(false);
                      setPreset(cam.id);
                    }}
                    aria-pressed={preset === cam.id}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] transition-colors ${
                      preset === cam.id
                        ? "bg-[#f4efe7] text-[#141210]"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
                <span aria-hidden="true" className="mx-1 h-4 w-px bg-white/20" />
                <button
                  type="button"
                  onClick={() => studioRef.current?.zoomBy(1.22)}
                  aria-label="Zoom out"
                  title="Zoom out"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => studioRef.current?.zoomBy(0.8)}
                  aria-label="Zoom in"
                  title="Zoom in"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSpin(false);
                    studioRef.current?.resetView();
                  }}
                  title="Reset zoom & angle"
                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/75 transition-colors hover:bg-white/15 hover:text-white"
                >
                  Fit
                </button>
              </div>

              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSpin((s) => !s)}
                  aria-label={spin ? "Stop spin" : "Spin pack"}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border backdrop-blur-xl transition-colors ${
                    spin
                      ? "border-accent bg-accent text-[#141210]"
                      : "border-white/15 bg-black/55 text-white hover:bg-black/75"
                  }`}
                >
                  <RotateCw
                    className={`h-4 w-4 ${spin ? "animate-spin [animation-duration:2.4s]" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSpin(false);
                    setPreset("hero");
                    studioRef.current?.resetView();
                  }}
                  aria-label="Reset camera"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-xl hover:bg-black/75"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => addCurrentToCart("bundle")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-black/60 px-3.5 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-xl transition-colors hover:border-accent hover:text-accent"
                >
                  <ShoppingBag className="h-3.5 w-3.5" /> Add to Cart
                </button>
                <button
                  type="button"
                  onClick={() => (hasRenderUnlock ? handleExportPng(undefined, false) : setExportOpen(true))}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-3.5 text-[11px] font-semibold uppercase tracking-wide text-[#141210] shadow-lg transition-colors hover:bg-[#ff7442]"
                >
                  {hasRenderUnlock ? <Camera className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                  {hasRenderUnlock ? "Download PNG" : "Pay & Get"}
                </button>
                <button
                  type="button"
                  onClick={handleExportGlb}
                  disabled={busyAction === "glb"}
                  className="hidden h-9 items-center gap-1.5 rounded-full border border-white/20 bg-black/60 px-3.5 text-[11px] font-semibold uppercase tracking-wide text-white backdrop-blur-xl transition-colors hover:border-accent hover:text-accent sm:inline-flex"
                >
                  <Box className="h-3.5 w-3.5" />
                  {busyAction === "glb" ? "Exporting…" : ".GLB"}
                </button>
              </div>
            </div>
          )}

          {/* Toast */}
          {toast && (
            <div
              role="status"
              className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-white/15 bg-[#141210]/95 px-4 py-2 text-xs font-semibold text-white shadow-2xl backdrop-blur"
            >
              <span className="inline-flex items-center gap-2">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                {toast}
              </span>
            </div>
          )}
        </main>
      </div>

      {/* ---------------- Export / Output Center Modal ---------------- */}
      {exportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExportOpen(false);
          }}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-[#171514] p-6 text-[#f4efe7] shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  {hasBundleUnlock
                    ? "Bundle Unlocked · Watermark-free"
                    : hasRenderUnlock
                      ? "Clean Render Unlocked"
                      : "Step 4 · Preview, Pay & Download"}
                </p>
                <h2
                  id="export-title"
                  className="mt-1 font-aero text-3xl uppercase leading-none text-white"
                >
                  {hasRenderUnlock ? "Download your files" : "Like the preview? Unlock it."}
                </h2>
                <p className="mt-1.5 text-xs text-white/60">
                  {meta.name} · {dimLabel} · {finishLabel} finish
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                aria-label="Close export modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 hover:border-white/50 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Free preview option + Pay to Unlock cards */}
            {!hasBundleUnlock && (
              <div className="mt-5 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  {!hasRenderUnlock && (
                    <div className="flex flex-col rounded-2xl border border-white/15 bg-white/[0.03] p-4">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                        Single Clean Render
                      </span>
                      <span className="mt-1 font-aero text-4xl leading-none text-white">₹99</span>
                      <span className="mt-1.5 text-[11px] leading-snug text-white/60">
                        Removes watermark on HD / 2K / 4K PNG &amp; transparent cutout.
                      </span>
                      <button
                        type="button"
                        onClick={() => startUnlockCheckout("render")}
                        className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-white/30 text-xs font-semibold text-white transition-colors hover:border-accent hover:bg-accent hover:text-[#141210]"
                      >
                        <Lock className="h-3.5 w-3.5" /> Pay ₹99 via UPI
                      </button>
                    </div>
                  )}

                  <div
                    className={`flex flex-col rounded-2xl border border-accent/60 bg-accent/10 p-4 ${
                      hasRenderUnlock ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-accent">
                        Full Pack Bundle
                      </span>
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[9px] font-bold uppercase text-[#141210]">
                        Best value
                      </span>
                    </div>
                    <span className="mt-1 font-aero text-4xl leading-none text-white">₹499</span>
                    <span className="mt-1.5 text-[11px] leading-snug text-white/75">
                      Unlocks clean 4K PNG, transparent cutout, 4-angle proof sheet,
                      1:1 SVG dieline, .GLB 3D model &amp; front/back print PNGs.
                    </span>
                    <button
                      type="button"
                      onClick={() => startUnlockCheckout("bundle")}
                      className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-accent text-xs font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
                    >
                      <Lock className="h-3.5 w-3.5" /> Pay ₹499 via UPI to Unlock All
                    </button>
                  </div>
                </div>

                {!hasRenderUnlock && (
                  <button
                    type="button"
                    onClick={() => handleExportPng(false, true)}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.02] text-xs font-semibold text-white/80 hover:border-white/40 hover:text-white"
                  >
                    <Download className="h-3.5 w-3.5" /> Download Free Watermarked Preview PNG
                  </button>
                )}
              </div>
            )}

            {/* PNG Render Settings */}
            {hasRenderUnlock && (
              <div className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                    <Unlock className="h-4 w-4 text-emerald-300" /> Clean Studio Render (.PNG)
                  </h3>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-white/80">
                    <input
                      type="checkbox"
                      checked={exportTransparent}
                      onChange={(e) => setExportTransparent(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[#e85a2a]"
                    />
                    Transparent background
                  </label>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {RESOLUTION_PRESETS.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setResolutionId(r.id)}
                      className={`rounded-xl border px-3 py-2 text-[11px] font-semibold transition-colors ${
                        resolutionId === r.id
                          ? "border-accent bg-accent/15 text-white"
                          : "border-white/15 text-white/70 hover:border-white/35"
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleExportPng(undefined, false)}
                  className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
                >
                  <Download className="h-4 w-4" />
                  Download Clean {exportTransparent ? "Cutout PNG" : "Studio PNG"}
                </button>
              </div>
            )}

            {/* Other Outputs Grid */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleExportProofSheet}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <LayoutGrid className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  4-Angle Proof Sheet (.PNG)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  3/4, Front, Back &amp; Top in one 2400×1800 client presentation sheet.
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportGlb}
                disabled={busyAction === "glb"}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors disabled:opacity-60 ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Box className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  {busyAction === "glb"
                    ? "Generating 3D model…"
                    : "True 3D Model (.GLB)"}
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  Export geometry + PBR materials + textures for Blender, Spline &amp; AR.
                </span>
              </button>

              <div
                className={`flex flex-col justify-between rounded-2xl border p-4 sm:col-span-2 ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5"
                    : "border-white/10 bg-white/[0.02] opacity-85"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Video className="h-5 w-5 text-accent" />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        3D Product Video Export (MP4 / WebM)
                      </p>
                      <p className="text-[11px] text-white/55">
                        5s animated clip exported directly in your browser (auto MP4 where supported, WebM fallback).
                      </p>
                    </div>
                  </div>
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-white/45" />
                  )}
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-[1.4fr_0.6fr]">
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ["turntable", "360° Spin"],
                        ["lid-open", "Open & Reveal"],
                        ["orbit", "Hero Reveal"],
                        ["showcase", "Float & Sheen"],
                        ["zoom", "Zoom Close-Up"],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setVideoStyle(id)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          videoStyle === id
                            ? "border-accent bg-accent text-[#141210]"
                            : "border-white/15 text-white/75 hover:border-white/40"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap justify-start gap-1.5 sm:justify-end">
                    {(["720p", "1080p", "2k"] as const).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setVideoRes(r)}
                        className={`rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold uppercase transition-colors ${
                          videoRes === r
                            ? "border-emerald-400 bg-emerald-400 text-[#141210]"
                            : "border-white/15 text-white/75 hover:border-white/40"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleExportVideo}
                  disabled={busyAction === "video"}
                  className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-accent text-xs font-bold text-[#141210] transition-colors hover:bg-white disabled:opacity-60"
                >
                  <Video className="h-3.5 w-3.5" />
                  {busyAction === "video"
                    ? `Recording ${videoRes.toUpperCase()} Video…`
                    : `Export ${videoRes.toUpperCase()} Video (5s)`}
                </button>
              </div>

              <button
                type="button"
                onClick={handleExportDieline}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <FileCode2 className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  1:1 mm Dieline (.SVG)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  Vector cut &amp; fold template ({dielineMeta.flatWidthMm}×{dielineMeta.flatHeightMm} mm flat).
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportDielinePdf}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <FileText className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  1:1 Print Dieline (.PDF)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  True-scale vector PDF ready for offset printers, Illustrator &amp; Acrobat.
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportDielineDxf}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Ruler className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  CAD Die-Cutter (.DXF)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  AutoCAD R12 mm layers (CUT &amp; CREASE) for die-makers &amp; CorelDRAW.
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportObj}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <Box className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  3D Mesh (.OBJ)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  Universal geometry export for Cinema 4D, Maya, Blender &amp; KeyShot.
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportHtmlViewer}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                  hasBundleUnlock
                    ? "border-emerald-500/30 bg-emerald-500/5 hover:border-accent"
                    : "border-white/10 bg-white/[0.02] opacity-75 hover:border-white/30"
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <FileCode2 className="h-5 w-5 text-accent" />
                  {hasBundleUnlock ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-white/45" />
                  )}
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  3D Web Embed (.HTML)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  Ready interactive 360° viewer page to embed on Shopify or your website.
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportProjectJson}
                className="flex flex-col items-start rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition-colors hover:border-accent"
              >
                <div className="flex w-full items-center justify-between">
                  <FileJson className="h-5 w-5 text-accent" />
                  <span className="text-[9px] font-semibold uppercase text-emerald-400">Free</span>
                </div>
                <span className="mt-2.5 text-sm font-semibold text-white">
                  Project File (.WFS.JSON)
                </span>
                <span className="mt-1 text-[11px] text-white/55">
                  Save all settings, mm sizes &amp; artwork to reopen or share later.
                </span>
              </button>
            </div>

            {/* Flat print texture exports */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-white/75">
                {hasBundleUnlock ? (
                  <Unlock className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-white/45" />
                )}
                Flat print artwork textures:
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleExportFlat("front")}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-accent hover:text-accent"
                >
                  Front Label PNG
                </button>
                <button
                  type="button"
                  onClick={() => handleExportFlat("back")}
                  className="rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white hover:border-accent hover:text-accent"
                >
                  Back Panel PNG
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- Slide-out Cart Drawer ---------------- */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Design Cart"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCartOpen(false);
          }}
        >
          <aside className="flex h-full w-full max-w-md flex-col border-l border-white/15 bg-[#171514] text-[#f4efe7] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  Your Packaging Cart
                </p>
                <h2 className="mt-0.5 font-aero text-2xl uppercase leading-none text-white">
                  {cart.length} {cart.length === 1 ? "design" : "designs"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close cart"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 hover:border-white/50 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {cart.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 px-5 py-10 text-center">
                  <ShoppingBag className="mx-auto h-7 w-7 text-white/30" />
                  <p className="mt-3 text-sm font-semibold text-white">Your cart is empty</p>
                  <p className="mt-1 text-xs text-white/55">
                    Finish customizing a pack and click <strong>Add to Cart</strong>.
                  </p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-3 ${
                      item.paid
                        ? "border-emerald-500/35 bg-emerald-500/10"
                        : "border-white/10 bg-white/[0.03]"
                    }`}
                  >
                    <div className="flex gap-3">
                      {item.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.thumbnail}
                          alt={item.brand}
                          className="h-16 w-20 shrink-0 rounded-xl border border-white/10 bg-black/40 object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-black/40 text-white/40">
                          <Box className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-white">
                              {item.brand}
                            </p>
                            <p className="truncate text-[11px] text-white/60">
                              {item.templateName} · {item.dimensionsLabel}
                            </p>
                          </div>
                          {!item.paid && (
                            <button
                              type="button"
                              onClick={() => removeCartItem(item.id)}
                              aria-label="Remove item"
                              className="text-white/40 hover:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {item.paid ? (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                              <Unlock className="h-3 w-3" /> Paid · Released
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                loadCartItemIntoStudio(item);
                                setExportOpen(true);
                              }}
                              className="rounded-full bg-[#f4efe7] px-3 py-1 text-[10px] font-semibold text-[#141210] hover:bg-accent"
                            >
                              Download files
                            </button>
                          </div>
                        ) : (
                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="flex gap-1">
                              {(["render", "bundle"] as UnlockTier[]).map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  onClick={() => updateCartItemTier(item.id, t)}
                                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition-colors ${
                                    item.tier === t
                                      ? "border-accent bg-accent/20 text-white"
                                      : "border-white/15 text-white/55 hover:text-white"
                                  }`}
                                >
                                  {t === "render" ? "₹99 PNG" : "₹499 All"}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => loadCartItemIntoStudio(item)}
                              className="text-[10px] font-semibold text-white/60 underline underline-offset-2 hover:text-white"
                            >
                              Edit
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-white/10 bg-[#141312] p-5">
              <div className="mb-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => addCurrentToCart("bundle")}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-white/20 text-[11px] font-semibold text-white hover:border-accent hover:text-accent"
                >
                  + Add Pack
                </button>
                <button
                  type="button"
                  onClick={addLogoDesignToCart}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 text-[11px] font-semibold text-accent hover:bg-accent hover:text-[#141210]"
                >
                  + Logo Design ₹499
                </button>
              </div>
              {invoices.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCartOpen(false);
                    setActiveInvoice(invoices[0]);
                  }}
                  className="mb-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                >
                  <FileText className="h-3.5 w-3.5" /> View Last Invoice ({invoices[0].orderRef})
                </button>
              )}
              <div className="flex items-baseline justify-between">
                <span className="text-xs uppercase tracking-[0.14em] text-white/60">
                  Total to pay
                </span>
                <span className="font-aero text-3xl leading-none text-white">
                  ₹{cartTotal.toLocaleString("en-IN")}
                </span>
              </div>
              <button
                type="button"
                disabled={unpaidCart.length === 0}
                onClick={startCartCheckout}
                className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-sm font-semibold text-[#141210] transition-colors hover:bg-[#ff7442] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Lock className="h-4 w-4" />
                {unpaidCart.length > 0
                  ? `Checkout & Pay via UPI (₹${cartTotal.toLocaleString("en-IN")})`
                  : "All items paid & released"}
              </button>
              <p className="mt-2 text-center text-[10px] text-white/50">
                Direct UPI QR · 0% gateway fee · Instant watermark-free release
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* ---------------- Payment Invoice Ready Modal ---------------- */}
      {activeInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Payment Invoice"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveInvoice(null);
          }}
        >
          <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#171514] p-6 text-[#f4efe7] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-400">
                  Payment Recorded · Files Released
                </p>
                <h2 className="mt-1 font-aero text-3xl uppercase leading-none text-white">
                  Your Invoice is Ready
                </h2>
                <p className="mt-1.5 text-xs text-white/60">
                  Order <span className="font-mono text-white">{activeInvoice.orderRef}</span> · UTR{" "}
                  <span className="font-mono text-white">{activeInvoice.utr}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                aria-label="Close invoice modal"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4 text-xs">
              <div className="space-y-1.5">
                {activeInvoice.items.map((item, idx) => (
                  <div key={`${item.id}-${idx}`} className="flex justify-between gap-3">
                    <span className="truncate text-white/80">{item.title}</span>
                    <span className="shrink-0 font-mono text-white">
                      ₹{item.priceInr.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-baseline justify-between border-t border-white/10 pt-3">
                <span className="uppercase tracking-[0.14em] text-white/60">Total Paid</span>
                <span className="font-aero text-2xl text-emerald-300">
                  ₹{activeInvoice.totalInr.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => openPrintableInvoice(activeInvoice)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent text-xs font-semibold text-[#141210] hover:bg-[#ff7442]"
              >
                <FileText className="h-4 w-4" /> Print / Save PDF Invoice
              </button>
              <a
                href={buildInvoiceMailto(activeInvoice)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/25 text-xs font-semibold text-white hover:border-accent hover:text-accent"
              >
                <Mail className="h-4 w-4" /> Email info@wingsforshare.com
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveInvoice(null);
                setExportOpen(true);
              }}
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#f4efe7] text-xs font-semibold text-[#141210] hover:bg-emerald-300"
            >
              <Download className="h-4 w-4" /> Download Your Clean Files Now
            </button>
            <p className="mt-3 text-center text-[10px] leading-relaxed text-white/45">
              Need an automatic emailed PDF copy sent to your customer? Connect an email API key (e.g. Resend) on Vercel later.
            </p>
          </div>
        </div>
      )}

      {/* ---------------- How It Works Walkthrough Modal ---------------- */}
      <FrontProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onOpenAiPhoto={() => {
          setAiMode("photo");
          setAiOpen(true);
        }}
      />
      <AiPhotoshootModal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        defaultBrand={config.brandName || meta.defaultBrand}
        defaultSubtitle={config.subtitle || meta.defaultSubtitle}
        defaultWeight={config.weightText || meta.defaultWeight}
        defaultShapeLabel={meta.name}
        isPortraitShape={PORTRAIT_SHAPE_IDS.has(config.templateId)}
        initialMode={aiMode}
        logoDataUrl={config.logoDataUrl}
        onApplyTo3D={(imageDataUrl) => {
          patch({ artworkDataUrl: imageDataUrl });
          setViewMode("3d");
          setPreset("front");
          notify("Custom flat label wrapped onto your 3D pack & 2D dieline!");
        }}
        onRequestPay={(tier) => {
          setCheckoutSource("single");
          setCheckoutTier(tier === "single" ? "render" : "bundle");
        }}
      />
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="How to use the 3D packaging studio"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGuideOpen(false);
          }}
        >
          <div className="w-full max-w-xl rounded-3xl border border-white/15 bg-[#171514] p-6 text-[#f4efe7] shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  Quick Walkthrough · 2 Minutes
                </p>
                <h2 className="mt-1 font-aero text-3xl uppercase leading-none text-white">
                  How to get your 3D pack
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close guide"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-xs">
              {[
                {
                  n: "01",
                  title: "Pick Shape & Size (mm)",
                  body: "Choose from 15 real 3D packs (pouch, bottle, carton, can, jar, tin, box) or tap a ready-made luxury preset. Adjust Width, Height & Depth in millimeters.",
                },
                {
                  n: "02",
                  title: "Add Artwork, Text & Logo",
                  body: "Type your brand name & weight, upload front/back artwork (or drag straight onto the 3D pack). Choose No Logo, Have Logo (sits cleanly in its own dedicated slot), or Need Logo (+₹499 / wingsforshare.com).",
                },
                {
                  n: "03",
                  title: "Preview in 3D & 2D Dieline",
                  body: "Pick colors, finish (Matte, Gloss, Kraft, Foil) and backdrop. Drag to spin 360°, scroll to zoom, switch to 2D Dieline, or grab a free watermarked Preview PNG.",
                },
                {
                  n: "04",
                  title: "Add to Cart, Pay by UPI & Download",
                  body: "Choose ₹99 Single Clean Render (PNG + cutout) or ₹499 Full Bundle (4K PNG, cutout, 4-angle proof sheet, 1:1 SVG/PDF/DXF dieline, .GLB/.OBJ 3D model, HTML embed & 2K video). Scan the direct UPI QR (darshanng@okicici), enter your UTR ref, download clean files & save your PDF Invoice.",
                },
              ].map((s) => (
                <li
                  key={s.n}
                  className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
                >
                  <span className="font-mono text-sm font-bold text-accent">{s.n}</span>
                  <div>
                    <p className="text-sm font-semibold text-white">{s.title}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-white/70">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-white/55">
                Questions? <a href="mailto:info@wingsforshare.com" className="underline hover:text-white">info@wingsforshare.com</a> · +91 86187 64541
              </p>
              <button
                type="button"
                onClick={() => {
                  setGuideOpen(false);
                  setTab("shape");
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 text-xs font-semibold text-[#141210] hover:bg-[#ff7442]"
              >
                Start Step 1 <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- Sign In / Create Account / Forgot Password Modal ---------------- */}
      {authOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Customer account"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuthOpen(false);
          }}
        >
          <form
            onSubmit={handleAuthSubmit}
            className="w-full max-w-md rounded-3xl border border-white/15 bg-[#171514] p-6 text-[#f4efe7] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
                  WingsForShare Account
                </p>
                <h2 className="mt-1 font-aero text-3xl uppercase leading-none text-white">
                  {authMode === "signup"
                    ? "Create Account"
                    : authMode === "reset"
                      ? "Reset Password"
                      : "Sign In"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthOpen(false)}
                aria-label="Close sign in"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/70 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {authMode !== "reset" && (
              <div className="mt-5 flex rounded-full border border-white/10 bg-black/30 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthError(null);
                  }}
                  className={`flex-1 rounded-full py-2 transition-colors ${
                    authMode === "signin" ? "bg-[#f4efe7] text-[#141210]" : "text-white/65"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signup");
                    setAuthError(null);
                  }}
                  className={`flex-1 rounded-full py-2 transition-colors ${
                    authMode === "signup" ? "bg-[#f4efe7] text-[#141210]" : "text-white/65"
                  }`}
                >
                  Create account
                </button>
              </div>
            )}

            <div className="mt-5 space-y-3.5">
              {authMode === "signup" && (
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                    Your name
                  </span>
                  <input
                    type="text"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-accent"
                  />
                </label>
              )}
              <label className="block">
                <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                  Email
                </span>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="you@brand.com"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-accent"
                />
              </label>
              <label className="block">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60">
                    {authMode === "reset" ? "New password" : "Password"}
                  </span>
                  {authMode === "signin" && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("reset");
                        setAuthError(null);
                      }}
                      className="text-[11px] font-semibold text-accent underline underline-offset-2 hover:text-white"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white outline-none focus:border-accent"
                />
              </label>

              {authError && (
                <p role="alert" className="text-xs font-medium text-red-300">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center rounded-full bg-accent text-sm font-semibold text-[#141210] transition-colors hover:bg-[#ff7442]"
              >
                {authMode === "signup"
                  ? "Create account"
                  : authMode === "reset"
                    ? "Reset password & sign in"
                    : "Sign in"}
              </button>

              {authMode === "reset" && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("signin");
                    setAuthError(null);
                  }}
                  className="w-full text-center text-xs font-semibold text-white/65 underline underline-offset-2 hover:text-white"
                >
                  Back to sign in
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* ---------------- UPI Payment Checkout Drawer ---------------- */}
      <UpiCheckout
        open={checkoutTier !== null}
        onClose={() => setCheckoutTier(null)}
        items={checkoutItems}
        defaultName={session?.name ?? ""}
        onPaymentConfirm={handlePaymentConfirm}
        confirmLabel="Confirm Payment & Release Files"
      />
    </div>
  );
}
