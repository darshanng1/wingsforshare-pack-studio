"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  Mail,
  Menu,
  MessageCircle,
  Phone,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Configurator, type AddedPack } from "./Configurator";
import { HeroStudio } from "./HeroStudio";
import { UpiCheckout } from "./UpiCheckout";
import { SHOWCASE_PRESETS } from "@/lib/pack/designThemes";
import { Magnetic } from "@/components/site/MotionProvider";
import { PHOTO_ART_ASSETS } from "@/lib/pack/photoArtAssets";
import {
  MERCHANT,
  SERVICES,
  formatInr as inr,
  type ServicePackage,
  type UpiOrderItem,
} from "@/lib/pack/services";
import { BrandLogo } from "@/components/brandlogo";

gsap.registerPlugin(ScrollTrigger);

const NAV_LINKS = [
  { id: "studio", label: "3D Studio" },
  { id: "formats", label: "Formats" },
  { id: "inspiration", label: "Starting points" },
  { id: "process", label: "How it works" },
  { id: "pricing", label: "Pricing" },
];

const MARQUEE_ITEMS = [
  "Stand-up pouches",
  "Folding cartons",
  "Dropper bottles",
  "Beverage cans",
  "Glass jars",
  "Cosmetic tubes",
  "Chocolate bars",
  "Gift boxes",
  "Malt tins",
  "Pillow sachets",
  "Pump bottles",
  "Protein tubs",
  "Hex boxes",
  "Mailer boxes",
  "Carry bags",
];

const FORMATS = [
  {
    n: "01",
    name: "Stand-up pouch",
    use: "Coffee, snacks, spices, pet treats.",
    detail: "Resealable zipper, degassing valve and tear notch.",
    price: 99,
  },
  {
    n: "02",
    name: "Folding carton",
    use: "Supplements, tea, bakery, gifting.",
    detail: "Crisp front, side and back panels with room to tell the story.",
    price: 99,
  },
  {
    n: "03",
    name: "Dropper bottle",
    use: "Serums, facial oils and skincare.",
    detail: "Glass body, pipette cap and a label that wraps clean around the curve.",
    price: 99,
  },
  {
    n: "04",
    name: "Beverage can",
    use: "Tonics, cold brew and sparkling drinks.",
    detail: "Sleek 330 ml wrap with metallic highlights on foil finish.",
    price: 99,
  },
  {
    n: "05",
    name: "Glass jar",
    use: "Honey, spreads, pickles and balms.",
    detail: "Wide-mouth jar with a lid and a wraparound label.",
    price: 99,
  },
  {
    n: "06",
    name: "Cosmetic tube",
    use: "Face wash, toothpaste and creams.",
    detail: "Squeeze tube with crimped tail and flip cap.",
    price: 99,
  },
  {
    n: "07",
    name: "Chocolate bar",
    use: "Bars, protein bites and candle bars.",
    detail: "Flow-wrap with crimped ends and a foil-ready finish.",
    price: 99,
  },
  {
    n: "08",
    name: "Gift box",
    use: "Hampers, mithai and corporate gifting.",
    detail: "Rigid two-piece box built to feel premium in the hand.",
    price: 99,
  },
];

const SHOWCASE_LAYOUT = [7, 5, 4, 4, 4, 4, 4, 4, 4, 4, 4, 7, 5, 4, 4, 4];

function showcaseSpan(index: number) {
  const span = SHOWCASE_LAYOUT[index % SHOWCASE_LAYOUT.length];
  return {
    span: span === 7 ? "lg:col-span-7" : span === 5 ? "lg:col-span-5" : "lg:col-span-4",
    ratio: span === 4 ? "aspect-[4/5]" : "aspect-[4/3]",
  };
}

const STEPS = [
  {
    n: "01",
    title: "Pick a starting point",
    body: "Choose a pack format, tap a preset artwork and type your brand name. The label redraws live in 3D — front and back.",
    tag: "2 minutes",
  },
  {
    n: "02",
    title: "Make it yours",
    body: "Swap the palette, layout, finish and backdrop. Spin it, check every angle and download a clean PNG to share with your team.",
    tag: "No design software",
  },
  {
    n: "03",
    title: "Get it shelf-ready",
    body: "Send your brief for a print-ready front and back layout, a 1:1 mm dieline and a four-angle proof sheet — or let us model a custom shape.",
    tag: "From ₹99",
  },
];

function scrollToId(id: string) {
  if (typeof window === "undefined") return;
  if (window.__lenis) {
    window.__lenis.scrollTo(`#${id}`, { duration: 0.45, force: true });
  } else {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }
}

function WingsMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
      <path
        d="M5 15c7 1 13 4 19 10 3-7 8-12 19-15-4 8-9 13-16 16 5 1 9 3 13 7-8-1-14-3-19-7-4 5-9 8-16 10 4-5 7-8 11-11C10 22 7 19 5 15Z"
        fill="currentColor"
      />
      <circle cx="24" cy="36" r="3" fill="currentColor" />
    </svg>
  );
}

export function PackagingSite() {
  const [brief, setBrief] = useState<AddedPack[]>([]);
  const [bagOpen, setBagOpen] = useState(false);
  const [checkoutItems, setCheckoutItems] = useState<UpiOrderItem[] | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [applyRequest, setApplyRequest] = useState<{ id: string; nonce: number } | null>(null);
  const [form, setForm] = useState({ name: "", email: "", brand: "", notes: "" });

  const loadPreset = (id: string) => {
    setApplyRequest((prev) => ({ id, nonce: (prev?.nonce ?? 0) + 1 }));
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const rootRef = useRef<HTMLDivElement>(null);

  const total = useMemo(() => brief.reduce((sum, p) => sum + p.priceInr, 0), [brief]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.fromTo(
          el,
          { y: 34 },
          {
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 92%", once: true },
          },
        );
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const locked = bagOpen || menuOpen;
    if (locked) {
      window.__lenis?.stop();
      document.body.style.overflow = "hidden";
    } else {
      window.__lenis?.start();
      document.body.style.overflow = "";
    }
    return () => {
      window.__lenis?.start();
      document.body.style.overflow = "";
    };
  }, [bagOpen, menuOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBagOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const addPack = (pack: AddedPack) => {
    setBrief((prev) => [...prev, pack]);
  };

  const removePack = (id: string) => {
    setBrief((prev) => prev.filter((p) => p.id !== id));
  };

  const payForService = (s: ServicePackage) => {
    setBagOpen(false);
    setCheckoutItems([
      { id: s.id, title: s.name, subtitle: `${s.turnaround} · ${s.summary}`, priceInr: s.priceInr },
    ]);
  };

  const payForBrief = () => {
    setBagOpen(false);
    setCheckoutItems(
      brief.map((p) => ({
        id: p.id,
        title: p.name,
        subtitle: `${p.templateLabel} · ${p.finish} finish · ${p.dimensions}`,
        priceInr: p.priceInr,
      })),
    );
  };

  const mailtoHref = useMemo(() => {
    const lines = brief.map(
      (p, i) =>
        `${i + 1}. ${p.name} — ${p.templateLabel}, ${p.finish} finish, ${p.dimensions} — ${inr(p.priceInr)}`,
    );
    const body = [
      "Hi WingsForShare,",
      "",
      "I'd like to take this packaging brief forward.",
      "",
      form.name ? `Name: ${form.name}` : "",
      form.brand ? `Brand: ${form.brand}` : "",
      form.email ? `Email: ${form.email}` : "",
      "",
      brief.length
        ? `Packs in my brief:\n${lines.join("\n")}\n\nEstimated total: ${inr(total)}`
        : "I haven't added a pack yet — I'd like help choosing a format.",
      form.notes ? `\nNotes:\n${form.notes}` : "",
      "",
      "Please send the next steps and timeline.",
    ]
      .filter((line, idx, arr) => line !== "" || (idx > 0 && arr[idx - 1] !== ""))
      .join("\n");
    const subject = `Packaging brief${form.brand ? ` — ${form.brand}` : ""}`;
    return `mailto:hello@wingsforshare.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }, [brief, form, total]);

  const submitBrief = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    window.location.href = mailtoHref;
  };

  return (
    <div ref={rootRef} className="relative min-h-screen overflow-x-clip bg-wash font-aero-sans text-ink">
      {/* ---------------- nav ---------------- */}
      <header className="relative z-40 border-b border-ink/10 bg-wash">
        <div className="mx-auto flex h-[72px] max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8">
          <a href="#top" className="flex items-center gap-2.5" aria-label="WingsForShare home">
            <BrandLogo />
          </a>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                className="text-sm font-medium text-ink/65 transition-colors hover:text-ink"
              >
                {link.label}
              </a>
            ))}
            <Link
              href="/studio"
              className="text-sm font-semibold text-accent-strong underline-offset-4 transition-colors hover:underline"
            >
              Full Studio
            </Link>
            <a
              href={MERCHANT.servicePath}
              className="text-sm font-medium text-ink/65 underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              Service page
            </a>
            <Link
              href="/portal"
              className="text-sm font-medium text-ink/65 underline-offset-4 transition-colors hover:text-ink hover:underline"
            >
              Client portal
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              aria-label={`Open brief, ${brief.length} pack${brief.length === 1 ? "" : "s"}`}
              className="relative flex h-11 items-center gap-2 rounded-full border border-ink/15 px-3.5 text-sm font-semibold transition-colors hover:border-ink/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Brief</span>
              {brief.length > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-ink">
                  {brief.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/15 transition-colors hover:border-ink/45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <a
              href="#studio"
              className="hidden h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-wash transition-colors hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:inline-flex"
            >
              Start a pack <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* ---------------- hero ---------------- */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-40 top-10 h-[520px] w-[520px] rounded-full bg-accent/15 blur-3xl"
          />
          <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 lg:pb-24 lg:pt-20">
            <div className="min-w-0">
              <p className="rise mb-6 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/60 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink/70">
                <Sparkles className="h-3.5 w-3.5 text-accent-strong" />
                3D packaging studio · India
              </p>
              <h1
                className="rise font-aero uppercase leading-[0.87] tracking-[-0.015em] text-[clamp(3.2rem,8.6vw,7.3rem)]"
                style={{ animationDelay: "80ms" }}
              >
                Packs that
                <br />
                sell the
                <br />
                <span className="relative inline-block">
                  first look.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 420 24"
                    preserveAspectRatio="none"
                    className="absolute -bottom-2 left-0 h-3 w-full text-accent sm:-bottom-3 sm:h-4"
                  >
                    <path
                      d="M5 17C90 5 200 4 415 11"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="9"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </h1>

              <p
                className="rise mt-8 max-w-[52ch] text-[17px] leading-relaxed text-ink/70 sm:text-lg"
                style={{ animationDelay: "180ms" }}
              >
                Design a pouch, carton, bottle or can in your browser, spin it in real 3D,
                and take it to print. No design software, no waiting for a mockup.
              </p>

              <div
                className="rise mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
                style={{ animationDelay: "260ms" }}
              >
                <Magnetic strength={0.18}>
                  <Link
                    href="/studio"
                    className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-ink px-7 text-[15px] font-semibold text-wash transition-colors hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    Open Full 3D Studio <ArrowRight className="h-4 w-4" />
                  </Link>
                </Magnetic>
                <a
                  href="#studio"
                  className="inline-flex h-14 items-center justify-center gap-2 rounded-full border border-ink/20 px-7 text-[15px] font-semibold transition-colors hover:border-ink hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Quick preview below
                </a>
              </div>

              <dl
                className="rise mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-ink/15 pt-6"
                style={{ animationDelay: "340ms" }}
              >
                {[
                  ["15", "pack formats"],
                  ["4", "print finishes"],
                  ["₹99", "first render"],
                ].map(([value, label]) => (
                  <div key={label}>
                    <dt className="font-aero text-3xl leading-none sm:text-4xl">{value}</dt>
                    <dd className="mt-1.5 text-xs font-medium text-ink/60 sm:text-sm">{label}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rise relative" style={{ animationDelay: "200ms" }}>
              <HeroStudio />
            </div>
          </div>
        </section>

        {/* ---------------- marquee ---------------- */}
        <div className="overflow-hidden border-y border-ink/10 bg-accent py-3.5 text-ink">
          <div className="marquee-track flex w-max items-center gap-8 whitespace-nowrap font-aero text-xl uppercase tracking-wide sm:text-2xl">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-8" aria-hidden={dup === 1}>
                {MARQUEE_ITEMS.map((item) => (
                  <span key={item} className="flex items-center gap-8">
                    {item}
                    <span className="inline-block h-2.5 w-2.5 rotate-45 bg-ink" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ---------------- studio ---------------- */}
        <section id="studio" className="scroll-mt-24 bg-[#f7f3ec] py-20 sm:py-28">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="mb-10 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end" data-reveal>
              <div>
                <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-accent-strong">
                  01 · The 3D studio
                </p>
                <h2 className="max-w-[16ch] font-aero text-5xl uppercase leading-[0.92] sm:text-6xl lg:text-7xl">
                  Your pack. In 3D. In minutes.
                </h2>
              </div>
              <p className="max-w-[44ch] text-[15px] leading-relaxed text-ink/70 sm:text-base">
                Start from a preset or build your own label. Type your brand name, choose a
                finish, rotate the pack and download a studio render — all in one place.
              </p>
            </div>
            <div data-reveal>
              <Configurator onAddPack={addPack} applyRequest={applyRequest} />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-ink/60" data-reveal>
              <span className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#1f7a4d]" /> Works on phone and desktop
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#1f7a4d]" /> Front and back label redraw live
              </span>
              <span className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#1f7a4d]" /> Your artwork stays in your browser
              </span>
            </div>
          </div>
        </section>

        {/* ---------------- formats ---------------- */}
        <section id="formats" className="scroll-mt-24 bg-ink py-20 text-wash sm:py-28">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="mb-12 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end" data-reveal>
              <div>
                <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-accent">
                  02 · Pack formats
                </p>
                <h2 className="max-w-[15ch] font-aero text-5xl uppercase leading-[0.92] sm:text-6xl lg:text-7xl">
                  Fifteen shapes. One studio.
                </h2>
              </div>
              <p className="max-w-[42ch] text-[15px] leading-relaxed text-wash/70 sm:text-base">
                Pouches, cartons, bottles, cans, jars, tubes, tins and boxes are already
                modelled. Pick the closest shape to your product and start designing.
              </p>
            </div>

            <div className="grid gap-px overflow-hidden rounded-[2rem] border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4" data-reveal>
              {FORMATS.map((f) => (
                <article
                  key={f.n}
                  className="group flex flex-col bg-ink p-6 transition-colors hover:bg-[#241c17] sm:p-7"
                >
                  <div className="flex items-baseline justify-between">
                    <span className="font-aero text-4xl text-accent">{f.n}</span>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-wash/50">
                      from {inr(f.price)}
                    </span>
                  </div>
                  <h3 className="mt-6 font-aero text-3xl uppercase leading-none">{f.name}</h3>
                  <p className="mt-3 text-sm font-medium text-wash/85">{f.use}</p>
                  <p className="mt-2 text-sm leading-relaxed text-wash/60">{f.detail}</p>
                  <a
                    href="#studio"
                    className="mt-7 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-accent transition-colors hover:text-wash focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    Open in studio <ArrowUpRight className="h-4 w-4" />
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- inspiration ---------------- */}
        <section id="inspiration" className="scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="mb-12 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between" data-reveal>
              <div>
                <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-accent-strong">
                  03 · Starting points
                </p>
                <h2 className="max-w-[16ch] font-aero text-5xl uppercase leading-[0.92] sm:text-6xl lg:text-7xl">
                  Shelf-ready ideas, already loaded.
                </h2>
              </div>
              <p className="max-w-[40ch] text-[15px] leading-relaxed text-ink/70 sm:text-base">
                Every preset below is a live pack in the studio above. Tap one, swap the
                name and colours, and it becomes yours.{" "}
                <Link href="/portal" className="font-semibold text-accent-strong underline underline-offset-4">
                  Browse all 28 designs in the client portal →
                </Link>
              </p>
            </div>

            <div className="grid gap-5 lg:grid-cols-12" data-reveal>
              {SHOWCASE_PRESETS.map((preset, index) => {
                const art = PHOTO_ART_ASSETS.find((a) => a.id === preset.photoArtId);
                const layout = showcaseSpan(index);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => loadPreset(preset.id)}
                    aria-label={`Load the ${preset.label} preset (${preset.brand}) in the 3D studio`}
                    className={`group relative block overflow-hidden rounded-[2rem] bg-ink text-left ${layout.span}`}
                  >
                    <div className={`${layout.ratio} w-full overflow-hidden`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={art?.src ?? PHOTO_ART_ASSETS[0].src}
                        alt={`${preset.brand} ${preset.subtitle} pack artwork for ${preset.label}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6 text-wash sm:p-7">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-wash/70">
                          {preset.label} · preset
                        </p>
                        <p className="mt-1.5 font-aero text-3xl uppercase leading-none sm:text-4xl">
                          {preset.brand}
                        </p>
                        <p className="mt-1.5 text-sm text-wash/75">{preset.subtitle}</p>
                      </div>
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:-translate-y-1 group-hover:bg-accent">
                        <ArrowUpRight className="h-5 w-5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------------- process ---------------- */}
        <section id="process" className="scroll-mt-24 border-y border-ink/10 bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="mb-12 max-w-3xl" data-reveal>
              <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-accent-strong">
                04 · How it works
              </p>
              <h2 className="font-aero text-5xl uppercase leading-[0.92] sm:text-6xl lg:text-7xl">
                From idea to shelf in three moves.
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-3" data-reveal>
              {STEPS.map((step) => (
                <article
                  key={step.n}
                  className="flex flex-col rounded-[2rem] border border-ink/10 bg-wash/50 p-7 sm:p-8"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink font-aero text-xl text-wash">
                      {step.n}
                    </span>
                    <span className="rounded-full border border-ink/15 bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/65">
                      {step.tag}
                    </span>
                  </div>
                  <h3 className="mt-8 font-aero text-3xl uppercase leading-none sm:text-4xl">
                    {step.title}
                  </h3>
                  <p className="mt-4 text-[15px] leading-relaxed text-ink/70">{step.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ---------------- pricing ---------------- */}
        <section id="pricing" className="scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="mb-12 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end" data-reveal>
              <div>
                <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-accent-strong">
                  05 · Pricing
                </p>
                <h2 className="max-w-[15ch] font-aero text-5xl uppercase leading-[0.92] sm:text-6xl lg:text-7xl">
                  Start small. Scale when ready.
                </h2>
              </div>
              <p className="max-w-[42ch] text-[15px] leading-relaxed text-ink/70 sm:text-base">
                Transparent starting prices in INR. Every scope includes studio renders and
                revision rounds — no retainers, no surprise invoices.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4" data-reveal>
              {SERVICES.map((s) => {
                const featured = Boolean(s.featured);
                const tierMail = `mailto:hello@wingsforshare.com?subject=${encodeURIComponent(
                  `Packaging project — ${s.name}`,
                )}&body=${encodeURIComponent(
                  `Hi WingsForShare,\n\nI'm interested in the ${s.name} (${inr(s.priceInr)}, ${s.turnaround}).\n\nMy brand:\nMy product:\nMy timeline:\n`,
                )}`;
                return (
                  <article
                    key={s.id}
                    className={`relative flex flex-col rounded-[2rem] p-7 sm:p-8 ${
                      featured
                        ? "bg-ink text-wash shadow-[0_36px_70px_-34px_rgba(25,20,16,0.75)]"
                        : "border border-ink/10 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${featured ? "text-accent" : "text-ink/55"}`}>
                        {s.turnaround}
                      </p>
                      {featured && (
                        <span className="-mt-1 shrink-0 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-ink">
                          Most popular
                        </span>
                      )}
                    </div>
                    <h3 className="mt-4 max-w-[13ch] font-aero text-3xl uppercase leading-[0.95]">
                      {s.name}
                    </h3>
                    <p className="mt-5 flex items-baseline gap-1.5">
                      <span className="font-aero text-5xl leading-none">{inr(s.priceInr)}</span>
                      <span className={`text-xs font-medium ${featured ? "text-wash/60" : "text-ink/55"}`}>
                        starting
                      </span>
                    </p>
                    <p className={`mt-4 text-sm leading-relaxed ${featured ? "text-wash/75" : "text-ink/70"}`}>
                      {s.summary}
                    </p>
                    <ul className="mt-6 flex flex-1 flex-col gap-3">
                      {s.deliverables.map((d) => (
                        <li key={d} className="flex gap-2.5 text-sm leading-snug">
                          <Check className={`mt-0.5 h-4 w-4 shrink-0 ${featured ? "text-accent" : "text-[#1f7a4d]"}`} />
                          <span className={featured ? "text-wash/90" : "text-ink/80"}>{d}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => payForService(s)}
                      className={`mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        featured
                          ? "bg-accent text-ink hover:bg-wash"
                          : "bg-ink text-wash hover:bg-accent hover:text-ink"
                      }`}
                    >
                      Pay via UPI · {inr(s.priceInr)} <ArrowUpRight className="h-4 w-4" />
                    </button>
                    <a
                      href={tierMail}
                      className={`mt-3 text-center text-xs font-medium underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        featured ? "text-wash/75 hover:text-wash" : "text-ink/60 hover:text-ink"
                      }`}
                    >
                      or email your brief
                    </a>
                  </article>
                );
              })}
            </div>
            <p className="mt-5 text-xs leading-relaxed text-ink/60" data-reveal>
              Prices are starting points and exclude GST and print production. You&apos;ll get a
              fixed quote on email before any work begins.
            </p>
          </div>
        </section>

        {/* ---------------- contact ---------------- */}
        <section id="contact" className="scroll-mt-24 bg-ink py-20 text-wash sm:py-28">
          <div className="mx-auto grid max-w-[1400px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
            <div data-reveal>
              <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-accent">
                06 · Send your brief
              </p>
              <h2 className="max-w-[13ch] font-aero text-5xl uppercase leading-[0.92] sm:text-6xl lg:text-7xl">
                Your next bestseller starts here.
              </h2>
              <p className="mt-6 max-w-[46ch] text-[15px] leading-relaxed text-wash/70 sm:text-base">
                Add packs to your brief in the studio, then send it over. We reply with a
                fixed quote, timeline and the next steps — usually within one working day.
              </p>

              <div className="mt-10 rounded-[1.8rem] border border-white/10 bg-white/[0.04] p-6">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm font-semibold">Your brief</p>
                  <button
                    type="button"
                    onClick={() => setBagOpen(true)}
                    className="text-xs font-semibold text-accent underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    Manage packs
                  </button>
                </div>
                {brief.length === 0 ? (
                  <p className="mt-3 text-sm leading-relaxed text-wash/60">
                    Nothing added yet. Head back to the studio and tap “Add this pack to
                    brief” on a design you like.
                  </p>
                ) : (
                  <ul className="mt-4 space-y-3">
                    {brief.map((p) => (
                      <li key={p.id} className="flex items-start justify-between gap-4 text-sm">
                        <span className="flex min-w-0 items-start gap-2.5">
                          <span
                            className="mt-0.5 h-4 w-4 shrink-0 rounded-full border border-white/30"
                            style={{ background: p.config.accentHex }}
                          />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{p.name}</span>
                            <span className="block text-xs text-wash/55">
                              {p.finish} finish · {p.dimensions}
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 font-semibold">{inr(p.priceInr)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {brief.length > 0 && (
                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-wash/55">
                      Estimated total
                    </span>
                    <span className="font-aero text-2xl">{inr(total)}</span>
                  </div>
                )}
              </div>
            </div>

            <form
              onSubmit={submitBrief}
              className="rounded-[2rem] bg-wash p-6 text-ink shadow-2xl sm:p-8"
              data-reveal
            >
              <div className="mb-6 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink text-wash">
                  <Mail className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-aero text-2xl uppercase leading-none">Tell us about the pack</p>
                  <p className="mt-1 text-xs text-ink/60">
                    Opens your email app with everything filled in.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    Your name *
                  </span>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Ananya Sharma"
                    className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/25"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    Email *
                  </span>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="you@brand.com"
                    className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/25"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    Brand or company
                  </span>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                    placeholder="Malabar Roast"
                    className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none transition-colors placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/25"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink/60">
                    What are you launching?
                  </span>
                  <textarea
                    rows={4}
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    placeholder="Product, quantity, print deadline, anything we should know…"
                    className="w-full resize-y rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm leading-relaxed outline-none transition-colors placeholder:text-ink/40 focus:border-accent focus:ring-2 focus:ring-accent/25"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="mt-6 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-ink px-6 text-[15px] font-semibold text-wash transition-colors hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Send my brief by email <ArrowRight className="h-4 w-4" />
              </button>
              <p className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-ink/60">
                <span>Prefer to talk directly?</span>
                <a
                  href="mailto:hello@wingsforshare.com"
                  className="font-semibold text-ink underline underline-offset-2 hover:text-accent"
                >
                  hello@wingsforshare.com
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={`tel:${MERCHANT.phoneTel}`}
                  className="inline-flex items-center gap-1 font-semibold text-ink underline underline-offset-2 hover:text-accent"
                >
                  <Phone className="h-3.5 w-3.5" /> {MERCHANT.phoneDisplay}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={`https://wa.me/${MERCHANT.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-ink underline underline-offset-2 hover:text-accent"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                </a>
              </p>
            </form>
          </div>
        </section>
      </main>

      {/* ---------------- footer ---------------- */}
      <footer className="border-t border-white/10 bg-ink pb-10 pt-14 text-wash">
        <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <a href="#top" className="flex items-center gap-2.5" aria-label="WingsForShare home">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-wash text-ink">
                  <WingsMark className="h-6 w-6" />
                </span>
                <span className="inline-flex items-baseline gap-[0.02em] font-aero text-2xl leading-none tracking-wide">
                  <span>WINGS</span>
                  <span className="text-accent">FOR</span>
                  <span>SHARE</span>
                </span>
              </a>
              <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-wash/60">
                3D packaging design and studio renders for food, beverage, beauty and D2C
                brands across India.
              </p>
            </div>
            <div className="flex flex-wrap gap-x-7 gap-y-3 text-sm font-medium text-wash/70">
              {NAV_LINKS.map((link) => (
                <a key={link.id} href={`#${link.id}`} className="transition-colors hover:text-wash">
                  {link.label}
                </a>
              ))}
              <a href="#contact" className="transition-colors hover:text-wash">
                Contact
              </a>
              <a
                href={MERCHANT.servicePath}
                className="text-accent transition-colors hover:text-wash"
              >
                Service page
              </a>
              <Link href="/portal" className="text-accent transition-colors hover:text-wash">
                Client portal
              </Link>
              <a
                href="https://www.wingsforshare.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent transition-colors hover:text-wash"
              >
                wingsforshare.com ↗
              </a>
              <a
                href={`tel:${MERCHANT.phoneTel}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-wash"
              >
                <Phone className="h-3.5 w-3.5" /> {MERCHANT.phoneDisplay}
              </a>
            </div>
          </div>
          <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-wash/50 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} WingsForShare. All rights reserved.</p>
            <p>Packaging renders shown are studio illustrations, not production proofs.</p>
          </div>
        </div>
      </footer>

      {/* ---------------- mobile menu ---------------- */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="absolute right-0 top-0 flex h-full w-[84%] max-w-sm flex-col bg-wash p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-baseline gap-[0.02em] font-aero text-2xl tracking-wide">
                <span>WINGS</span>
                <span className="text-accent-strong">FOR</span>
                <span>SHARE</span>
              </span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="mt-10 flex flex-col" aria-label="Mobile">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between border-b border-ink/10 py-4 font-aero text-3xl uppercase"
                >
                  {link.label}
                  <ArrowUpRight className="h-5 w-5 text-accent" />
                </a>
              ))}
              <a
                href="#contact"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between border-b border-ink/10 py-4 font-aero text-3xl uppercase"
              >
                Contact
                <ArrowUpRight className="h-5 w-5 text-accent" />
              </a>
              <a
                href={MERCHANT.servicePath}
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between border-b border-ink/10 py-4 font-aero text-3xl uppercase text-accent-strong"
              >
                Service page
                <ArrowUpRight className="h-5 w-5 text-accent" />
              </a>
              <Link
                href="/portal"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-between border-b border-ink/10 py-4 font-aero text-3xl uppercase"
              >
                Client portal
                <ArrowUpRight className="h-5 w-5 text-accent" />
              </Link>
            </nav>
            <a
              href="#studio"
              onClick={() => setMenuOpen(false)}
              className="mt-auto inline-flex h-14 items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-semibold text-wash"
            >
              Start a pack <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      )}

      {/* ---------------- brief drawer ---------------- */}
      {bagOpen && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close brief"
            onClick={() => setBagOpen(false)}
            className="absolute inset-0 bg-ink/50 backdrop-blur-sm"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Your packaging brief"
            className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-wash shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
              <div>
                <p className="font-aero text-3xl uppercase leading-none">Your brief</p>
                <p className="mt-1 text-xs text-ink/60">
                  {brief.length} pack{brief.length === 1 ? "" : "s"} saved on this device
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBagOpen(false)}
                aria-label="Close brief"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {brief.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-ink shadow-sm">
                    <Box className="h-7 w-7" />
                  </span>
                  <p className="mt-5 font-aero text-2xl uppercase">Nothing in the brief yet</p>
                  <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-ink/65">
                    Design a pack in the 3D studio and add it here to build your brief.
                  </p>
                  <a
                    href="#studio"
                    onClick={() => setBagOpen(false)}
                    className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-wash transition-colors hover:bg-accent hover:text-ink"
                  >
                    Open the studio <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              ) : (
                <ul className="space-y-3">
                  {brief.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-start gap-3 rounded-2xl border border-ink/10 bg-white p-4"
                    >
                      <span
                        className="mt-1 h-9 w-9 shrink-0 rounded-full border-2 border-white shadow"
                        style={{ background: p.config.accentHex }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{p.name}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink/60">
                          {p.templateLabel} · {p.finish} finish
                          <br />
                          {p.dimensions}
                        </p>
                        <div className="mt-2 flex items-center gap-2">
                          <span className="text-sm font-semibold">{inr(p.priceInr)}</span>
                          <span className="rounded-full bg-wash px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink/60">
                            {p.config.brandName}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removePack(p.id)}
                        aria-label={`Remove ${p.name} from brief`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink/55 transition-colors hover:bg-[#fbe5df] hover:text-[#a12a10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {brief.length > 0 && (
              <div className="border-t border-ink/10 bg-white px-6 py-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-ink/60">
                    Estimated total
                  </span>
                  <span className="font-aero text-3xl leading-none">{inr(total)}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink/60">
                  Pay the estimate now by UPI, or send the brief by email and we confirm the
                  final quote first.
                </p>
                <button
                  type="button"
                  onClick={payForBrief}
                  className="mt-4 inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Pay via UPI · {inr(total)} <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBagOpen(false);
                    window.setTimeout(() => scrollToId("contact"), 80);
                  }}
                  className="mt-2.5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-ink/20 py-3 text-sm font-semibold text-ink transition-colors hover:border-ink/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Continue to brief <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      <UpiCheckout
        open={checkoutItems !== null}
        onClose={() => setCheckoutItems(null)}
        items={checkoutItems ?? []}
        onEmptyAction={() => scrollToId("pricing")}
        emptyActionLabel="Browse scopes"
      />
    </div>
  );
}
