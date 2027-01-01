"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  X,
} from "lucide-react";
import { UpiCheckout } from "./UpiCheckout";
import { SiteHeader } from "@/components/SiteHeader";
import { BrandLogo } from "@/components/brandlogo";
import {
  buildInvoiceMailto,
  openPrintableInvoice,
  type InvoiceData,
} from "@/lib/pack/invoice";
import {
  MERCHANT,
  PACK_FORMAT_NAMES,
  SERVICE_FAQ,
  SERVICES,
  formatInr,
  type ServicePackage,
  type UpiOrderItem,
} from "@/lib/pack/services";

const HERO_IMAGES = [
  {
    src: "/art/espresso_reserve_art.jpg",
    alt: "Minimalist luxury coffee pouch artwork in warm travertine and sunlit espresso tones",
    label: "Atelier Roast",
  },
  {
    src: "/art/matcha_editorial_art.jpg",
    alt: "Serene Japanese ceremonial matcha watercolor label art on washi paper",
    label: "Kyoto Matcha",
  },
  {
    src: "/art/parfumerie_silk_art.jpg",
    alt: "Warm champagne-bone silk packaging artwork with dried botanicals",
    label: "Silk Botanical",
  },
];

const PROCESS_STEPS = [
  {
    n: "01",
    title: "Pick a format or send your specs",
    body: "Choose from 15 pack formats already modelled, or send bottle, jar, tin or box dimensions and we build the shape.",
  },
  {
    n: "02",
    title: "Share your brand and artwork",
    body: "Logo, colours, ingredients and copy. If you have a dieline or old label, we match it; if not, we design the layout.",
  },
  {
    n: "03",
    title: "We build the pack and send proofs",
    body: "You review front, back, top and 3/4 views in high resolution. Revisions are included in every scope.",
  },
  {
    n: "04",
    title: "Pay by UPI and get the files",
    body: "Settle the scope by UPI, confirm the UTR on WhatsApp, and receive print-ready dielines, PDFs and HD renders.",
  },
];

const ADDRESS = "15, A.K. Max Layout, Kuduregere, Bengaluru 562162, Karnataka, India";

function buildServiceInvoice(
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

export function ServicePage() {
  const [checkoutItems, setCheckoutItems] = useState<UpiOrderItem[] | null>(null);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceData | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const payForService = (s: ServicePackage) => {
    setCheckoutItems([
      { id: s.id, title: s.name, subtitle: `${s.turnaround} · ${s.summary}`, priceInr: s.priceInr },
    ]);
  };

  const askHref = (s: ServicePackage) =>
    `https://wa.me/${MERCHANT.whatsappNumber}?text=${encodeURIComponent(
      `Hi ${MERCHANT.brandName}, I have a question about the ${s.name} package (${formatInr(s.priceInr)}).`,
    )}`;

  return (
    <div id="top" className="min-h-screen bg-wash font-aero-sans text-ink">
      <SiteHeader activePath="/services/3d-packaging-design" />

      <main>
        {/* ---------------- hero ---------------- */}
        <section className="relative overflow-hidden py-12 sm:py-20">
          <div className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/55">
                WingsForShare / Services /{" "}
                <span className="text-accent-strong">3D Packaging Design</span>
              </p>
              <h1 className="mt-5 font-aero text-[clamp(2.75rem,7.5vw,5.75rem)] uppercase leading-[0.92] tracking-tight">
                Shelf-ready pack,{" "}
                <span className="text-accent-strong">before</span> you print.
              </h1>
              <p className="mt-6 max-w-[56ch] text-base leading-relaxed text-ink/70 sm:text-lg">
                Send your pouch, carton, bottle, can or jar. We model it in real 3D, design the
                label, and hand back studio renders and a print-ready dieline — from ₹99, paid
                by UPI.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => payForService(SERVICES[0])}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-ink hover:text-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <QrCode className="h-4 w-4" /> Pay via UPI — from ₹99
                </button>
                <Link
                  href="/studio"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ink/20 px-6 text-[15px] font-semibold transition-colors hover:border-ink/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Open 3D Studio <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink/70">
                <a
                  href={`tel:${MERCHANT.phoneTel}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-ink underline-offset-4 hover:underline"
                >
                  <Phone className="h-4 w-4" /> {MERCHANT.phoneDisplay}
                </a>
                <a
                  href={`https://wa.me/${MERCHANT.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-semibold text-ink underline-offset-4 hover:underline"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp us
                </a>
                <a
                  href={`mailto:${MERCHANT.email}`}
                  className="inline-flex items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  <Mail className="h-4 w-4" /> {MERCHANT.email}
                </a>
              </div>
            </div>

            <div
              className="grid h-[380px] grid-cols-2 grid-rows-2 gap-3 sm:h-[460px] sm:gap-4 lg:h-[520px]"
              aria-label="Recent 3D packaging renders"
            >
              <div className="relative row-span-2 min-h-0 overflow-hidden rounded-[1.8rem] border border-ink/10 bg-ink/5 shadow-sm">
                <Image
                  src={HERO_IMAGES[0].src}
                  alt={HERO_IMAGES[0].alt}
                  fill
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  className="object-cover"
                  priority
                  unoptimized
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-ink/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-wash">
                  {HERO_IMAGES[0].label}
                </span>
              </div>
              <div className="relative min-h-0 overflow-hidden rounded-[1.8rem] border border-ink/10 bg-ink/5 shadow-sm">
                <Image
                  src={HERO_IMAGES[1].src}
                  alt={HERO_IMAGES[1].alt}
                  fill
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  className="object-cover"
                  priority
                  unoptimized
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-ink/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-wash">
                  {HERO_IMAGES[1].label}
                </span>
              </div>
              <div className="relative min-h-0 overflow-hidden rounded-[1.8rem] border border-ink/10 bg-ink/5 shadow-sm">
                <Image
                  src={HERO_IMAGES[2].src}
                  alt={HERO_IMAGES[2].alt}
                  fill
                  sizes="(max-width: 1024px) 50vw, 30vw"
                  className="object-cover"
                  priority
                  unoptimized
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-ink/90 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-wash">
                  {HERO_IMAGES[2].label}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------- stat band ---------------- */}
        <section className="bg-ink py-10 text-wash sm:py-12" aria-label="At a glance">
          <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-8 px-5 sm:px-8 lg:grid-cols-4">
            {[
              { value: "₹99", label: "Starting price, paid by UPI" },
              { value: "Same day", label: "First render for single packs" },
              { value: "15", label: "Pack formats already modelled" },
              { value: "4K", label: "Studio PNG renders, no watermark" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="font-aero text-4xl uppercase leading-none text-accent sm:text-5xl">
                  {stat.value}
                </p>
                <p className="mt-3 max-w-[22ch] text-sm leading-relaxed text-wash/80">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------- packages ---------------- */}
        <section id="packages" className="scroll-mt-24 py-20 sm:py-28">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">
                  Packages
                </p>
                <h2 className="mt-3 max-w-[18ch] font-aero text-[clamp(2.25rem,5vw,4rem)] uppercase leading-[0.95]">
                  Pick a scope. Pay by UPI.
                </h2>
              </div>
              <p className="max-w-[44ch] text-sm leading-relaxed text-ink/65 sm:text-base">
                GPay, PhonePe, Paytm or BHIM. Tap a package, scan the QR or open your UPI app,
                paste the UTR and confirm on WhatsApp. No card needed.
              </p>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {SERVICES.map((s) => {
                const featured = s.featured;
                return (
                  <article
                    key={s.id}
                    className={`flex flex-col rounded-[1.6rem] border p-6 ${
                      featured
                        ? "border-ink bg-ink text-wash"
                        : "border-ink/10 bg-white text-ink"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-aero text-2xl uppercase leading-none">{s.name}</h3>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] ${
                          featured ? "bg-accent text-ink" : "bg-wash text-ink/70"
                        }`}
                      >
                        {s.turnaround}
                      </span>
                    </div>
                    <p className="mt-5 font-aero text-5xl leading-none">
                      {formatInr(s.priceInr)}
                    </p>
                    <p
                      className={`mt-3 text-sm leading-relaxed ${
                        featured ? "text-wash/85" : "text-ink/65"
                      }`}
                    >
                      {s.summary}
                    </p>
                    <ul className="mt-5 flex-1 space-y-2.5">
                      {s.deliverables.map((d) => (
                        <li key={d} className="flex items-start gap-2.5 text-sm leading-snug">
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              featured ? "text-accent" : "text-accent-strong"
                            }`}
                          />
                          <span className={featured ? "text-wash/85" : "text-ink/80"}>{d}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => payForService(s)}
                      className={`mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                        featured
                          ? "bg-accent text-ink hover:bg-wash"
                          : "bg-ink text-wash hover:bg-accent hover:text-ink"
                      }`}
                    >
                      Pay via UPI · {formatInr(s.priceInr)}{" "}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <a
                      href={askHref(s)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`mt-3 text-center text-xs font-medium underline underline-offset-4 transition-colors ${
                        featured
                          ? "text-wash/85 hover:text-wash"
                          : "text-ink/70 hover:text-ink"
                      }`}
                    >
                      Ask a question on WhatsApp
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------------- process ---------------- */}
        <section id="process" className="scroll-mt-24 border-y border-ink/10 bg-white py-20 sm:py-28">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">
                  How it works
                </p>
                <h2 className="mt-3 max-w-[14ch] font-aero text-[clamp(2.25rem,5vw,4rem)] uppercase leading-[0.95]">
                  Brief to print proof in four steps.
                </h2>
                <p className="mt-5 max-w-[40ch] text-sm leading-relaxed text-ink/65 sm:text-base">
                  You talk to the designer who builds your pack — no ticket queue, no account to
                  create. Everything runs over WhatsApp, email and UPI.
                </p>
                <a
                  href={`https://wa.me/${MERCHANT.whatsappNumber}?text=${encodeURIComponent(
                    "Hi WingsForShare, I want a 3D packaging design quote.",
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-wash transition-colors hover:bg-accent hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <MessageCircle className="h-4 w-4" /> Start on WhatsApp
                </a>
              </div>
              <ol className="grid gap-px overflow-hidden rounded-[1.6rem] border border-ink/10 bg-ink/10 sm:grid-cols-2">
                {PROCESS_STEPS.map((step) => (
                  <li key={step.n} className="bg-white p-6 sm:p-7">
                    <span className="font-aero text-4xl leading-none text-accent-strong">
                      {step.n}
                    </span>
                    <h3 className="mt-4 text-base font-semibold leading-snug">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink/65">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* ---------------- formats ---------------- */}
        <section className="py-20 sm:py-28">
          <div className="mx-auto max-w-[1400px] px-5 sm:px-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">
                  Formats
                </p>
                <h2 className="mt-3 max-w-[22ch] font-aero text-[clamp(2.25rem,5vw,4rem)] uppercase leading-[0.95]">
                  15 pack shapes waiting in the studio.
                </h2>
              </div>
              <Link
                href="/studio"
                className="inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full border border-ink/20 px-5 text-sm font-semibold transition-colors hover:border-ink/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent md:self-auto"
              >
                Open the live 3D studio <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <ul className="mt-10 flex flex-wrap gap-2.5">
              {PACK_FORMAT_NAMES.map((name) => (
                <li key={name}>
                  <Link
                    href="/studio"
                    className="inline-flex rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-medium text-ink/80 transition-colors hover:border-accent hover:text-accent-strong"
                  >
                    {name}
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => payForService(SERVICES[3])}
                  className="inline-flex rounded-full bg-accent px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-wash"
                >
                  + your custom shape
                </button>
              </li>
            </ul>
          </div>
        </section>

        {/* ---------------- faq ---------------- */}
        <section id="faq" className="scroll-mt-24 border-t border-ink/10 py-20 sm:py-28">
          <div className="mx-auto grid max-w-[1400px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.7fr_1.3fr]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">
                FAQ
              </p>
              <h2 className="mt-3 font-aero text-[clamp(2.25rem,5vw,4rem)] uppercase leading-[0.95]">
                Before you pay.
              </h2>
              <p className="mt-5 max-w-[34ch] text-sm leading-relaxed text-ink/65">
                Still unsure which scope fits? Send one photo of your product on WhatsApp and
                we&apos;ll tell you.
              </p>
            </div>
            <div className="divide-y divide-ink/10 border-y border-ink/10">
              {SERVICE_FAQ.map((item, i) => {
                const isOpen = openFaq === i;
                return (
                  <div key={item.q} className="py-5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={`faq-answer-${i}`}
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-4 text-left text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {item.q}
                      <span
                        aria-hidden="true"
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-ink/15 text-lg leading-none transition-transform ${
                          isOpen ? "rotate-45" : ""
                        }`}
                      >
                        +
                      </span>
                    </button>
                    {isOpen && (
                      <p
                        id={`faq-answer-${i}`}
                        className="mt-3 max-w-[68ch] text-sm leading-relaxed text-ink/70"
                      >
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ---------------- cta band ---------------- */}
        <section className="bg-ink py-16 text-wash sm:py-20">
          <div className="mx-auto grid max-w-[1400px] gap-10 px-5 sm:px-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                Ready when you are
              </p>
              <h2 className="mt-3 max-w-[20ch] font-aero text-[clamp(2.5rem,6vw,4.75rem)] uppercase leading-[0.92]">
                See your pack in 3D this week.
              </h2>
              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => payForService(SERVICES[2])}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <QrCode className="h-4 w-4" /> Pay via UPI · {formatInr(SERVICES[2].priceInr)}
                </button>
                <a
                  href={`https://wa.me/${MERCHANT.whatsappNumber}?text=${encodeURIComponent(
                    "Hi WingsForShare, I want to start a 3D packaging project.",
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-wash/25 px-6 text-[15px] font-semibold transition-colors hover:border-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp {MERCHANT.phoneDisplay}
                </a>
              </div>
            </div>
            <dl className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <dt className="sr-only">Phone</dt>
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <dd>
                  <a href={`tel:${MERCHANT.phoneTel}`} className="font-semibold underline-offset-4 hover:underline">
                    {MERCHANT.phoneDisplay}
                  </a>
                  <span className="block text-xs text-wash/75">Call or WhatsApp</span>
                </dd>
              </div>
              <div className="flex items-start gap-3">
                <dt className="sr-only">Email</dt>
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <dd>
                  <a href={`mailto:${MERCHANT.email}`} className="font-semibold underline-offset-4 hover:underline">
                    {MERCHANT.email}
                  </a>
                </dd>
              </div>
              <div className="flex items-start gap-3">
                <dt className="sr-only">Address</dt>
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <dd className="max-w-[36ch] text-wash/85">{ADDRESS}</dd>
              </div>
              <div className="flex items-start gap-3">
                <dt className="sr-only">UPI ID</dt>
                <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <dd className="text-wash/85">
                  UPI: <span className="font-mono font-semibold text-wash">{MERCHANT.upiId}</span>
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-ink pb-10 pt-10 text-wash">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-5 px-5 sm:px-8 md:flex-row md:items-center md:justify-between">
          <Link href="/" className="flex items-center gap-2.5" aria-label="WingsForShare home">
            <span className="inline-flex rounded-xl bg-[#f4efe7] px-3 py-1.5">
              <BrandLogo className="h-7 w-auto" />
            </span>
          </Link>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-wash/80">
            <Link href="/" className="transition-colors hover:text-wash">
              Home
            </Link>
            <Link href="/studio" className="transition-colors hover:text-wash">
              3D Studio
            </Link>
            <Link href="/pricing" className="transition-colors hover:text-wash">
              Pricing
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-wash">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-wash">
              Terms
            </Link>
            <Link href="/refund" className="transition-colors hover:text-wash">
              Refunds
            </Link>
            <a
              href={MERCHANT.website}
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-wash"
            >
              wingsforshare.com ↗
            </a>
            <a href={`tel:${MERCHANT.phoneTel}`} className="transition-colors hover:text-wash">
              {MERCHANT.phoneDisplay}
            </a>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-[1400px] border-t border-white/10 px-5 pt-5 text-xs text-wash/70 sm:px-8">
          © {new Date().getFullYear()} WingsForShare. All rights reserved.
        </div>
      </footer>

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
          <div className="w-full max-w-lg rounded-3xl border border-ink/15 bg-white p-6 text-ink shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-700">
                  Payment Recorded
                </p>
                <h2 className="mt-1 font-aero text-3xl uppercase leading-none">
                  Invoice Ready
                </h2>
                <p className="mt-1.5 text-xs text-ink/65">
                  Order <span className="font-mono font-semibold">{activeInvoice.orderRef}</span> · UTR{" "}
                  <span className="font-mono font-semibold">{activeInvoice.utr}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                aria-label="Close invoice"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 text-ink/70 hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => openPrintableInvoice(activeInvoice)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent text-xs font-semibold text-ink hover:bg-ink hover:text-wash"
              >
                <FileText className="h-4 w-4" /> Print / Save PDF
              </button>
              <a
                href={buildInvoiceMailto(activeInvoice)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-ink/20 text-xs font-semibold text-ink hover:border-ink"
              >
                <Mail className="h-4 w-4" /> Email info@wingsforshare.com
              </a>
            </div>
          </div>
        </div>
      )}

      <UpiCheckout
        open={checkoutItems !== null}
        onClose={() => setCheckoutItems(null)}
        items={checkoutItems ?? []}
        onEmptyAction={() => {
          document.getElementById("packages")?.scrollIntoView({ behavior: "smooth" });
        }}
        emptyActionLabel="Browse packages"
        onPaymentConfirm={(info) => {
          const inv = buildServiceInvoice(
            info.orderRef,
            info.utr,
            info.amountInr,
            info.customerName,
            info.customerPhone,
            info.customerEmail,
            checkoutItems ?? [],
          );
          setCheckoutItems(null);
          setActiveInvoice(inv);
        }}
        confirmLabel="Confirm Payment & Get Invoice"
      />
    </div>
  );
}
