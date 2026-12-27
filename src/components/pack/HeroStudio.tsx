"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Move3d, RotateCw } from "lucide-react";
import type { PackConfig } from "@/lib/pack/PackStudio";
import type { LabelDesignStyle } from "@/lib/pack/designThemes";
import {
  PHOTO_ART_ASSETS,
  type PhotoArtId,
} from "@/lib/pack/photoArtAssets";

const PackStudio = dynamic(
  () => import("@/lib/pack/PackStudio").then((m) => m.PackStudio),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#151311]">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
      </div>
    ),
  },
);

const PHOTO_STYLES: Record<PhotoArtId, LabelDesignStyle> = {
  matcha: "minimal",
  espresso: "editorial",
  parfumerie: "editorial",
  coffee_pop: "colorblock",
  coffee: "editorial",
  coffee_terracotta: "colorblock",
  coffee_cobalt: "bold",
  coffee_crimson: "heritage",
  coffee_obsidian: "luxe",
  cacao: "heritage",
  malt: "bold",
  mint: "minimal",
  tonic: "colorblock",
  serum: "luxe",
  spice: "heritage",
  honey: "editorial",
};

const HERO_IDS: PhotoArtId[] = ["espresso", "matcha", "parfumerie", "serum"];

function configFor(id: PhotoArtId): PackConfig {
  const art = PHOTO_ART_ASSETS.find((a) => a.id === id) ?? PHOTO_ART_ASSETS[0];
  return {
    templateId: art.defaultTemplateId,
    brandName: art.defaultBrand,
    subtitle: art.defaultSubtitle,
    weightText: art.defaultWeight,
    finishId: art.defaultFinish,
    designStyle: PHOTO_STYLES[art.id],
    accentHex: art.primaryHex,
    secondaryHex: art.accentHex,
    photoId: art.id,
    stage: art.defaultStage,
    logoDataUrl: null,
  };
}

export function HeroStudio() {
  const [activeId, setActiveId] = useState<PhotoArtId>("espresso");
  const [spin, setSpin] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const config = useMemo(() => configFor(activeId), [activeId]);
  const art = PHOTO_ART_ASSETS.find((a) => a.id === activeId) ?? PHOTO_ART_ASSETS[0];

  return (
    <div className="relative mx-auto w-full max-w-[520px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 -z-10 rounded-[3rem] bg-accent/20 blur-3xl"
      />
      <div className="rounded-[2rem] border border-white/10 bg-[#0e0d0c] p-2 shadow-[0_50px_100px_-40px_rgba(25,20,16,0.75)]">
        {/* window chrome */}
        <div className="flex items-center justify-between px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/75">
              Live 3D viewport
            </span>
          </div>
          <span className="rounded-full border border-white/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.14em] text-white/70">
            WebGL · real-time
          </span>
        </div>

        {/* 3D stage */}
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[1.4rem] bg-[#151311]">
          <PackStudio
            config={config}
            preset="hero"
            spin={spin}
            onSpinStop={() => setSpin(false)}
          />

          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/85 backdrop-blur-md">
            <Move3d className="h-3.5 w-3.5 text-accent" />
            Drag to rotate
          </div>

          <button
            type="button"
            onClick={() => setSpin((s) => !s)}
            aria-pressed={spin}
            aria-label={spin ? "Stop turntable spin" : "Spin the pack"}
            className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              spin
                ? "bg-accent text-[#141210]"
                : "bg-black/45 text-white hover:bg-black/65"
            }`}
          >
            <RotateCw
              className={`h-4 w-4 ${spin ? "animate-spin [animation-duration:2.6s]" : ""}`}
            />
          </button>

          {/* product caption */}
          <div className="pointer-events-none absolute inset-x-3 bottom-[4.4rem] flex items-end justify-between gap-3">
            <div className="rounded-2xl bg-black/45 px-3.5 py-2.5 backdrop-blur-md">
              <p className="font-aero text-xl leading-none tracking-wide text-white">
                {art.defaultBrand}
              </p>
              <p className="mt-1 text-[11px] font-medium text-white/70">
                {art.defaultSubtitle} · {art.defaultWeight}
              </p>
            </div>
          </div>

          {/* preset dock */}
          <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-white/10 bg-black/55 p-1.5 backdrop-blur-md">
            <div className="grid grid-cols-4 gap-1">
              {HERO_IDS.map((id) => {
                const item = PHOTO_ART_ASSETS.find((a) => a.id === id)!;
                const active = id === activeId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveId(id)}
                    aria-pressed={active}
                    className={`flex items-center justify-center gap-1.5 rounded-xl px-1.5 py-2 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      active
                        ? "bg-accent text-[#141210]"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="hidden h-2 w-2 shrink-0 rounded-full ring-1 ring-white/30 sm:block"
                      style={{ background: item.primaryHex }}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
