"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Box,
  Check,
  Download,
  FileText,
  Lock,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Unlock,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brandlogo";
import { UpiCheckout } from "@/components/pack/UpiCheckout";
import { getLangMeta, LABEL_LANGUAGES, type LabelLang } from "@/lib/pack/languages";
import { MERCHANT, formatInr, makeOrderRef, type UpiOrderItem } from "@/lib/pack/services";
import {
  getSession,
  resetPassword,
  signIn,
  signOut,
  signUp,
  type UserRecord,
} from "@/lib/pack/userStore";
import {
  buildInvoiceMailto,
  openPrintableInvoice,
  type InvoiceData,
} from "@/lib/pack/invoice";

type GalleryCategory =
  | "all"
  | "coffee"
  | "tea"
  | "jelly"
  | "pickle"
  | "chocolate"
  | "skincare"
  | "perfume"
  | "drinks"
  | "spices";

type PackageTier = "front99" | "full499" | "combo799";

interface ShowcaseDesign {
  id: string;
  title: string;
  brand: string;
  subtitle: string;
  weight: string;
  category: Exclude<GalleryCategory, "all">;
  shape: string;
  styleTag: string;
  image: string;
  templateId: string;
  keywords: string;
  featured?: boolean;
}

const CATEGORIES: { id: GalleryCategory; label: string }[] = [
  { id: "all", label: "All Designs" },
  { id: "coffee", label: "Coffee" },
  { id: "tea", label: "Tea" },
  { id: "jelly", label: "Jelly & Jam" },
  { id: "pickle", label: "Pickle & Sauce" },
  { id: "chocolate", label: "Chocolate" },
  { id: "skincare", label: "Skincare" },
  { id: "perfume", label: "Perfume" },
  { id: "drinks", label: "Cold Drinks" },
  { id: "spices", label: "Spices" },
];

const SHOWCASE_DESIGNS: ShowcaseDesign[] = [
  {
    id: "coorg-estate",
    title: "COORG ESTATE Degree Filter Coffee",
    brand: "COORG ESTATE",
    subtitle: "Degree Filter Coffee",
    weight: "250 g",
    category: "coffee",
    shape: "Stand-Up Coffee Pouch",
    styleTag: "Peacock Teal & Gold · Original",
    image: "/showcase/sample-coffee.jpg",
    templateId: "pouch",
    keywords: "coffee coffe filter coorg estate teal gold davara pouch bag roast bean arabica",
    featured: true,
  },
  {
    id: "aamra-jelly",
    title: "AAMRA Alphonso Mango Jelly",
    brand: "AAMRA",
    subtitle: "Alphonso Mango Jelly",
    weight: "200 g",
    category: "jelly",
    shape: "Hexagonal Glass Jar",
    styleTag: "Sunlit Marble · Pop",
    image: "/showcase/sample-jelly.png",
    templateId: "jar",
    keywords: "jelly jam preserve mango fruit jar glass honey spread marmalade",
    featured: true,
  },
  {
    id: "chaiwala-tea",
    title: "CHAIWALA Royal Masala Chai",
    brand: "CHAIWALA",
    subtitle: "Royal Masala Chai",
    weight: "200 g",
    category: "tea",
    shape: "Cylindrical Tea Caddy Tin",
    styleTag: "Emerald Crest · Brass",
    image: "/showcase/sample-tea.png",
    templateId: "tin",
    keywords: "tea chai masala assam leaf tin caddy herbal green oolong",
    featured: true,
  },
  {
    id: "cacao-noir",
    title: "CACAO NOIR 72% Dark Chocolate",
    brand: "CACAO NOIR",
    subtitle: "72% Dark Chocolate",
    weight: "100 g",
    category: "chocolate",
    shape: "Foil Chocolate Bar",
    styleTag: "Luxury Dark · Wood",
    image: "/showcase/sample-chocolate.png",
    templateId: "bar",
    keywords: "chocolate choco cacao cocoa bar caramel sweet dessert dark",
    featured: true,
  },
  {
    id: "aura-serum",
    title: "AURA SKIN Vitamin C Glow Serum",
    brand: "AURA SKIN",
    subtitle: "Vitamin C Glow Serum",
    weight: "30 ml",
    category: "skincare",
    shape: "Dropper Bottle + Carton",
    styleTag: "Clinical Luxury · Marble",
    image: "/showcase/sample-serum.png",
    templateId: "bottle",
    keywords: "skincare skin serum glow beauty vitamin bottle dropper cosmetic cream",
    featured: true,
  },
  {
    id: "solar-fizz",
    title: "SOLAR FIZZ Blood Orange Soda",
    brand: "SOLAR FIZZ",
    subtitle: "Blood Orange Soda",
    weight: "330 ml",
    category: "drinks",
    shape: "Sleek Aluminum Drink Can",
    styleTag: "Supermarket Pop · Chilled",
    image: "/showcase/sample-drink.png",
    templateId: "can",
    keywords: "drink soda juice can cold orange citrus fizz beverage cola energy",
    featured: true,
  },
  {
    id: "vedic-spice",
    title: "VEDIC SPICE Kashmiri Garam Masala",
    brand: "VEDIC SPICE",
    subtitle: "Kashmiri Garam Masala",
    weight: "100 g",
    category: "spices",
    shape: "Stand-Up Zipper Pouch",
    styleTag: "Saffron Gold & Maroon",
    image: "/showcase/sample-spice.jpg",
    templateId: "pouch",
    keywords: "spice spices masala garam kashmiri cardamom clove cinnamon pouch powder masala",
    featured: true,
  },
  {
    id: "achaar-pickle",
    title: "ACHAAR HOUSE Royal Mango Pickle",
    brand: "ACHAAR HOUSE",
    subtitle: "Royal Mango Pickle",
    weight: "300 g",
    category: "pickle",
    shape: "Glass Twist-Lid Jar",
    styleTag: "Heritage Kitchen · Sun-Cured",
    image: "/showcase/sample-pickle.jpg",
    templateId: "jar",
    keywords: "pickle achaar mango spicy chutney sauce jar glass oil homemade indian",
    featured: true,
  },
  {
    id: "neelam-perfume",
    title: "NEELAM Mysore Sandalwood Perfume",
    brand: "NEELAM",
    subtitle: "Eau de Parfum",
    weight: "50 ml",
    category: "perfume",
    shape: "Crystal Bottle + Rigid Box",
    styleTag: "Ivory & Brushed Brass",
    image: "/showcase/sample-perfume.jpg",
    templateId: "box",
    keywords: "perfume fragrance scent edp sandalwood mysore bottle luxury box attar gift",
    featured: true,
  },
  {
    id: "kyoto-matcha",
    title: "Kyoto Ceremonial Matcha Tea",
    brand: "KYOTO LEAF",
    subtitle: "Matcha Green Tea",
    weight: "80 g",
    category: "tea",
    shape: "Tea Caddy Tin",
    styleTag: "Editorial Watercolor",
    image: "/art/matcha_editorial_art.jpg",
    templateId: "tin",
    keywords: "tea matcha green leaf ceremonial organic tin healthy",
  },
  {
    id: "citrus-pop-can",
    title: "Zesty Citrus Craft Spritz",
    brand: "ZESTY POP",
    subtitle: "Sparkling Citrus",
    weight: "330 ml",
    category: "drinks",
    shape: "Sleek Aluminum Can",
    styleTag: "Bold Retail Pop",
    image: "/art/citrus_pop_art.jpg",
    templateId: "can",
    keywords: "drink soda juice citrus orange lemon lime can cold sparkling",
  },
  {
    id: "molten-cacao-bar",
    title: "Velvet Single-Origin Cacao",
    brand: "CACAO CRAFT",
    subtitle: "Artisan Dark Bar",
    weight: "100 g",
    category: "chocolate",
    shape: "Foil Chocolate Bar",
    styleTag: "Rich Molten Gloss",
    image: "/art/molten_cacao_art.jpg",
    templateId: "bar",
    keywords: "chocolate choco cacao bar dark truffle dessert sweet",
  },
  {
    id: "silk-parfumerie",
    title: "Silk Botanical Eau de Parfum",
    brand: "SILK BLOOM",
    subtitle: "Botanical Fragrance",
    weight: "50 ml",
    category: "perfume",
    shape: "Rigid Perfume Carton",
    styleTag: "Champagne Silk Luxury",
    image: "/art/parfumerie_silk_art.jpg",
    templateId: "box",
    keywords: "perfume box gift fragrance cosmetic luxury silk floral",
  },
  {
    id: "atelier-espresso",
    title: "Atelier Reserve Espresso",
    brand: "ATELIER ROAST",
    subtitle: "Single Estate Espresso",
    weight: "250 g",
    category: "coffee",
    shape: "Stand-Up Pouch",
    styleTag: "Warm Travertine Luxury",
    image: "/art/espresso_reserve_art.jpg",
    templateId: "pouch",
    keywords: "coffee espresso luxury roast travertine pouch bean",
  },
  {
    id: "sunlit-arabica",
    title: "Sunlit Arabica Pop Coffee",
    brand: "MALABAR",
    subtitle: "Filter Coffee",
    weight: "250 g",
    category: "coffee",
    shape: "Stand-Up Pouch",
    styleTag: "Modern Cream Pop",
    image: "/art/coffee_modern_pop_art.jpg",
    templateId: "pouch",
    keywords: "coffee coffe sunlit cream modern pop pouch filter arabica",
  },
  {
    id: "terracotta-coffee",
    title: "Terracotta Cherry Roast",
    brand: "TERRACOTTA",
    subtitle: "Whole Bean Coffee",
    weight: "250 g",
    category: "coffee",
    shape: "Stand-Up Pouch",
    styleTag: "Warm D2C Botanical",
    image: "/art/coffee_terracotta_art.jpg",
    templateId: "pouch",
    keywords: "coffee coffe terracotta cherry bean roast warm pouch",
  },
  {
    id: "cobalt-coldbrew",
    title: "Cobalt Cold Brew Coffee",
    brand: "COBALT BREW",
    subtitle: "Cold Brew Grind",
    weight: "250 g",
    category: "coffee",
    shape: "Stand-Up Pouch",
    styleTag: "Electric Cobalt Splash",
    image: "/art/coffee_cobalt_art.jpg",
    templateId: "pouch",
    keywords: "coffee coffe cold brew cobalt ice blue splash drink",
  },
  {
    id: "crimson-spiced",
    title: "Madras Ruby Spiced Filter",
    brand: "MADRAS RUBY",
    subtitle: "Heritage Filter",
    weight: "250 g",
    category: "spices",
    shape: "Stand-Up Pouch / Sachet",
    styleTag: "Ruby Velvet · Cardamom",
    image: "/art/coffee_crimson_art.jpg",
    templateId: "pouch",
    keywords: "coffee spices masala cardamom cinnamon ruby filter chai tea",
  },
  {
    id: "midnight-espresso",
    title: "Noir Espresso Foil Reserve",
    brand: "NOIR ESPRESSO",
    subtitle: "Dark Roast Blend",
    weight: "250 g",
    category: "coffee",
    shape: "Stand-Up Pouch",
    styleTag: "Obsidian & Copper Foil",
    image: "/art/coffee_obsidian_art.jpg",
    templateId: "pouch",
    keywords: "coffee coffe espresso noir dark obsidian copper foil luxury",
  },
  {
    id: "botanical-glow",
    title: "Dewy Botanical Elixir",
    brand: "SOLIS GLOW",
    subtitle: "Botanical Serum",
    weight: "30 ml",
    category: "skincare",
    shape: "Glass Dropper Bottle",
    styleTag: "Luminous Pearl & Teal",
    image: "/art/botanical_glow_art.jpg",
    templateId: "bottle",
    keywords: "skincare serum botanical elixir eucalyptus oil face drop beauty",
  },
];

const PACKAGE_META: Record<
  PackageTier,
  {
    name: string;
    price: number;
    badge?: string;
    tagline: string;
    features: string[];
  }
> = {
  front99: {
    name: "Front Design (Starter)",
    price: 99,
    badge: "Start Here",
    tagline: "100% self-serve — pay once & download your clean personalized front design immediately.",
    features: [
      "Instant: Clean watermark-free Front Design PNG with your text",
      "Instant: Opens pre-filled in /studio with your language & + rows",
      "Commercial use included (ads, listings & pitch)",
      "Upgrade anytime to ₹499 Full Pack (+₹400) · PDF invoice",
    ],
  },
  full499: {
    name: "Full Launch Pack + Video",
    price: 499,
    badge: "Most Popular",
    tagline: "100% instant self-serve in /studio — print, AR & 2K video with commercial rights.",
    features: [
      "Instant Studio unlock: 360° 3D Customizer (front & back)",
      "Instant export: 4K PNG (3600×2700), cutout & 4-angle sheet",
      "Instant export: 5s 3D Video (720p, 1080p & 2K · 5 animations · MP4/WebM)",
      "Instant export: 1:1 Print Dieline (.SVG, .PDF & .DXF) + flat labels",
      "Instant export: 3D Models (.GLB & .OBJ) + interactive .HTML embed",
      "Commercial use included + PDF invoice",
    ],
  },
  combo799: {
    name: "Brand Combo Pack",
    price: 799,
    badge: "Best Value",
    tagline: "Instant Full Launch Pack + custom logo design & 3 studio product photos.",
    features: [
      "Instant: Everything in ₹499 Full Launch Pack (self-serve download)",
      "Instant: Personalized Front PNG + printable PDF invoice",
      "Bonus (optional agency): Custom Vector Logo (2 concepts, .SVG/.PNG/.PDF)",
      "Bonus (optional agency): 3× Studio Product Photos (Café, Marble & White)",
    ],
  },
};

const STORE_KEY = "wfs.showcase.orders.v1";
const STUDIO_ORDERS_KEY = "wfs.orders.v1";
const ADMIN_BYPASS_KEY = "wfs.admin.bypass.v1";

interface ShowcaseOrder {
  id: string;
  designId: string;
  designTitle: string;
  image: string;
  brand: string;
  subtitle: string;
  weight: string;
  labelLang?: LabelLang;
  extraRows?: string[];
  logoChoice: "none" | "have" | "need";
  tier: PackageTier;
  amountPaid: number;
  orderRef: string;
  utr: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  createdAt: number;
}

export function PackagingShowcaseApp() {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<UserRecord | null>(null);
  const [orders, setOrders] = useState<ShowcaseOrder[]>([]);
  const [adminBypass, setAdminBypass] = useState(false);
  const [category, setCategory] = useState<GalleryCategory>("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(9);

  // Selected design / customizer modal
  const [activeDesign, setActiveDesign] = useState<ShowcaseDesign | null>(null);
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customProduct, setCustomProduct] = useState("");
  const [brand, setBrand] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [weight, setWeight] = useState("250 g");
  const [labelLang, setLabelLang] = useState<LabelLang>("en");
  const [extraRows, setExtraRows] = useState<string[]>([]);
  const [logoChoice, setLogoChoice] = useState<"none" | "have" | "need">("none");
  const [selectedTier, setSelectedTier] = useState<PackageTier>("front99");

  // Auth popup
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signup" | "signin" | "reset">("signup");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState(false);

  // UPI checkout & upgrade
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [upgradeOrderId, setUpgradeOrderId] = useState<string | null>(null);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);
  const [unlockedOrder, setUnlockedOrder] = useState<ShowcaseOrder | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setSession(getSession());
      try {
        const raw = window.localStorage.getItem(STORE_KEY);
        if (raw) setOrders(JSON.parse(raw) as ShowcaseOrder[]);
        setAdminBypass(window.localStorage.getItem(ADMIN_BYPASS_KEY) === "1");
      } catch {
        // ignore corrupt localStorage
      }
      setHydrated(true);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3200);
  };

  const persistOrders = (next: ShowcaseOrder[]) => {
    setOrders(next);
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota
    }
  };

  const filteredDesigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SHOWCASE_DESIGNS.filter((d) => {
      const catOk = category === "all" || d.category === category;
      if (!catOk) return false;
      if (!q) return true;
      const hay = `${d.title} ${d.brand} ${d.subtitle} ${d.category} ${d.shape} ${d.styleTag} ${d.keywords}`.toLowerCase();
      return hay.includes(q) || hay.includes(q.slice(0, Math.max(3, q.length - 1)));
    });
  }, [category, search]);

  const shownDesigns = filteredDesigns.slice(0, visibleCount);
  const hasMore = filteredDesigns.length > shownDesigns.length;

  const openDesignModal = (design: ShowcaseDesign) => {
    setIsCustomMode(false);
    setActiveDesign(design);
    setBrand(design.brand);
    setSubtitle(design.subtitle);
    setWeight(design.weight);
    setLabelLang("en");
    setExtraRows([]);
    setLogoChoice("none");
    setSelectedTier("front99");
  };

  const openCustomDesignModal = () => {
    setIsCustomMode(true);
    setActiveDesign(SHOWCASE_DESIGNS[0]);
    setCustomProduct("");
    setBrand("");
    setSubtitle("");
    setWeight("250 g");
    setLabelLang("en");
    setExtraRows([]);
    setLogoChoice("none");
    setSelectedTier("front99");
  };

  const activePrice = useMemo(() => {
    if (upgradeOrderId) {
      const existing = orders.find((o) => o.id === upgradeOrderId);
      if (existing) {
        return Math.max(99, PACKAGE_META[selectedTier].price - existing.amountPaid);
      }
    }
    return PACKAGE_META[selectedTier].price + (logoChoice === "need" && selectedTier !== "combo799" ? 499 : 0);
  }, [upgradeOrderId, orders, selectedTier, logoChoice]);

  const checkoutItems: UpiOrderItem[] = useMemo(() => {
    if (upgradeOrderId) {
      const existing = orders.find((o) => o.id === upgradeOrderId);
      if (existing) {
        return [
          {
            id: `upg-${existing.id}-${selectedTier}`,
            title: `Upgrade to ${PACKAGE_META[selectedTier].name}`,
            subtitle: `${existing.brand} · minus ${formatInr(existing.amountPaid)} already paid`,
            priceInr: activePrice,
          },
        ];
      }
    }
    const items: UpiOrderItem[] = [
      {
        id: `${activeDesign?.id || "custom"}-${selectedTier}`,
        title: `${PACKAGE_META[selectedTier].name} — ${brand.trim() || activeDesign?.brand || "Custom Pack"}`,
        subtitle: `${isCustomMode ? customProduct || "Custom Product" : activeDesign?.shape || "Pack"} · ${weight || "250 g"}`,
        priceInr: PACKAGE_META[selectedTier].price,
      },
    ];
    if (logoChoice === "need" && selectedTier !== "combo799") {
      items.push({
        id: "logo-design-addon",
        title: "Custom Vector Logo Design (Add-On)",
        subtitle: "SVG + PNG + PDF · 2 concepts by WingsForShare",
        priceInr: 499,
      });
    }
    return items;
  }, [upgradeOrderId, orders, selectedTier, activePrice, activeDesign, brand, isCustomMode, customProduct, weight, logoChoice]);

  const startPayFlow = () => {
    setUpgradeOrderId(null);
    if (adminBypass) {
      handlePaymentConfirm({
        orderRef: `TEST-${makeOrderRef().replace("WFS-", "")}`,
        utr: "ADMIN-BYPASS",
        amountInr: activePrice,
        customerName: session?.name || "Admin Tester",
        customerPhone: "",
        customerEmail: session?.email || "demo@wingsforshare.com",
      });
      return;
    }
    if (!session) {
      setAuthError(null);
      setAuthMode("signup");
      setPendingCheckout(true);
      setAuthOpen(true);
      return;
    }
    setCheckoutOpen(true);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      const user =
        authMode === "signup"
          ? signUp(authEmail, authName, authPassword)
          : authMode === "reset"
            ? resetPassword(authEmail, authPassword)
            : signIn(authEmail, authPassword);
      setSession(user);
      setAuthOpen(false);
      setAuthPassword("");
      notify(
        authMode === "signup"
          ? `Welcome ${user.name}! Continue to UPI payment.`
          : authMode === "reset"
            ? "Password updated & signed in."
            : `Signed in as ${user.name}.`
      );
      if (pendingCheckout) {
        setPendingCheckout(false);
        setCheckoutOpen(true);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not continue.");
    }
  };

  const handlePaymentConfirm = (info: {
    orderRef: string;
    utr: string;
    amountInr: number;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
  }) => {
    const invoice: InvoiceData = {
      orderRef: info.orderRef,
      utr: info.utr,
      customerName: info.customerName || session?.name || "Customer",
      customerPhone: info.customerPhone,
      customerEmail: info.customerEmail || session?.email || "",
      issuedAt: Date.now(),
      items: checkoutItems,
      totalInr: info.amountInr,
    };

    let targetOrder: ShowcaseOrder;
    if (upgradeOrderId) {
      const existing = orders.find((o) => o.id === upgradeOrderId);
      if (existing) {
        targetOrder = {
          ...existing,
          tier: selectedTier,
          amountPaid: existing.amountPaid + info.amountInr,
          orderRef: info.orderRef,
          utr: info.utr,
        };
        persistOrders(orders.map((o) => (o.id === existing.id ? targetOrder : o)));
      } else {
        targetOrder = {
          id: `o${Date.now()}`,
          designId: activeDesign?.id || "custom",
          designTitle: isCustomMode ? customProduct || "Custom Design" : activeDesign?.title || "Packaging Design",
          image: activeDesign?.image || "/showcase/sample-coffee.jpg",
          brand: brand.trim() || activeDesign?.brand || "BRAND",
          subtitle: subtitle.trim() || activeDesign?.subtitle || "",
          weight: weight.trim() || "250 g",
          labelLang,
          extraRows: extraRows.map((r) => r.trim()).filter(Boolean),
          logoChoice,
          tier: selectedTier,
          amountPaid: info.amountInr,
          orderRef: info.orderRef,
          utr: info.utr,
          customerName: invoice.customerName,
          customerPhone: info.customerPhone,
          customerEmail: invoice.customerEmail || "",
          createdAt: Date.now(),
        };
        persistOrders([targetOrder, ...orders]);
      }
      setUpgradeOrderId(null);
    } else {
      targetOrder = {
        id: `o${Date.now()}`,
        designId: activeDesign?.id || "custom",
        designTitle: isCustomMode ? customProduct || "Custom Design" : activeDesign?.title || "Packaging Design",
        image: activeDesign?.image || "/showcase/sample-coffee.jpg",
        brand: brand.trim() || activeDesign?.brand || "BRAND",
        subtitle: subtitle.trim() || activeDesign?.subtitle || "",
        weight: weight.trim() || "250 g",
        labelLang,
        extraRows: extraRows.map((r) => r.trim()).filter(Boolean),
        logoChoice,
        tier: selectedTier,
        amountPaid: info.amountInr,
        orderRef: info.orderRef,
        utr: info.utr,
        customerName: invoice.customerName,
        customerPhone: info.customerPhone,
        customerEmail: invoice.customerEmail || "",
        createdAt: Date.now(),
      };
      persistOrders([targetOrder, ...orders]);
    }

    setCheckoutOpen(false);
    setActiveDesign(null);
    // Sync unlock directly into /studio (wfs.orders.v1) so .SVG, .GLB, 4K PNG & proof sheet unlock right away.
    try {
      const rawStudio = window.localStorage.getItem(STUDIO_ORDERS_KEY);
      const studioOrders = rawStudio ? (JSON.parse(rawStudio) as Array<Record<string, unknown>>) : [];
      const studioTier = targetOrder.tier === "front99" ? "render" : "bundle";
      const nowTs = Date.now();
      const nextStudioOrders = [
        {
          id: `u${nowTs}`,
          tier: studioTier,
          orderRef: targetOrder.orderRef,
          utr: targetOrder.utr,
          amountInr: info.amountInr,
          packLabel: `${targetOrder.brand} · ${targetOrder.weight}`,
          unlockedAt: nowTs,
        },
        ...studioOrders,
      ].slice(0, 50);
      window.localStorage.setItem(STUDIO_ORDERS_KEY, JSON.stringify(nextStudioOrders));
    } catch {
      // ignore quota
    }
    setUnlockedOrder(targetOrder);
    setActiveInvoice(invoice);
    notify("Payment recorded! Your clean files & studio exports are unlocked.");
  };

  const downloadCleanImage = (order: ShowcaseOrder) => {
    const slug = (order.brand || "pack").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const extras = (order.extraRows ?? []).map((r) => r.trim()).filter(Boolean);
    const hasCustomCopy = Boolean(order.brand || order.subtitle || extras.length);

    if (!hasCustomCopy) {
      const link = document.createElement("a");
      link.href = order.image;
      link.download = `${slug}-${order.tier}-front-clean.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      notify("Clean watermark-free design downloaded!");
      return;
    }

    // Composite a crisp 1200x1200 clean PNG instantly in-browser with the user's exact brand,
    // language script, weight & + rows — zero manual waiting!
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const size = 1200;
      const footerH = extras.length > 0 ? 185 + Math.min(3, extras.length) * 34 : 150;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size + footerH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        const link = document.createElement("a");
        link.href = order.image;
        link.download = `${slug}-${order.tier}-front-clean.png`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        return;
      }
      const langFont = getLangMeta(order.labelLang).fontFamily;
      ctx.fillStyle = "#171412";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw clean watermark-free showcase image at top
      const iw = img.naturalWidth || size;
      const ih = img.naturalHeight || size;
      const scale = Math.max(size / iw, size / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, size, size);
      ctx.clip();
      ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
      ctx.restore();

      // Brand spec footer strip with native regional font
      ctx.fillStyle = "#171412";
      ctx.fillRect(0, size, size, footerH);
      ctx.fillStyle = "#e85a2a";
      ctx.fillRect(0, size, size, 6);

      ctx.textAlign = "center";
      ctx.fillStyle = "#f7f4ef";
      ctx.font = `700 44px ${langFont}`;
      ctx.fillText(order.brand || "BRAND", size / 2, size + 62, size - 80);

      ctx.fillStyle = "rgba(247,244,239,0.78)";
      ctx.font = `600 26px ${langFont}`;
      const subLine = [order.subtitle, order.weight].filter(Boolean).join("  ·  ");
      ctx.fillText(subLine, size / 2, size + 106, size - 80);

      extras.slice(0, 3).forEach((rowText, idx) => {
        ctx.fillStyle = "#ffb08f";
        ctx.font = `600 22px ${langFont}`;
        ctx.fillText(rowText, size / 2, size + 146 + idx * 34, size - 80);
      });

      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      link.download = `${slug}-${order.tier}-personalized-clean.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      notify("Personalized clean PNG downloaded instantly!");
    };
    img.onerror = () => {
      const link = document.createElement("a");
      link.href = order.image;
      link.download = `${slug}-${order.tier}-front-clean.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      notify("Clean design downloaded!");
    };
    img.src = order.image;
  };

  const openOrderInStudio = (order: ShowcaseOrder) => {
    const matched = SHOWCASE_DESIGNS.find((d) => d.id === order.designId);
    try {
      window.sessionStorage.setItem(
        "wfs.studio.handoff",
        JSON.stringify({
          templateId: matched?.templateId || "pouch",
          brandName: order.brand,
          subtitle: order.subtitle,
          weightText: order.weight,
          labelLang: order.labelLang ?? "en",
          extraRows: order.extraRows ?? [],
          // Wrap the actual selected showcase design onto the 3D pack instead of old default art
          artworkDataUrl: order.image,
          photoId: null,
          fitMode: "cover",
        }),
      );
    } catch {
      // ignore sessionStorage error
    }
    window.location.href = "/studio";
  };

  const startUpgrade = (order: ShowcaseOrder, nextTier: PackageTier) => {
    setUnlockedOrder(null);
    setOrdersOpen(false);
    setUpgradeOrderId(order.id);
    setSelectedTier(nextTier);
    setActiveDesign(SHOWCASE_DESIGNS.find((d) => d.id === order.designId) || SHOWCASE_DESIGNS[0]);
    setBrand(order.brand);
    setCheckoutOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#f7f4ef] text-[#171412] font-aero-sans">
      {adminBypass && (
        <div className="flex items-center justify-center gap-3 bg-[#171412] px-4 py-1.5 text-[11px] font-semibold text-emerald-300">
          <span>Admin Test Bypass ON — payment skipped in this browser</span>
          <Link href="/admin" className="underline hover:text-white">
            Manage in /admin
          </Link>
        </div>
      )}
      {/* ---------------- Clean Single Header ---------------- */}
      <header className="sticky top-0 z-30 border-b border-black/10 bg-[#f7f4ef]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <a
              href={MERCHANT.website}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WingsForShare"
              className="shrink-0"
            >
              <BrandLogo className="h-7 w-auto" />
            </a>
            <span className="hidden h-5 w-px bg-black/15 sm:block" />
            <span className="hidden text-xs font-semibold uppercase tracking-[0.16em] text-black/60 sm:block">
              Pack Studio
            </span>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/studio"
              className="hidden h-9 items-center gap-1.5 rounded-full border border-black/15 bg-white px-3.5 text-xs font-semibold text-[#171412] transition-colors hover:border-[#171412] sm:inline-flex"
            >
              <Box className="h-3.5 w-3.5 text-[#d94b1e]" /> 3D Customizer
            </Link>
            {hydrated && orders.length > 0 && (
              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 bg-white px-3.5 text-xs font-semibold text-[#171412] hover:border-[#171412]"
              >
                <Download className="h-3.5 w-3.5 text-emerald-700" />
                My Designs ({orders.length})
              </button>
            )}
            {hydrated && session ? (
              <button
                type="button"
                onClick={() => {
                  signOut();
                  setSession(null);
                  notify("Signed out.");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/15 bg-white px-3 text-xs font-semibold text-[#171412] hover:border-black/40"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden max-w-[90px] truncate sm:inline">{session.name}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthMode("signup");
                  setPendingCheckout(false);
                  setAuthOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#171412] px-4 text-xs font-semibold text-[#f7f4ef] transition-colors hover:bg-[#e85a2a] hover:text-[#141210]"
              >
                <User className="h-3.5 w-3.5" /> Sign up
              </button>
            )}
          </nav>
        </div>
      </header>

      {/* ---------------- Hero Section ---------------- */}
      <section className="mx-auto max-w-7xl px-4 pb-6 pt-10 text-center sm:px-6 sm:pt-14">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#d94b1e] shadow-sm">
          <Sparkles className="h-3.5 w-3.5" /> Direct UPI · Commercial Rights · Starting at ₹99
        </span>
        <h1 className="mx-auto mt-4 max-w-[18ch] font-aero text-4xl uppercase leading-[0.94] tracking-tight text-[#171412] sm:text-6xl">
          Commercial packaging that sells
        </h1>
        <p className="mx-auto mt-3 max-w-[60ch] text-sm leading-relaxed text-black/65 sm:text-base">
          Browse ready commercial designs for <strong>Coffee, Tea, Jelly, Chocolate, Skincare, Drinks &amp; Spices</strong>.
          Pick one you love (or create your own), sign up, start at <strong>₹99</strong> for your clean Front Design, and upgrade step-by-step to the <strong>₹499 Full Pack</strong> or <strong>₹799 Combo</strong>.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={openCustomDesignModal}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[#e85a2a] px-6 text-sm font-semibold text-[#141210] shadow-md transition-colors hover:bg-[#171412] hover:text-white"
          >
            <Sparkles className="h-4 w-4" /> Make My Own Design (₹99)
          </button>
          <Link
            href="/studio"
            className="inline-flex h-12 items-center gap-2 rounded-full border border-black/20 bg-white px-6 text-sm font-semibold text-[#171412] transition-colors hover:border-[#171412]"
          >
            <Box className="h-4 w-4" /> Open 3D &amp; Dieline Studio
          </Link>
        </div>

        {/* Simple 3-Step Visual Journey */}
        <div className="mx-auto mt-8 grid max-w-3xl gap-2.5 text-left sm:grid-cols-3">
          {[
            { n: "01", t: "Browse & Pick Design", d: "Click Coffee, Tea, Jelly or search any product." },
            { n: "02", t: "Sign Up & Pay ₹99", d: "Direct UPI QR (0% fee) unlocks clean Front Design." },
            { n: "03", t: "Upgrade Step-by-Step", d: "Add ₹499 Full Pack (3D + Dieline) or ₹799 Combo anytime." },
          ].map((s) => (
            <div key={s.n} className="rounded-2xl border border-black/10 bg-white p-3.5 shadow-sm">
              <span className="font-mono text-xs font-bold text-[#d94b1e]">{s.n}</span>
              <p className="mt-0.5 text-sm font-semibold text-[#171412]">{s.t}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-black/60">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- Search & Category Filter Bar ---------------- */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-col gap-3 rounded-3xl border border-black/10 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCategory(c.id);
                    setVisibleCount(9);
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-[#171412] text-white"
                      : "bg-[#f4efe6] text-black/75 hover:bg-black/10 hover:text-[#171412]"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-black/45" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coffee, tea, jelly, serum…"
              aria-label="Search packaging designs"
              className="h-10 w-full rounded-full border border-black/15 bg-[#f7f4ef] pl-10 pr-4 text-xs text-[#171412] outline-none focus:border-[#e85a2a]"
            />
          </div>
        </div>
      </section>

      {/* ---------------- Protected Non-Downloadable Design Gallery ---------------- */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#171412]">
              {category === "all" ? "Featured Commercial Designs" : `${CATEGORIES.find((c) => c.id === category)?.label} Designs`} ({filteredDesigns.length})
            </h2>
            <p className="text-xs text-black/55">
              Previews are watermarked &amp; non-downloadable. Select any design to sign up &amp; unlock from ₹99.
            </p>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shownDesigns.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => openDesignModal(d)}
              onContextMenu={(e) => e.preventDefault()}
              className="group overflow-hidden rounded-3xl border border-black/10 bg-white text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#e85a2a] hover:shadow-xl"
            >
              {/* Protected non-downloadable preview wrapper */}
              <div className="relative aspect-square w-full select-none overflow-hidden bg-[#efeae1]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={d.image}
                  alt={d.title}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="pointer-events-none h-full w-full select-none object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                {/* Watermark + transparent click-shield prevents right-click Save Image */}
                <div
                  aria-hidden="true"
                  onContextMenu={(e) => e.preventDefault()}
                  className="absolute inset-0 flex flex-col items-center justify-center bg-black/[0.04]"
                >
                  <span className="-rotate-[24deg] select-none whitespace-nowrap rounded px-2 py-0.5 font-mono text-xs font-bold uppercase tracking-[0.28em] text-white/75 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                    WingsForShare · Preview
                  </span>
                </div>
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
                  <Lock className="h-3 w-3 text-[#ff8f66]" /> Non-downloadable preview
                </span>
                {d.featured && (
                  <span className="absolute right-3 top-3 rounded-full bg-[#e85a2a] px-2.5 py-1 text-[10px] font-bold uppercase text-[#141210]">
                    Studio Ready
                  </span>
                )}
              </div>

              <div className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-snug text-[#171412]">{d.title}</p>
                  <p className="mt-0.5 text-xs text-black/55">
                    {d.shape} · {d.styleTag}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-[#171412] px-3 py-1 text-xs font-bold text-white group-hover:bg-[#e85a2a] group-hover:text-[#141210]">
                  ₹99
                </span>
              </div>
            </button>
          ))}
        </div>

        {hasMore && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 6)}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-black/20 bg-white px-6 text-xs font-semibold text-[#171412] hover:border-[#171412]"
            >
              Show More Ready Designs ({filteredDesigns.length - shownDesigns.length} more)
            </button>
          </div>
        )}
      </section>

      {/* ---------------- Step-by-Step Packages Section ---------------- */}
      <section className="border-t border-black/10 bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#d94b1e]">
              Simple Transparent Pricing
            </p>
            <h2 className="mt-1 font-aero text-3xl uppercase text-[#171412] sm:text-4xl">
              Pay per pack · No monthly subscription
            </h2>
            <p className="mx-auto mt-2 max-w-[58ch] text-xs leading-relaxed text-black/65 sm:text-sm">
              Why pay ₹836–₹5,481/month when you only need a launch-ready pack? Start at{" "}
              <strong>₹99</strong>, upgrade step-by-step anytime, and get{" "}
              <strong>commercial rights included on every paid pack</strong>.
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {(["front99", "full499", "combo799"] as PackageTier[]).map((tierKey) => {
              const pkg = PACKAGE_META[tierKey];
              const featured = tierKey === "full499";
              return (
                <div
                  key={tierKey}
                  className={`flex flex-col justify-between rounded-3xl border p-6 ${
                    featured
                      ? "border-[#e85a2a] bg-[#171412] text-[#f4efe7] shadow-xl"
                      : "border-black/10 bg-[#f7f4ef] text-[#171412]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider">{pkg.name}</span>
                      {pkg.badge && (
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                            featured ? "bg-[#e85a2a] text-[#141210]" : "bg-black/10 text-[#171412]"
                          }`}
                        >
                          {pkg.badge}
                        </span>
                      )}
                    </div>
                    <p className="mt-3 font-aero text-5xl">{formatInr(pkg.price)}</p>
                    <p className={`mt-1.5 text-xs leading-relaxed ${featured ? "text-white/70" : "text-black/65"}`}>
                      {pkg.tagline}
                    </p>
                    <ul className="mt-4 space-y-2 text-xs">
                      {pkg.features.map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <Check className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${featured ? "text-[#ff8f66]" : "text-emerald-700"}`} />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      openCustomDesignModal();
                      setSelectedTier(tierKey);
                    }}
                    className={`mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full text-xs font-semibold transition-colors ${
                      featured
                        ? "bg-[#e85a2a] text-[#141210] hover:bg-white"
                        : "bg-[#171412] text-white hover:bg-[#e85a2a] hover:text-[#141210]"
                    }`}
                  >
                    Choose {formatInr(pkg.price)} <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Why Pay Per Pack vs Typical Monthly Subscriptions + Plain-English Glossary */}
          <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="overflow-x-auto rounded-3xl border border-black/10 bg-[#f7f4ef] p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d94b1e]">
                Compare Before You Pay
              </p>
              <table className="mt-3 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-black/10 text-[10px] uppercase tracking-wider text-black/50">
                    <th className="pb-2 pr-3 font-semibold">Feature</th>
                    <th className="pb-2 pr-3 font-semibold">Typical Monthly Tools</th>
                    <th className="pb-2 font-bold text-[#171412]">WingsForShare</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  <tr>
                    <td className="py-2 pr-3 font-medium">Price model</td>
                    <td className="py-2 pr-3 text-black/60">₹836 – ₹5,481 / month</td>
                    <td className="py-2 font-bold text-emerald-800">₹99 – ₹799 one-time</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-medium">Commercial use</td>
                    <td className="py-2 pr-3 text-black/60">Only on ₹5,481/mo Business</td>
                    <td className="py-2 font-bold text-emerald-800">Included on all paid packs</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-medium">Video &amp; 4K print</td>
                    <td className="py-2 pr-3 text-black/60">₹1,579/mo Pro (1080p, personal only)</td>
                    <td className="py-2 font-bold text-emerald-800">₹499 one-time (720p/1080p/2K MP4/WebM)</td>
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 font-medium">Agency / Unlimited</td>
                    <td className="py-2 pr-3 text-black/60">₹5,481/mo Business</td>
                    <td className="py-2 font-bold text-emerald-800">₹2,499/mo (54% less)</td>
                  </tr>
                </tbody>
              </table>
              <Link
                href="/pricing"
                className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#d94b1e] underline hover:text-[#171412]"
              >
                See full pricing comparison <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="rounded-3xl border border-black/10 bg-[#f7f4ef] p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d94b1e]">
                Quick Terms Explained
              </p>
              <dl className="mt-3 space-y-2.5 text-xs">
                <div>
                  <dt className="font-bold text-[#171412]">Dieline (.SVG)</dt>
                  <dd className="text-black/65">The flat cut-and-fold drawing your printer uses to manufacture the pack.</dd>
                </div>
                <div>
                  <dt className="font-bold text-[#171412]">2K / 4K Sharpness</dt>
                  <dd className="text-black/65">2K is fine for websites; 4K (3600×2700) is sharper for marketplaces, ads &amp; print.</dd>
                </div>
                <div>
                  <dt className="font-bold text-[#171412]">Commercial Rights</dt>
                  <dd className="text-black/65">Full permission to sell products, list on Amazon/Blinkit, and run ads — included from ₹99.</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Clean Footer ---------------- */}
      <footer className="border-t border-black/10 bg-[#f7f4ef] px-4 py-7 text-center text-xs text-black/60">
        <p>
          <strong>WingsForShare Digital Solutions</strong> · Direct UPI (
          <span className="font-mono">{MERCHANT.upiId}</span>) ·{" "}
          <a href={`mailto:${MERCHANT.email}`} className="underline hover:text-[#171412]">
            {MERCHANT.email}
          </a>{" "}
          · {MERCHANT.phoneDisplay} ·{" "}
          <a href={MERCHANT.website} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#171412]">
            wingsforshare.com
          </a>
        </p>
        <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-black/65">
          <Link href="/pricing" className="underline hover:text-[#171412]">Pricing</Link>
          <Link href="/studio" className="underline hover:text-[#171412]">3D Studio</Link>
          <Link href="/privacy" className="underline hover:text-[#171412]">Privacy Policy</Link>
          <Link href="/terms" className="underline hover:text-[#171412]">Terms &amp; License</Link>
          <Link href="/refund" className="underline hover:text-[#171412]">Refund Policy</Link>
        </div>
        <p className="mx-auto mt-2.5 max-w-2xl text-[10px] text-black/45">
          Sample barcodes, badges &amp; nutrition text are editable templates. Please verify FSSAI, GS1 barcode, MRP &amp; Legal Metrology declarations before commercial print.
        </p>
      </footer>

      {/* ---------------- Select Design / Customize & Buy Modal ---------------- */}
      {activeDesign && !checkoutOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveDesign(null);
          }}
        >
          <div className="grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl bg-[#f7f4ef] text-[#171412] shadow-2xl md:grid-cols-[0.95fr_1.05fr]">
            {/* Left Watermarked Preview */}
            <div className="relative bg-[#eae4d9] p-5">
              <div
                onContextMenu={(e) => e.preventDefault()}
                className="relative aspect-square w-full select-none overflow-hidden rounded-2xl border border-black/10"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeDesign.image}
                  alt={activeDesign.title}
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  className="pointer-events-none h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/[0.06]">
                  <span className="-rotate-[24deg] select-none font-mono text-sm font-bold uppercase tracking-[0.28em] text-white/80 drop-shadow">
                    WingsForShare · Preview
                  </span>
                </div>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-black/60">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Watermark removed immediately after UPI payment.
              </p>
            </div>

            {/* Right Customize & Package Picker */}
            <div className="space-y-4 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#d94b1e]">
                    {isCustomMode ? "Create Custom Design" : activeDesign.shape}
                  </p>
                  <h3 className="mt-0.5 text-xl font-bold text-[#171412]">
                    {isCustomMode ? "Tell us your product" : activeDesign.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveDesign(null)}
                  aria-label="Close"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-black/15 text-black/60 hover:text-black"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {isCustomMode && (
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-black/60">
                      Product Type (anything!)
                    </span>
                    <input
                      type="text"
                      value={customProduct}
                      onChange={(e) => setCustomProduct(e.target.value)}
                      placeholder="Coffee, Masala Tea, Mango Jelly, Pickle, Serum…"
                      className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#e85a2a]"
                    />
                  </label>
                )}
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-black/60">
                    Your Brand Name
                  </span>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="MALABAR"
                    className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#e85a2a]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-black/60">
                    Net Weight / Size
                  </span>
                  <input
                    type="text"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="250 g"
                    className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#e85a2a]"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-black/60">
                    Subtitle / Variant
                  </span>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Filter Coffee / Mango Jelly"
                    style={{ fontFamily: getLangMeta(labelLang).fontFamily }}
                    className="w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#e85a2a]"
                  />
                </label>

                <div className="sm:col-span-2">
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-black/60">
                    Label Language (Regional Supported)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {LABEL_LANGUAGES.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLabelLang(l.id)}
                        className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                          labelLang === l.id
                            ? "border-[#171412] bg-[#171412] text-white"
                            : "border-black/15 bg-white text-black/75 hover:border-black/40"
                        }`}
                      >
                        {l.native}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-black/60">
                      Extra Label Rows ({extraRows.length}/6)
                    </span>
                    <button
                      type="button"
                      disabled={extraRows.length >= 6}
                      onClick={() => setExtraRows((prev) => [...prev, ""])}
                      className="inline-flex items-center gap-1 rounded-full bg-[#171412] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#e85a2a] hover:text-[#141210] disabled:opacity-40"
                    >
                      <Plus className="h-3 w-3" /> Add Row
                    </button>
                  </div>
                  {extraRows.length > 0 && (
                    <div className="space-y-1.5">
                      {extraRows.map((val, idx) => (
                        <div key={idx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            maxLength={48}
                            value={val}
                            onChange={(e) => {
                              const next = [...extraRows];
                              next[idx] = e.target.value;
                              setExtraRows(next);
                            }}
                            placeholder={`Row ${idx + 1}: MRP, FSSAI, tagline, regional text…`}
                            style={{ fontFamily: getLangMeta(labelLang).fontFamily }}
                            className="min-w-0 flex-1 rounded-xl border border-black/15 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#e85a2a]"
                          />
                          <button
                            type="button"
                            aria-label="Remove row"
                            onClick={() => setExtraRows((prev) => prev.filter((_, i) => i !== idx))}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-black/15 text-black/55 hover:border-red-500 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-black/60">
                  Do you have a brand logo?
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ["none", "No Logo"],
                      ["have", "Have Logo"],
                      ["need", "Need Logo (+₹499)"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setLogoChoice(id)}
                      className={`rounded-xl border px-2 py-2 text-[10px] font-semibold transition-colors ${
                        logoChoice === id
                          ? "border-[#e85a2a] bg-[#e85a2a]/15 text-[#171412]"
                          : "border-black/10 bg-white text-black/70 hover:border-black/30"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {logoChoice === "need" && (
                  <p className="mt-1.5 text-[10px] text-black/60">
                    Included free in <strong>₹799 Combo Pack</strong>, or add-on for +₹499 via{" "}
                    <a href={MERCHANT.website} target="_blank" rel="noopener noreferrer" className="underline">
                      wingsforshare.com
                    </a>.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-black/60">
                  Choose Package
                </span>
                {(["front99", "full499", "combo799"] as PackageTier[]).map((tk) => {
                  const p = PACKAGE_META[tk];
                  const active = selectedTier === tk;
                  return (
                    <button
                      key={tk}
                      type="button"
                      onClick={() => setSelectedTier(tk)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? "border-[#e85a2a] bg-[#171412] text-white"
                          : "border-black/10 bg-white text-[#171412] hover:border-black/30"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold">{p.name}</p>
                        <p className={`text-[10px] ${active ? "text-white/70" : "text-black/55"}`}>
                          {tk === "front99"
                            ? "Clean Front PNG · Upgrade later!"
                            : tk === "full499"
                              ? "4K + 3D + Dieline + .GLB + 360° Video"
                              : "Full Pack + Custom Logo + 3 Studio Photos"}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold">{formatInr(p.price)}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={startPayFlow}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#e85a2a] text-sm font-semibold text-[#141210] transition-colors hover:bg-[#171412] hover:text-white"
              >
                {adminBypass
                  ? "Bypass Payment (Admin Test)"
                  : `${session ? "Pay via UPI" : "Sign Up & Pay"} — ${formatInr(activePrice)}`}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- Sign Up / Sign In / Forgot Password Modal ---------------- */}
      {authOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAuthOpen(false);
          }}
        >
          <form
            onSubmit={handleAuthSubmit}
            className="w-full max-w-sm space-y-3 rounded-3xl bg-[#171412] p-6 text-[#f4efe7] shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#ff8f66]">
                  {pendingCheckout ? "Quick Step Before Payment" : "Customer Account"}
                </p>
                <h2 className="mt-0.5 font-aero text-2xl uppercase">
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
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-white/60 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {authMode === "signup" && (
              <input
                type="text"
                required
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
              />
            )}
            <input
              type="email"
              required
              value={authEmail}
              onChange={(e) => setAuthEmail(e.target.value)}
              placeholder="Email address"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
            />
            <input
              type="password"
              required
              minLength={6}
              value={authPassword}
              onChange={(e) => setAuthPassword(e.target.value)}
              placeholder={authMode === "reset" ? "New password (min 6 chars)" : "Password"}
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs outline-none focus:border-[#e85a2a]"
            />
            {authError && (
              <p className="rounded-lg bg-red-500/20 px-3 py-2 text-[11px] text-red-200">{authError}</p>
            )}
            <button
              type="submit"
              className="h-11 w-full rounded-full bg-[#e85a2a] text-xs font-bold text-[#141210] hover:bg-white"
            >
              {authMode === "signup"
                ? pendingCheckout
                  ? `Sign Up & Continue to ${formatInr(activePrice)} Payment`
                  : "Create Account"
                : authMode === "reset"
                  ? "Reset Password & Sign In"
                  : "Sign In"}
            </button>
            <div className="flex justify-between text-[11px] text-white/65">
              {authMode !== "signin" ? (
                <button type="button" onClick={() => setAuthMode("signin")} className="underline">
                  Already have an account?
                </button>
              ) : (
                <button type="button" onClick={() => setAuthMode("signup")} className="underline">
                  Create account
                </button>
              )}
              {authMode === "signin" && (
                <button type="button" onClick={() => setAuthMode("reset")} className="underline">
                  Forgot password?
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* ---------------- Unlocked Download + Step-by-Step Upgrade Modal ---------------- */}
      {unlockedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 text-[#171412] shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  <Unlock className="h-3.5 w-3.5" /> Unlocked · {unlockedOrder.orderRef}
                </p>
                <h2 className="mt-1 text-2xl font-bold">
                  {unlockedOrder.brand} — Ready!
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setUnlockedOrder(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-black/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => downloadCleanImage(unlockedOrder)}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Download className="h-4 w-4" /> Download Personalized PNG
              </button>
              {activeInvoice && (
                <button
                  type="button"
                  onClick={() => openPrintableInvoice(activeInvoice)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-black/20 px-4 text-xs font-semibold hover:border-black"
                >
                  <FileText className="h-4 w-4" /> PDF Invoice
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => openOrderInStudio(unlockedOrder)}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#171412] text-xs font-bold text-white hover:bg-[#e85a2a] hover:text-[#141210]"
            >
              <Box className="h-4 w-4" /> Open Pre-Filled in 3D Studio (Instant Downloads)
            </button>

            <a
              href={`https://wa.me/${MERCHANT.whatsappNumber}?text=${encodeURIComponent(
                `Hi WingsForShare, quick support question on order ${unlockedOrder.orderRef} (${PACKAGE_META[unlockedOrder.tier].name}).\nBrand: ${unlockedOrder.brand}\nLanguage: ${getLangMeta(unlockedOrder.labelLang).label} (${getLangMeta(unlockedOrder.labelLang).native})${(unlockedOrder.extraRows ?? []).length ? `\nExtra Rows: ${(unlockedOrder.extraRows ?? []).join(" | ")}` : ""}\nUTR: ${unlockedOrder.utr}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex h-9 w-full items-center justify-center rounded-full border border-black/15 text-[11px] font-medium text-black/65 hover:border-black/40 hover:text-black"
            >
              Need help or custom logo support? Optional WhatsApp chat
            </a>

            {activeInvoice && (
              <a
                href={buildInvoiceMailto(activeInvoice)}
                className="mt-2 block text-center text-[11px] font-medium text-black/60 underline hover:text-black"
              >
                Email invoice copy to {MERCHANT.email}
              </a>
            )}

            {/* Step-by-Step Upgrade Card */}
            {unlockedOrder.tier === "front99" && (
              <div className="mt-5 rounded-2xl border border-[#e85a2a]/40 bg-[#fdf3ee] p-4">
                <p className="text-xs font-bold text-[#171412]">
                  Happy with your Front Design? Upgrade step-by-step:
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => startUpgrade(unlockedOrder, "full499")}
                    className="rounded-xl bg-[#171412] px-3 py-2.5 text-[11px] font-bold text-white hover:bg-[#e85a2a] hover:text-[#141210]"
                  >
                    +₹400 → Full Pack (3D + Dieline)
                  </button>
                  <button
                    type="button"
                    onClick={() => startUpgrade(unlockedOrder, "combo799")}
                    className="rounded-xl bg-[#e85a2a] px-3 py-2.5 text-[11px] font-bold text-[#141210] hover:bg-[#171412] hover:text-white"
                  >
                    +₹700 → Combo + Logo
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------- My Orders Drawer ---------------- */}
      {ordersOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOrdersOpen(false);
          }}
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 text-[#171412] shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">My Unlocked Designs ({orders.length})</h2>
              <button type="button" onClick={() => setOrdersOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {orders.map((o) => (
                <div key={o.id} className="rounded-2xl border border-black/10 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold">{o.brand}</p>
                      <p className="text-[11px] text-black/60">
                        {PACKAGE_META[o.tier].name} · {o.orderRef}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openOrderInStudio(o)}
                        className="rounded-full border border-black/20 px-2.5 py-1.5 text-[10px] font-bold text-[#171412] hover:border-[#e85a2a]"
                      >
                        3D Studio
                      </button>
                      <button
                        type="button"
                        onClick={() => downloadCleanImage(o)}
                        className="rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        Download
                      </button>
                    </div>
                  </div>
                  {o.tier === "front99" && (
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => startUpgrade(o, "full499")}
                        className="rounded-full border border-black/20 px-3 py-1 text-[10px] font-semibold hover:border-[#e85a2a]"
                      >
                        Upgrade to Full Pack (+₹400)
                      </button>
                      <button
                        type="button"
                        onClick={() => startUpgrade(o, "combo799")}
                        className="rounded-full border border-black/20 px-3 py-1 text-[10px] font-semibold hover:border-[#e85a2a]"
                      >
                        Combo + Logo (+₹700)
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- Direct UPI Checkout ---------------- */}
      <UpiCheckout
        open={checkoutOpen}
        onClose={() => {
          setCheckoutOpen(false);
          setUpgradeOrderId(null);
        }}
        items={checkoutItems}
        defaultName={session?.name || ""}
        confirmLabel="I've paid — unlock my design"
        onPaymentConfirm={handlePaymentConfirm}
      />

      {toast && (
        <div className="fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-full bg-[#171412] px-5 py-2.5 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
