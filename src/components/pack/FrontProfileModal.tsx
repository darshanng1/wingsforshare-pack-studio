"use client";

import { ArrowRight, ShieldCheck, Sparkles, X } from "lucide-react";

interface FrontProfileModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAiPhoto: () => void;
}

export function FrontProfileModal({
  open,
  onClose,
  onOpenAiPhoto,
}: FrontProfileModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="About WingsForShare 3D Packaging Studio"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-3xl border border-white/15 bg-[#151312] p-5 text-[#f4efe7] shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-accent">
              <Sparkles className="h-3.5 w-3.5" /> WingsForShare Pack Studio · MSME Registered
            </p>
            <h2 className="mt-1.5 font-aero text-3xl uppercase leading-[0.95] text-white sm:text-4xl">
              Commercial 3D Packaging &amp; Studio Photos
            </h2>
            <p className="mt-2 max-w-[60ch] text-xs leading-relaxed text-white/75 sm:text-sm">
              Built for Indian &amp; global D2C brands: design <strong>any product</strong> —
              coffee, tea, mango jelly, pickles, snacks, chocolate, serum, bottles, cans, jars,
              pouches &amp; boxes. Preview free in 3D, pay once by direct UPI, and download
              agency-grade studio photos, 1:1 print dielines &amp; .GLB 3D files.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close overview"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 text-white/70 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Real AI Photoshoot Samples (Static — ₹0 API cost to serve!) */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-black/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/showcase/sample-coffee.jpg"
              alt="COORG ESTATE Degree Filter Coffee commercial packaging sample"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
              <div>
                <p className="font-semibold text-white">COORG ESTATE Filter Coffee</p>
                <p className="text-[10px] text-white/60">Peacock Teal &amp; Gold · Morning Café</p>
              </div>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                Real Output
              </span>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-black/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/showcase/sample-jelly.png"
              alt="AAMRA Alphonso Mango Jelly commercial packaging sample"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
              <div>
                <p className="font-semibold text-white">AAMRA Mango Jelly</p>
                <p className="text-[10px] text-white/60">Hex Glass Jar · Sunlit Marble</p>
              </div>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                Real Output
              </span>
            </div>
          </div>
        </div>

        {/* 3-Step Flow & Pricing */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {[
            {
              n: "01",
              title: "Customize Free in 3D",
              desc: "Pick 15+ real shapes, set mm dimensions, upload artwork & logo (compact slot), spin 360° & inspect 2D dieline. Costs ₹0.",
            },
            {
              n: "02",
              title: "Pay by Direct UPI",
              desc: "₹99 Single Render / Studio Photo · ₹499 Full Bundle (.GLB, 4K PNG, 4-angle sheet, SVG dieline). Scan darshanng@okicici or ICICI Bank.",
            },
            {
              n: "03",
              title: "Download Clean Output",
              desc: "Get watermark-free commercial visuals, printable PDF invoice (info@wingsforshare.com) & logo design support (+₹499).",
            },
          ].map((s) => (
            <div
              key={s.n}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
            >
              <span className="font-mono text-xs font-bold text-accent">{s.n}</span>
              <p className="mt-1 text-sm font-semibold text-white">{s.title}</p>
              <p className="mt-1 text-[11px] leading-relaxed text-white/65">{s.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <p className="flex items-center gap-1.5 text-[11px] text-white/60">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Verified paid orders only · Direct MSME UPI · info@wingsforshare.com · +91 86187 64541
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 px-4 text-xs font-semibold text-white hover:border-white/50"
            >
              Customize in 3D
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAiPhoto();
              }}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-accent px-5 text-xs font-semibold text-[#141210] hover:bg-[#ff7442]"
            >
              Open Studio Photoshoot <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
