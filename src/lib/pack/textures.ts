import * as THREE from "three";
import {
  pickContrastInk,
  shiftHexLightness,
  type LabelDesignStyle,
} from "./designThemes";
import type { PhotoArtAsset } from "./photoArtAssets";
import { getBackPanelCopy } from "./artworkAnalysis";
import { getLangMeta, type LabelLang } from "./languages";

export type ArtworkFitMode = "cover" | "contain" | "stretch";
export type BackPrintMode = "auto" | "mirror" | "custom";
export type LogoPosition = "top" | "top-left" | "center" | "bottom" | "corner";
export type LogoPlateMode = "white" | "dark" | "none";

export interface LabelOptions {
  brandName: string;
  subtitle: string;
  weightText?: string;
  accentHex: string;
  secondaryHex?: string;
  designStyle?: LabelDesignStyle;
  darkTheme?: boolean;
  uploadedImage?: HTMLImageElement | null;
  logoPosition?: LogoPosition;
  logoPlate?: LogoPlateMode;
  logoScale?: number;
  logoOffsetY?: number;
  /** Full-label artwork uploaded by the client. Replaces the generated label art. */
  artworkImage?: HTMLImageElement | null;
  photoImage?: HTMLImageElement | null;
  photoMeta?: PhotoArtAsset | null;
  fitMode?: ArtworkFitMode;
  artScale?: number;
  showSafeZones?: boolean;
  labelLang?: LabelLang;
  /** Additional user-added text rows rendered neatly on the front label. */
  extraRows?: string[];
  maxAnisotropy: number;
}

export interface BackTextureOptions {
  accentHex: string;
  secondaryHex?: string;
  designStyle?: LabelDesignStyle;
  brandName?: string;
  subtitle?: string;
  weightText?: string;
  industryLabel?: string;
  backMode?: BackPrintMode;
  uploadedBackImage?: HTMLImageElement | null;
  uploadedFrontImage?: HTMLImageElement | null;
  fitMode?: ArtworkFitMode;
  artScale?: number;
  showSafeZones?: boolean;
  isLandscape?: boolean;
  maxAnisotropy: number;
}

function addPaperGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  alpha = 0.022
) {
  ctx.save();
  for (let i = 0; i < 1600; i++) {
    const x = (i * 1973) % width;
    const y = (i * 3571) % height;
    const s = 1 + (i % 2);
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(20, 18, 15, ${alpha})`
        : `rgba(255, 255, 255, ${alpha * 1.4})`;
    ctx.fillRect(x, y, s, s);
  }
  ctx.restore();
}

function configureSharpTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(4, maxAnisotropy);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function computeCompactLogoBounds(
  width: number,
  height: number,
  isPortrait: boolean,
  position: LogoPosition,
  scale = 1,
  bandH?: number
): { maxW: number; maxH: number } {
  const s = Math.max(0.5, Math.min(1.5, scale));
  if (position === "corner") {
    return {
      maxW: Math.round(width * (isPortrait ? 0.16 : 0.11) * s),
      maxH: Math.round(height * (isPortrait ? 0.038 : 0.064) * s),
    };
  }
  const slotH = bandH ?? height * (isPortrait ? 0.115 : 0.15);
  // Keep uploaded logos strictly at tasteful retail logo size — never extended edge-to-edge.
  return {
    maxW: Math.round(width * (isPortrait ? 0.28 : 0.18) * s),
    maxH: Math.round(Math.min(slotH * 0.44, height * (isPortrait ? 0.044 : 0.062)) * s),
  };
}

function drawLogoBadge(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  position: LogoPosition = "top",
  plate: LogoPlateMode = "white",
  scale = 1,
  offsetY = 0
) {
  const isPortrait = height > width;
  const { maxW, maxH } = computeCompactLogoBounds(width, height, isPortrait, position, scale);

  const nudge = Math.round(height * (Math.max(-25, Math.min(25, offsetY)) / 100));
  let x = width / 2;
  let y = Math.round(height * (isPortrait ? 0.075 : 0.115)) + nudge;
  let align: "left" | "center" = "center";

  if (position === "top-left") {
    x = Math.round(width * 0.07);
    y = Math.round(height * (isPortrait ? 0.075 : 0.12)) + nudge;
    align = "left";
  } else if (position === "center") {
    x = width / 2;
    y = Math.round(height * 0.5) + nudge;
    align = "center";
  } else if (position === "bottom") {
    x = width / 2;
    y = Math.round(height * (isPortrait ? 0.925 : 0.875)) + nudge;
    align = "center";
  } else if (position === "corner") {
    const padX = Math.round(width * 0.06);
    x = width - padX - Math.round(maxW / 2);
    y = Math.round(height * (isPortrait ? 0.92 : 0.86)) + nudge;
    align = "center";
  }

  drawLogoLockup(ctx, img, x, y, maxW, maxH, align, plate);
}

/**
 * Draws the uploaded brand logo as a compact lockup (never as label artwork).
 * `x` is the left edge when align="left", or the centre when align="center";
 * `y` is the vertical centre.
 */
function drawLogoLockup(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
  align: "left" | "center",
  plate: LogoPlateMode = "white"
) {
  const safeW = Math.max(1, img.naturalWidth || img.width || 300);
  const safeH = Math.max(1, img.naturalHeight || img.height || 120);
  const ratio = Math.min(maxW / safeW, maxH / safeH);
  const w = Math.max(1, safeW * ratio);
  const h = Math.max(1, safeH * ratio);

  const hasPlate = plate !== "none";
  const padX = hasPlate ? Math.max(16, Math.round(h * 0.42)) : 0;
  const padY = hasPlate ? Math.max(10, Math.round(h * 0.24)) : 0;
  const plateW = w + padX * 2;
  const plateH = h + padY * 2;
  const r = Math.min(plateH * 0.24, 18);
  const px = align === "center" ? x - plateW / 2 : x;
  const py = y - plateH / 2;

  if (hasPlate) {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.2)";
    ctx.shadowBlur = Math.max(8, h * 0.26);
    ctx.shadowOffsetY = Math.max(2, h * 0.06);
    ctx.fillStyle =
      plate === "dark" ? "rgba(20, 18, 16, 0.94)" : "rgba(252, 249, 244, 0.97)";
    ctx.beginPath();
    ctx.roundRect(px, py, plateW, plateH, r);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle =
      plate === "dark" ? "rgba(203, 176, 122, 0.4)" : "rgba(25, 20, 16, 0.1)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.drawImage(img, px + padX, py + padY, w, h);
  ctx.restore();
}

function drawArtworkFitted(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  fitMode: ArtworkFitMode = "cover",
  artScale = 1,
  bgFillHex = "#ffffff"
) {
  ctx.save();
  ctx.fillStyle = bgFillHex;
  ctx.fillRect(0, 0, targetW, targetH);

  const safeW = Math.max(1, img.width);
  const safeH = Math.max(1, img.height);
  const imgRatio = safeW / safeH;
  const targetRatio = targetW / targetH;
  const scale = Math.max(0.5, Math.min(1.6, artScale));

  let drawW = targetW;
  let drawH = targetH;

  if (fitMode === "stretch") {
    drawW = targetW * scale;
    drawH = targetH * scale;
  } else if (fitMode === "contain") {
    if (imgRatio > targetRatio) {
      drawW = targetW * scale;
      drawH = (targetW / imgRatio) * scale;
    } else {
      drawH = targetH * scale;
      drawW = targetH * imgRatio * scale;
    }
  } else {
    if (imgRatio > targetRatio) {
      drawH = targetH * scale;
      drawW = targetH * imgRatio * scale;
    } else {
      drawW = targetW * scale;
      drawH = (targetW / imgRatio) * scale;
    }
  }

  const offsetX = (targetW - drawW) / 2;
  const offsetY = (targetH - drawH) / 2;
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

function splitBrandLines(raw: string, maxCharsPerLine = 11): string[] {
  const clean = (raw.trim() || "BRAND").toUpperCase().slice(0, 24);
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2 && clean.length > maxCharsPerLine) {
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
  }
  return [clean];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Draws a minimal modern botanical / geometric arch emblem
 */
function drawEditorialMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  strokeHex: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = strokeHex;
  ctx.lineWidth = Math.max(3, r * 0.045);

  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, 0);
  ctx.lineTo(r, r * 0.85);
  ctx.lineTo(-r, r * 0.85);
  ctx.closePath();
  ctx.stroke();

  // Rising sun / botanical stem inside arch
  ctx.beginPath();
  ctx.moveTo(0, r * 0.65);
  ctx.lineTo(0, -r * 0.45);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(-r * 0.28, -r * 0.02, r * 0.28, r * 0.13, -0.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(r * 0.28, -r * 0.12, r * 0.28, r * 0.13, 0.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -r * 0.52, r * 0.14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Composites real commercial macro photography with publication-grade foil/retail
 * typography cleanly inside the photograph's designed negative space.
 */
function drawPhotoRetailLabel(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  img: HTMLImageElement,
  meta: PhotoArtAsset,
  opts: LabelOptions,
  isPortrait: boolean
) {
  const accent = (opts.accentHex || meta.accentHex).toUpperCase();
  // Full-bleed edge-to-edge macro photo
  drawArtworkFitted(ctx, img, width, height, "cover", 1, meta.primaryHex);

  const brand = (opts.brandName.trim() || meta.defaultBrand).toUpperCase().slice(0, 22);
  const sub = (opts.subtitle.trim() || meta.defaultSubtitle).slice(0, 28);
  const wt = (opts.weightText?.trim() || meta.defaultWeight).toUpperCase();
  const lines = splitBrandLines(brand, isPortrait ? 10 : 12);
  const titleFontFamily = meta.serifTitle
    ? '"Cormorant Garamond", Georgia, serif'
    : '"DM Sans", "Helvetica Neue", Arial, sans-serif';

  // -------- BESPOKE FLAGSHIP MODERN POP COFFEE POUCH (LIGHT CREAM, EMERALD, CORAL & MARIGOLD) --------
  if (meta.id === "coffee_pop" && isPortrait) {
    // Full-bleed crisp sunlit cream botanical risograph illustration — ZERO muddy scrim!
    ctx.fillStyle = "#f8f3e8";
    ctx.fillRect(0, 0, width, height);
    drawArtworkFitted(ctx, img, width, height, "cover", 1, "#f8f3e8");

    // Top bright multi-color D2C flavor stripe across the seal seam
    const stripeY = 0;
    ctx.fillStyle = "#007f5f";
    ctx.fillRect(0, stripeY, width * 0.6, 28);
    ctx.fillStyle = "#ff5a36";
    ctx.fillRect(width * 0.6, stripeY, width * 0.25, 28);
    ctx.fillStyle = "#ffb703";
    ctx.fillRect(width * 0.85, stripeY, width * 0.15, 28);

    const cx = width / 2;
    const eyeY = 428; // Cleanly below the pouch zipper & flush cream degassing valve!
    const maxW = width - 200;

    // Optional compact uploaded logo sits cleanly right in the top eyebrow slot
    if (opts.uploadedImage && (opts.logoPosition ?? "top") !== "bottom" && (opts.logoPosition ?? "top") !== "center" && (opts.logoPosition ?? "top") !== "corner") {
      const { maxW: lw, maxH: lh } = computeCompactLogoBounds(width, height, true, opts.logoPosition ?? "top", opts.logoScale ?? 1, 190);
      const nudge = Math.round(110 * (Math.max(-25, Math.min(25, opts.logoOffsetY ?? 0)) / 100));
      const lx = (opts.logoPosition ?? "top") === "top-left" ? 132 : cx;
      drawLogoLockup(
        ctx,
        opts.uploadedImage,
        lx,
        eyeY - 12 + nudge,
        lw,
        lh,
        (opts.logoPosition ?? "top") === "top-left" ? "left" : "center",
        opts.logoPlate ?? "none"
      );
    } else {
      // Vibrant deep coral eyebrow capsule (AAA contrast on sunlit cream!)
      const badgeText = meta.eyebrow;
      ctx.font = `800 32px "IBM Plex Mono", monospace`;
      const bw = Math.min(maxW, ctx.measureText(badgeText).width + 72);
      const bh = 60;
      ctx.fillStyle = "#d93e1e";
      drawRoundedRect(ctx, cx - bw / 2, eyeY - bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(badgeText, cx, eyeY + 1, bw - 24);
    }

    // Oversized ultra-crisp dark espresso modern display wordmark
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#1b140e";
    let titleSize = lines.length > 1 ? 186 : brand.length > 9 ? 184 : 238;
    ctx.font = `900 ${titleSize}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
    const widest = lines.reduce((m, ln) => Math.max(m, ctx.measureText(ln).width), 1);
    if (widest > maxW) {
      titleSize = Math.max(96, Math.floor(titleSize * (maxW / widest)));
      ctx.font = `900 ${titleSize}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
    }
    const titleY = eyeY + (lines.length > 1 ? 156 : 168);
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, cx, titleY + idx * (titleSize * 0.9), maxW);
    });

    const subY = titleY + lines.length * (titleSize * 0.9) + (lines.length > 1 ? 8 : -20);
    // Crisp emerald modern subtitle
    ctx.fillStyle = "#00664c";
    ctx.font = `800 62px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(sub.toUpperCase(), cx, subY, maxW);

    // Candy-colored tasting-note chips row (high-contrast modern shelf personality!)
    const chips: { label: string; bg: string; fg: string }[] = [
      { label: "COCOA", bg: "#2b1810", fg: "#fdf6e9" },
      { label: "ALMOND", bg: "#ffb703", fg: "#1b140e" },
      { label: "HONEY", bg: "#00664c", fg: "#ffffff" },
    ];
    const chipY = subY + 94;
    const chipH = 52;
    const chipGap = 18;
    ctx.font = `800 28px "IBM Plex Mono", monospace`;
    const widths = chips.map((c) => ctx.measureText(c.label).width + 52);
    const totalW = widths.reduce((a, b) => a + b, 0) + chipGap * (chips.length - 1);
    let cursorX = cx - totalW / 2;
    chips.forEach((c, i) => {
      const cw = widths[i];
      ctx.fillStyle = c.bg;
      drawRoundedRect(ctx, cursorX, chipY - chipH / 2, cw, chipH, chipH / 2);
      ctx.fill();
      ctx.fillStyle = c.fg;
      ctx.fillText(c.label, cursorX + cw / 2, chipY + 1);
      cursorX += cw + chipGap;
    });

    // Iconic typography tucked RIGHT INSIDE the rising marigold sun at the bottom!
    const cleanWt = wt.replace(/\s*G$/i, "g").replace(/\s*ML$/i, "ml");
    ctx.fillStyle = "#1b140e";
    ctx.font = `900 58px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(`NET ${cleanWt}`, cx, height - 172);
    ctx.font = `800 30px "IBM Plex Mono", monospace`;
    ctx.fillText("100% ARABICA  ·  MEDIUM ROAST", cx, height - 108);

    // Crisp green FSSAI Veg square at bottom-right
    const boxS = 50;
    const vx = width - 126;
    const vy = height - 126;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(vx - 6, vy - 6, boxS + 12, boxS + 12);
    ctx.strokeStyle = "#007f5f";
    ctx.lineWidth = 5;
    ctx.strokeRect(vx, vy, boxS, boxS);
    ctx.fillStyle = "#007f5f";
    ctx.beginPath();
    ctx.arc(vx + boxS / 2, vy + boxS / 2, boxS * 0.27, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Subtle edge depth vignette so the label feels printed onto curved 3D stock
  const vig = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    Math.min(width, height) * 0.25,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, meta.layout === "top-center-dark" || meta.id === "honey"
    ? "rgba(15,23,42,0.06)"
    : "rgba(0,0,0,0.18)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  if (meta.layout === "left-align") {
    // Generous safe horizontal inset so text stays crisp and unclipped even on curved 3/4 cylinders
    const padX = isPortrait ? 132 : 240;
    const textZoneW = isPortrait ? width * 0.62 : width * 0.44;
    const maxTextW = Math.max(260, textZoneW - 24);

    // Soft directional readability feather ONLY on left text zone
    const leftGrad = ctx.createLinearGradient(0, 0, width * 0.66, 0);
    if (meta.id === "honey") {
      leftGrad.addColorStop(0, "rgba(246,240,227,0.52)");
      leftGrad.addColorStop(0.65, "rgba(246,240,227,0.18)");
      leftGrad.addColorStop(1, "rgba(246,240,227,0)");
    } else {
      leftGrad.addColorStop(0, "rgba(10,12,16,0.44)");
      leftGrad.addColorStop(0.65, "rgba(10,12,16,0.16)");
      leftGrad.addColorStop(1, "rgba(10,12,16,0)");
    }
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, width * 0.66, height);

    const baseY = isPortrait ? 286 : 196;

    const eyeSize = isPortrait ? 28 : 20;
    // Bold top eyebrow pill badge (high-contrast retail shelf pop)
    if (!opts.uploadedImage) {
      const eyeText = meta.eyebrow;
      ctx.font = `700 ${eyeSize}px "IBM Plex Mono", monospace`;
      const bw = Math.min(maxTextW, ctx.measureText(eyeText).width + (isPortrait ? 52 : 38));
      const bh = isPortrait ? 48 : 34;
      ctx.fillStyle = accent;
      drawRoundedRect(ctx, padX, baseY - bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = pickContrastInk(accent);
      ctx.fillText(eyeText, padX + (isPortrait ? 26 : 19), baseY + 1, bw - 20);
    }

    // Crisp brand title with subtle depth so letters pop sharply off glossy photography
    ctx.save();
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    if (meta.id !== "honey") {
      ctx.shadowColor = "rgba(0,0,0,0.36)";
      ctx.shadowBlur = isPortrait ? 20 : 14;
      ctx.shadowOffsetY = isPortrait ? 5 : 3;
    }
    ctx.fillStyle = meta.inkHex;
    let size = isPortrait
      ? lines.length > 1 ? 132 : 156
      : lines.length > 1 ? 92 : 114;
    ctx.font = `${meta.serifTitle ? 700 : 800} ${size}px ${titleFontFamily}`;
    const widestLine = lines.reduce(
      (max, ln) => Math.max(max, ctx.measureText(ln).width),
      1
    );
    if (widestLine > maxTextW) {
      size = Math.max(54, Math.floor(size * (maxTextW / widestLine)));
      ctx.font = `${meta.serifTitle ? 700 : 800} ${size}px ${titleFontFamily}`;
    }

    const titleStartY = baseY + (isPortrait ? 130 : 94);
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, padX, titleStartY + idx * (size * 1.03), maxTextW);
    });
    ctx.restore();

    const afterTitleY = titleStartY + lines.length * (size * 1.03) + (isPortrait ? 16 : 10);

    // Thin accent divider
    ctx.fillStyle = accent;
    ctx.fillRect(padX, afterTitleY, isPortrait ? 148 : 112, isPortrait ? 5 : 4);

    // Crisp bold subtitle (never washed out!)
    ctx.save();
    if (meta.id !== "honey") {
      ctx.shadowColor = "rgba(0,0,0,0.32)";
      ctx.shadowBlur = 10;
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = meta.mutedInkHex;
    const subSize = isPortrait ? 48 : 34;
    ctx.font = `700 ${subSize}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(sub, padX, afterTitleY + (isPortrait ? 70 : 50), maxTextW);
    ctx.restore();

    // Bottom real retail spec row (measured to prevent overlap)
    const bottomY = isPortrait ? height - 150 : height - 108;
    const wtLabel = `NET ${wt}`;
    ctx.fillStyle = accent;
    ctx.font = `700 ${isPortrait ? 34 : 24}px "IBM Plex Mono", monospace`;
    ctx.fillText(wtLabel, padX, bottomY);
    const wtWidth = ctx.measureText(wtLabel).width;

    ctx.fillStyle = meta.mutedInkHex;
    ctx.font = `500 ${isPortrait ? 24 : 18}px "IBM Plex Mono", monospace`;
    const tagMaxW = Math.max(120, width - (padX + wtWidth + 24) - 96);
    ctx.fillText(`·  ${meta.footerTag}`, padX + wtWidth + (isPortrait ? 24 : 16), bottomY, tagMaxW);

    // Veg mark (Indian retail authenticity)
    if (meta.vegMark) {
      const boxS = isPortrait ? 50 : 34;
      const vx = isPortrait ? width - 160 : padX;
      const vy = isPortrait ? bottomY - boxS / 2 : bottomY - 62;
      ctx.strokeStyle = meta.inkHex === "#2c1b0e" ? "#15803d" : "#4ade80";
      ctx.lineWidth = isPortrait ? 4 : 3;
      ctx.strokeRect(vx, vy, boxS, boxS);
      ctx.fillStyle = meta.inkHex === "#2c1b0e" ? "#15803d" : "#4ade80";
      ctx.beginPath();
      ctx.arc(vx + boxS / 2, vy + boxS / 2, boxS * 0.27, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Centered upper negative space composition (Coffee Pouch, Mint Tube, Spice Sachet, Tonic Can)
    const isDarkInk = meta.layout === "top-center-dark";
    // Balanced readability scrim so EVERY label stays crisp and punchy across photos
    const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.62);
    if (isDarkInk) {
      topGrad.addColorStop(0, "rgba(255,255,255,0.52)");
      topGrad.addColorStop(0.55, "rgba(255,255,255,0.22)");
      topGrad.addColorStop(1, "rgba(255,255,255,0)");
    } else {
      topGrad.addColorStop(0, "rgba(6,10,16,0.42)");
      topGrad.addColorStop(0.6, "rgba(6,10,16,0.18)");
      topGrad.addColorStop(1, "rgba(6,10,16,0)");
    }
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, width, height * 0.62);

    // Clean seamless edge-to-edge print (no pasted sticker rectangle outline!)
    const cx = width / 2;
    const isCoffeePouch = isPortrait && (meta.id.startsWith("coffee") || meta.id === "espresso");
    // Leave generous breathing room under the pouch zipper & degassing valve
    const eyeY = isCoffeePouch ? 470 : isPortrait ? 200 : 108;
    const maxCenterW = isPortrait ? width - 210 : width - 520;

    // On coffee pouches, place the compact uploaded logo plaque cleanly BELOW
    // the zipper & degassing valve (right in the eyebrow slot, zero hardware overlap!).
    if (opts.uploadedImage && isCoffeePouch && (opts.logoPosition ?? "top") !== "bottom" && (opts.logoPosition ?? "top") !== "center" && (opts.logoPosition ?? "top") !== "corner") {
      const { maxW, maxH } = computeCompactLogoBounds(width, height, true, opts.logoPosition ?? "top", opts.logoScale ?? 1, 210);
      const nudge = Math.round(120 * (Math.max(-25, Math.min(25, opts.logoOffsetY ?? 0)) / 100));
      const lx = (opts.logoPosition ?? "top") === "top-left" ? 132 : cx;
      drawLogoLockup(
        ctx,
        opts.uploadedImage,
        lx,
        eyeY - 10 + nudge,
        maxW,
        maxH,
        (opts.logoPosition ?? "top") === "top-left" ? "left" : "center",
        opts.logoPlate ?? "white"
      );
    }

    // Bold top commercial badge pill (high contrast at 3/4 view AND thumbnail size!)
    if (!opts.uploadedImage) {
      const badgeFontSize = isPortrait ? 34 : 24;
      ctx.font = `700 ${badgeFontSize}px "IBM Plex Mono", monospace`;
      const badgeText = meta.eyebrow;
      const bw = Math.min(maxCenterW, ctx.measureText(badgeText).width + (isPortrait ? 76 : 52));
      const bh = isPortrait ? 64 : 44;
      ctx.fillStyle = isDarkInk ? meta.primaryHex : accent;
      drawRoundedRect(ctx, cx - bw / 2, eyeY - bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isDarkInk ? "#ffffff" : pickContrastInk(accent);
      ctx.fillText(badgeText, cx, eyeY + 1, bw - 28);
    }

    // Signature top foil trim strip matching back panel + pop-up roaster corner seal on coffee pouches
    if (isCoffeePouch) {
      ctx.save();
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, width, 22);

      // Subtle open editorial gold corner brackets (frames hero without a sticker border!)
      ctx.strokeStyle = `${accent}cc`;
      ctx.lineWidth = 4;
      const bLen = 78;
      const bi = 72;
      // Top-left & top-right (below valve zone)
      const bt = 352;
      ctx.beginPath();
      ctx.moveTo(bi, bt + bLen);
      ctx.lineTo(bi, bt);
      ctx.lineTo(bi + bLen, bt);
      ctx.moveTo(width - bi - bLen, bt);
      ctx.lineTo(width - bi, bt);
      ctx.lineTo(width - bi, bt + bLen);
      ctx.stroke();

      // Circular golden "ROASTER SEAL" stamp badge at upper-right for authentic shelf pop
      const sx = width - 196;
      const sy = 1090;
      const sr = 88;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pickContrastInk(accent);
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(sx, sy, sr - 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pickContrastInk(accent);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `800 26px "IBM Plex Mono", monospace`;
      ctx.fillText("FRESH", sx, sy - 20);
      ctx.font = `800 24px "IBM Plex Mono", monospace`;
      ctx.fillText("ROAST", sx, sy + 6);
      ctx.font = `700 18px "IBM Plex Mono", monospace`;
      ctx.fillText("BATCH 01", sx, sy + 32);
      ctx.restore();
    }

    // Crisp brand title with subtle depth so letters pop sharply off glossy photography
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (!isDarkInk) {
      ctx.shadowColor = "rgba(0,0,0,0.38)";
      ctx.shadowBlur = isPortrait ? 26 : 14;
      ctx.shadowOffsetY = isPortrait ? 6 : 3;
    }
    ctx.fillStyle = meta.inkHex;
    let size = isPortrait
      ? lines.length > 1 ? 182 : brand.length > 10 ? 162 : 204
      : lines.length > 1 ? 94 : 118;
    ctx.font = `${meta.serifTitle ? 700 : 800} ${size}px ${titleFontFamily}`;
    const widestLine = lines.reduce(
      (max, ln) => Math.max(max, ctx.measureText(ln).width),
      1
    );
    if (widestLine > maxCenterW) {
      size = Math.max(58, Math.floor(size * (maxCenterW / widestLine)));
      ctx.font = `${meta.serifTitle ? 700 : 800} ${size}px ${titleFontFamily}`;
    }

    const titleStartY = eyeY + (isPortrait ? 156 : 96);
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, cx, titleStartY + idx * (size * 0.96), maxCenterW);
    });
    ctx.restore();

    const afterTitleY = titleStartY + lines.length * (size * 0.96) + (isPortrait ? 10 : 6);

    // Punchy accent divider rule
    ctx.fillStyle = isDarkInk ? meta.primaryHex : accent;
    const ruleW = isPortrait ? 124 : 76;
    ctx.fillRect(cx - ruleW - 18, afterTitleY, ruleW, isPortrait ? 4 : 3);
    ctx.fillRect(cx + 18, afterTitleY, ruleW, isPortrait ? 4 : 3);
    ctx.save();
    ctx.translate(cx, afterTitleY + 2);
    ctx.rotate(Math.PI / 4);
    const dS = isPortrait ? 12 : 8;
    ctx.fillRect(-dS / 2, -dS / 2, dS, dS);
    ctx.restore();

    // Crisp bold subtitle right under the divider (tight balanced rhythm!)
    ctx.save();
    if (!isDarkInk) {
      ctx.shadowColor = "rgba(0,0,0,0.36)";
      ctx.shadowBlur = 12;
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isDarkInk ? meta.inkHex : "#ffffff";
    ctx.font = `700 ${isPortrait ? 66 : 42}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
    ctx.fillText(sub, cx, afterTitleY + (isPortrait ? 72 : 52), maxCenterW);
    ctx.restore();

    // Crisp tasting-notes chip on coffee pouches (high contrast even over splash highlights!)
    if (isCoffeePouch) {
      const notesMap: Record<string, string> = {
        coffee: "DARK COCOA  ·  ALMOND  ·  CARAMEL",
        coffee_terracotta: "RED CHERRY  ·  HAZELNUT  ·  HONEY",
        coffee_cobalt: "CRISP CITRUS  ·  CARAMEL  ·  ICE SMOOTH",
        coffee_crimson: "CARDAMOM  ·  CINNAMON  ·  JAGGERY",
        coffee_obsidian: "BITTERSWEET  ·  SMOKED OAK  ·  CREMA",
        espresso: "TOASTED NUT  ·  CACAO  ·  VELVET",
      };
      const notesText = notesMap[meta.id] || "DARK COCOA  ·  CARAMEL  ·  SPICE";
      const notesY = afterTitleY + 132;
      ctx.font = `700 28px "IBM Plex Mono", monospace`;
      const nw = Math.min(maxCenterW, ctx.measureText(notesText).width + 58);
      const nh = 50;
      ctx.save();
      ctx.fillStyle = isDarkInk ? "rgba(255,255,255,0.88)" : "rgba(6,10,14,0.58)";
      drawRoundedRect(ctx, cx - nw / 2, notesY - nh / 2, nw, nh, 14);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isDarkInk ? meta.primaryHex : "#ffeab6";
      ctx.fillText(notesText, cx, notesY + 1, nw - 24);
      ctx.restore();
    }

    // Bold retail spec pill (NO duplicate claim copy!)
    const specY = afterTitleY + (isCoffeePouch ? 212 : isPortrait ? 162 : 114);
    const specText = `NET ${wt}  ·  ${
      meta.id === "coffee_cobalt"
        ? "COLD BREW"
        : meta.id === "coffee_obsidian"
          ? "DARK ROAST"
          : meta.id === "coffee_crimson"
            ? "SPICED FILTER"
            : meta.id.startsWith("coffee") || meta.id === "espresso"
              ? "100% ARABICA"
              : meta.id === "tonic"
                ? "ZERO ADDED SUGAR"
                : meta.id === "matcha"
                  ? "FIRST HARVEST"
                  : meta.id === "parfumerie"
                    ? "DERMAT TESTED"
                    : meta.id === "spice"
                      ? "PURE SPICE"
                      : meta.id === "mint"
                        ? "FLUORIDE FREE"
                        : "SMALL BATCH"
    }`;
    const pillFontSize = isPortrait ? 34 : 24;
    ctx.font = `700 ${pillFontSize}px "IBM Plex Mono", monospace`;
    const measuredPillTextW = ctx.measureText(specText).width;
    const pillW = Math.min(maxCenterW, Math.max(isPortrait ? 520 : 390, measuredPillTextW + (isPortrait ? 88 : 60)));
    const pillH = isPortrait ? 72 : 50;
    ctx.fillStyle = isDarkInk
      ? meta.primaryHex
      : "rgba(4,20,16,0.72)";
    drawRoundedRect(ctx, cx - pillW / 2, specY - pillH / 2, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.strokeStyle = isDarkInk ? meta.primaryHex : accent;
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(specText, cx, specY + 1, pillW - 28);

    // Authentic Indian FSSAI Veg Mark at bottom-right of food/beverage pouches
    if (meta.vegMark && isPortrait) {
      const boxS = 54;
      const vx = width - 134;
      const vy = height - 134;
      ctx.fillStyle = "rgba(255,255,255,0.92)";
      ctx.fillRect(vx - 6, vy - 6, boxS + 12, boxS + 12);
      ctx.strokeStyle = "#15803d";
      ctx.lineWidth = 5;
      ctx.strokeRect(vx, vy, boxS, boxS);
      ctx.fillStyle = "#15803d";
      ctx.beginPath();
      ctx.arc(vx + boxS / 2, vy + boxS / 2, boxS * 0.27, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Composites an uploaded brand logo inside a dedicated reserved header/footer
 * band so the logo NEVER overlaps any printed eyebrow, title, border, or artwork.
 */
function isCoffeePouchLogoHandledInline(opts: LabelOptions, isPortrait: boolean): boolean {
  const pos = opts.logoPosition ?? "top";
  if (pos === "bottom" || pos === "center" || pos === "corner") return false;
  return Boolean(
    isPortrait &&
      opts.uploadedImage &&
      !opts.artworkImage &&
      opts.photoMeta &&
      (opts.photoMeta.id === "coffee_pop" || opts.photoMeta.id.startsWith("coffee") || opts.photoMeta.id === "espresso")
  );
}

function compositeDedicatedLogoBand(
  sourceCanvas: HTMLCanvasElement,
  opts: LabelOptions,
  isPortrait: boolean
): HTMLCanvasElement {
  const img = opts.uploadedImage;
  if (!img || isCoffeePouchLogoHandledInline(opts, isPortrait)) return sourceCanvas;

  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const pos = opts.logoPosition ?? "top";

  const out = document.createElement("canvas");
  out.width = width;
  out.height = height;
  const ctx = out.getContext("2d");
  if (!ctx) return sourceCanvas;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  // Intentional overlay modes ("center" or "corner") stay directly on the label.
  if (pos === "center" || pos === "corner") {
    ctx.drawImage(sourceCanvas, 0, 0, width, height);
    drawLogoBadge(
      ctx,
      img,
      width,
      height,
      pos,
      opts.logoPlate ?? "white",
      opts.logoScale ?? 1,
      opts.logoOffsetY ?? 0
    );
    return out;
  }

  // Dedicated reserved compact slot for "top", "top-left", and "bottom" —
  // ZERO overlap, ZERO vertical squash, seamless label color, compact logo plaque!
  const isDarkLabel = opts.designStyle === "luxe" && !opts.artworkImage && !opts.photoImage;
  const sampleY = pos === "bottom" ? height - 10 : 10;
  let leftBg: string | null = null;
  let rightBg: string | null = null;
  let centerBg: string | null = null;
  try {
    const sCtx = sourceCanvas.getContext("2d");
    if (sCtx) {
      const lpx = sCtx.getImageData(10, sampleY, 1, 1).data;
      const rpx = sCtx.getImageData(width - 11, sampleY, 1, 1).data;
      const cpx = sCtx.getImageData(Math.floor(width / 2), sampleY, 1, 1).data;
      if (lpx[3] > 200) leftBg = `rgb(${lpx[0]}, ${lpx[1]}, ${lpx[2]})`;
      if (rpx[3] > 200) rightBg = `rgb(${rpx[0]}, ${rpx[1]}, ${rpx[2]})`;
      if (cpx[3] > 200) centerBg = `rgb(${cpx[0]}, ${cpx[1]}, ${cpx[2]})`;
    }
  } catch {
    leftBg = null;
    rightBg = null;
    centerBg = null;
  }

  const plate = opts.logoPlate ?? "white";
  const fallbackBg = isDarkLabel ? "#131211" : "#f4efe6";
  const lBg = leftBg ?? fallbackBg;
  const rBg = rightBg ?? lBg;
  const bandBg = centerBg ?? lBg;

  const bandH = Math.round(height * (isPortrait ? 0.115 : 0.15));
  const artH = height - bandH;
  const artY = pos === "bottom" ? 0 : bandH;
  const bandY = pos === "bottom" ? artH : 0;

  // Fill left/right side margins using actual sampled edge colors so asymmetric styles blend invisibly
  ctx.fillStyle = lBg;
  ctx.fillRect(0, 0, Math.ceil(width / 2), height);
  ctx.fillStyle = rBg;
  ctx.fillRect(Math.floor(width / 2), 0, Math.ceil(width / 2) + 1, height);

  // Draw the full printed label proportionally (NO squashing!)
  const fitScale = artH / height;
  const drawArtW = Math.round(width * fitScale);
  const drawArtX = Math.round((width - drawArtW) / 2);
  ctx.drawImage(sourceCanvas, drawArtX, artY, drawArtW, artH);

  // Seamless reserved header/footer matching the label stock (no harsh full-width white slab)
  ctx.fillStyle = bandBg;
  ctx.fillRect(0, bandY, width, bandH);

  // Subtle metallic/ink hairline separator ONLY across the active label width
  const isBgDark = (() => {
    const m = bandBg.match(/\d+/g);
    if (!m || m.length < 3) return isDarkLabel;
    const lum = 0.2126 * Number(m[0]) + 0.7152 * Number(m[1]) + 0.0722 * Number(m[2]);
    return lum < 130;
  })();
  ctx.fillStyle = isBgDark ? "rgba(203,176,122,0.38)" : "rgba(25,20,16,0.12)";
  const ruleY = pos === "bottom" ? bandY : bandY + bandH - 1;
  ctx.fillRect(drawArtX, ruleY, drawArtW, 1.5);

  // Compact retail-size logo plaque inside the reserved slot (never extended!)
  const { maxW, maxH } = computeCompactLogoBounds(
    width,
    height,
    isPortrait,
    pos,
    opts.logoScale ?? 1,
    bandH
  );
  const nudge = Math.round(bandH * (Math.max(-25, Math.min(25, opts.logoOffsetY ?? 0)) / 100));
  const anchorX =
    pos === "top-left"
      ? Math.max(drawArtX + Math.round(width * 0.03), Math.round(width * (isPortrait ? 0.09 : 0.14)))
      : width / 2;
  const anchorY = bandY + bandH / 2 + nudge;

  drawLogoLockup(
    ctx,
    img,
    anchorX,
    anchorY,
    maxW,
    maxH,
    pos === "top-left" ? "left" : "center",
    plate
  );
  return out;
}

/**
 * High-resolution 1600×800 horizontal label artwork for bottles, jars, tins, cans, tubs, boxes & chocolate bars.
 */
export function createLabelTexture(opts: LabelOptions): THREE.CanvasTexture {
  const width = 1600;
  const height = 800;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (opts.artworkImage) {
      drawArtworkFitted(
        ctx,
        opts.artworkImage,
        width,
        height,
        opts.fitMode || "cover",
        opts.artScale ?? 1,
        opts.accentHex
      );
      if (opts.uploadedImage)
        return configureSharpTexture(
          compositeDedicatedLogoBand(canvas, opts, false),
          opts.maxAnisotropy
        );
      if (opts.showSafeZones) drawSafeZoneOverlay(ctx, width, height, false);
      return configureSharpTexture(canvas, opts.maxAnisotropy);
    } else if (opts.photoImage && opts.photoMeta) {
      drawPhotoRetailLabel(ctx, width, height, opts.photoImage, opts.photoMeta, opts, false);
    } else {
      const style: LabelDesignStyle =
        opts.designStyle || (opts.darkTheme ? "luxe" : "swiss");
      const primary = opts.accentHex || "#14532d";
      const secondary = opts.secondaryHex || "#d4a853";
      const brand = (opts.brandName.trim() || "BRAND NAME").toUpperCase().slice(0, 22);
      const sub = (opts.subtitle.trim() || "Small Batch Craft");
      const wt = opts.weightText || "100 g";
      const primaryInk = pickContrastInk(primary);
      const secInk = pickContrastInk(secondary);

      if (style === "swiss") {
        ctx.fillStyle = "#f4efe6";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.015);

        // Clean architectural left color spine
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, 128, height);
        ctx.fillStyle = secondary;
        ctx.fillRect(128, 0, 16, height);

        // Vertical edition mark inside spine
        ctx.save();
        ctx.translate(64, height / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primaryInk;
        ctx.font = `600 28px "IBM Plex Mono", monospace`;
        ctx.fillText(`NET ${wt.toUpperCase()}  ·  EDITION 01`, 0, 0);
        ctx.restore();

        // Crisp hairline grid
        ctx.strokeStyle = "rgba(15, 23, 42, 0.14)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(220, 160);
        ctx.lineTo(width - 96, 160);
        ctx.moveTo(220, height - 160);
        ctx.lineTo(width - 96, height - 160);
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#475569";
        ctx.font = `600 26px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("SIGNATURE COLLECTION", 220, 118);

        ctx.textAlign = "right";
        ctx.fillStyle = primary;
        ctx.font = `700 26px "IBM Plex Mono", monospace`;
        ctx.fillText("NO. 001", width - 96, 118);

        // Hero left-aligned geometric sans brand
        ctx.textAlign = "left";
        ctx.fillStyle = "#0f172a";
        const size = brand.length > 14 ? 104 : brand.length > 10 ? 128 : 154;
        ctx.font = `700 ${size}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(brand, 218, height / 2 - 42);

        ctx.fillStyle = "#334155";
        ctx.font = `500 46px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub, 220, height / 2 + 78);

        // Minimal accent square + footer spec
        ctx.fillStyle = primary;
        ctx.fillRect(220, height - 118, 22, 22);
        ctx.fillStyle = "#0f172a";
        ctx.font = `600 28px "IBM Plex Mono", monospace`;
        ctx.fillText(`PURE ORIGIN  ·  ${wt.toUpperCase()}`, 262, height - 106);

        ctx.textAlign = "right";
        ctx.fillStyle = "#64748b";
        ctx.font = `500 24px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("100% Authentic", width - 96, height - 106);
      } else if (style === "colorblock") {
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, height);

        // Large sculpted cream arch band on right side
        ctx.fillStyle = "#fbf7f0";
        ctx.beginPath();
        ctx.arc(width * 0.62, height * 0.5, 580, 0, Math.PI * 2);
        ctx.fill();

        // Playful secondary pill stripe bottom-left
        ctx.fillStyle = secondary;
        drawRoundedRect(ctx, 88, height - 188, 340, 82, 41);
        ctx.fill();

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = secInk;
        ctx.font = `700 32px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(wt.toUpperCase(), 258, height - 147);

        // Top-left crisp kicker on primary color
        ctx.textAlign = "left";
        ctx.fillStyle = primaryInk;
        ctx.font = `700 30px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("CRAFTED", 96, 134);
        ctx.fillText("DAILY", 96, 174);

        // Accent circle dot
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.arc(124, 248, 22, 0, Math.PI * 2);
        ctx.fill();

        // Centered bold typography on cream panel
        ctx.textAlign = "center";
        const cx = width * 0.62;
        ctx.fillStyle = primary;
        const size = brand.length > 14 ? 90 : brand.length > 10 ? 114 : 138;
        ctx.font = `700 ${size}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(brand, cx, height / 2 - 42);

        ctx.fillStyle = "#1e293b";
        ctx.font = `600 44px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub, cx, height / 2 + 64);

        ctx.fillStyle = secondary;
        ctx.fillRect(cx - 64, height / 2 + 124, 128, 8);

        ctx.fillStyle = "#64748b";
        ctx.font = `600 24px "IBM Plex Mono", monospace`;
        ctx.fillText("SMALL BATCH · FRESH SEAL", cx, height / 2 + 180);
      } else if (style === "editorial") {
        ctx.fillStyle = "#f9f7f2";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.02);

        // Thin tonal bottom accent stripe
        ctx.fillStyle = primary;
        ctx.fillRect(0, height - 18, width, 18);

        // Editorial side botanical arch mark
        drawEditorialMark(ctx, 250, height / 2 + 6, 118, primary);

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primary;
        ctx.font = `500 26px "IBM Plex Mono", monospace`;
        ctx.fillText("STUDIO RESERVE", 460, 178);

        ctx.fillStyle = "#14161b";
        const size = brand.length > 14 ? 104 : brand.length > 10 ? 128 : 156;
        ctx.font = `600 ${size}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(brand, 456, height / 2 - 22);

        ctx.strokeStyle = "rgba(20, 22, 27, 0.16)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(460, height / 2 + 68);
        ctx.lineTo(width - 110, height / 2 + 68);
        ctx.stroke();

        ctx.fillStyle = "#334155";
        ctx.font = `400 48px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(sub, 460, height / 2 + 132);

        ctx.textAlign = "right";
        ctx.fillStyle = primary;
        ctx.font = `600 30px "IBM Plex Mono", monospace`;
        ctx.fillText(wt.toUpperCase(), width - 110, height / 2 + 132);
      } else if (style === "bold") {
        // Full-bleed vibrant energetic shelf pop!
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, height);

        // Diagonal modern speed band
        ctx.save();
        ctx.fillStyle = secondary;
        ctx.beginPath();
        ctx.moveTo(width * 0.72, 0);
        ctx.lineTo(width * 0.88, 0);
        ctx.lineTo(width * 0.76, height);
        ctx.lineTo(width * 0.6, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Crisp dark/white contrast ribbon
        ctx.fillStyle = shiftHexLightness(primary, -28);
        ctx.fillRect(0, 0, width, 96);

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primaryInk;
        ctx.font = `700 28px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("ORIGINAL FORMULA  ·  HIGH PURITY", 88, 48);

        ctx.textAlign = "right";
        ctx.font = `700 30px "IBM Plex Mono", monospace`;
        ctx.fillText(wt.toUpperCase(), width - 88, 48);

        // Massive headline
        ctx.textAlign = "left";
        ctx.fillStyle = primaryInk;
        const size = brand.length > 13 ? 116 : brand.length > 9 ? 148 : 178;
        ctx.font = `700 ${size}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(brand, 88, height / 2 - 20);

        // High-contrast subtitle pill
        ctx.fillStyle = primaryInk;
        drawRoundedRect(ctx, 88, height / 2 + 94, Math.min(820, 120 + sub.length * 32), 86, 16);
        ctx.fill();

        ctx.fillStyle = primaryInk === "#ffffff" ? primary : "#ffffff";
        ctx.font = `700 40px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub.toUpperCase(), 132, height / 2 + 137);
      } else if (style === "split") {
        // Contemporary 50/50 vertical duo-tone DTC split (Oatly / RxBar / Cold Brew aesthetic)
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width * 0.44, height);
        ctx.fillStyle = "#faf8f4";
        ctx.fillRect(width * 0.44, 0, width * 0.56, height);

        // Bold crisp accent divider stripe
        ctx.fillStyle = secondary;
        ctx.fillRect(width * 0.44 - 12, 0, 24, height);

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primaryInk;
        ctx.font = `700 32px "IBM Plex Mono", monospace`;
        ctx.fillText("BATCH 01", 88, 128);

        ctx.font = `700 112px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        const splitLines = splitBrandLines(brand, 8);
        splitLines.forEach((ln, idx) => {
          ctx.fillText(ln, 88, height / 2 - 44 + idx * 116);
        });

        ctx.fillStyle = "#0f172a";
        ctx.font = `700 58px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub, width * 0.44 + 78, height / 2 - 38);

        ctx.strokeStyle = "rgba(15,23,42,0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(width * 0.44 + 78, height / 2 + 34);
        ctx.lineTo(width - 96, height / 2 + 34);
        ctx.stroke();

        ctx.fillStyle = "#475569";
        ctx.font = `600 30px "IBM Plex Mono", monospace`;
        ctx.fillText("SMALL BATCH · PURE INGREDIENTS", width * 0.44 + 78, height / 2 + 102);

        ctx.fillStyle = primary;
        ctx.font = `700 44px "IBM Plex Mono", monospace`;
        ctx.fillText(wt.toUpperCase(), width * 0.44 + 78, height - 126);
      } else if (style === "minimal") {
        // Ultra-clean gallery / Aesop / Apple pure typography layout
        ctx.fillStyle = "#fbfbfa";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.015);

        ctx.strokeStyle = primary;
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(104, 118);
        ctx.lineTo(240, 118);
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#64748b";
        ctx.font = `500 24px "IBM Plex Mono", monospace`;
        ctx.fillText("FORMULA NO. 01", 104, 174);

        ctx.fillStyle = "#0f172a";
        const size = brand.length > 14 ? 92 : brand.length > 10 ? 116 : 140;
        ctx.font = `600 ${size}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(brand, 100, height / 2 + 12);

        ctx.strokeStyle = "rgba(15,23,42,0.14)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(104, height - 168);
        ctx.lineTo(width - 104, height - 168);
        ctx.stroke();

        ctx.fillStyle = "#334155";
        ctx.font = `500 38px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub, 104, height - 106);

        ctx.textAlign = "right";
        ctx.fillStyle = primary;
        ctx.font = `600 36px "IBM Plex Mono", monospace`;
        ctx.fillText(wt, width - 104, height - 106);
      } else if (style === "luxe") {
        // Obsidian matte & brushed gold prestige
        ctx.fillStyle = "#131211";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.025);

        // Subtle metallic halo
        const grad = ctx.createRadialGradient(
          width / 2,
          height / 2,
          40,
          width / 2,
          height / 2,
          620
        );
        grad.addColorStop(0, "rgba(212, 168, 83, 0.14)");
        grad.addColorStop(1, "rgba(17, 21, 29, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = secondary;
        ctx.lineWidth = 3;
        ctx.strokeRect(56, 56, width - 112, height - 112);

        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(74, 74, width - 148, height - 148);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = secondary;
        ctx.font = `600 26px "IBM Plex Mono", monospace`;
        ctx.fillText("RESERVE  COLLECTION", width / 2, 164);

        ctx.fillStyle = "#ffffff";
        const size = brand.length > 14 ? 98 : brand.length > 10 ? 124 : 148;
        ctx.font = `500 ${size}px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(brand, width / 2, height / 2 - 22);

        ctx.fillStyle = secondary;
        ctx.fillRect(width / 2 - 120, height / 2 + 64, 240, 2);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = `500 40px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub.toUpperCase(), width / 2, height / 2 + 128);

        ctx.fillStyle = "rgba(255,255,255,0.58)";
        ctx.font = `500 24px "IBM Plex Mono", monospace`;
        ctx.fillText(`NET ${wt.toUpperCase()}`, width / 2, height - 126);
      } else {
        // Heritage framed crest
        ctx.fillStyle = "#fcfaf4";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.024);

        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, 24);
        ctx.fillRect(0, height - 24, width, 24);

        ctx.strokeStyle = primary;
        ctx.lineWidth = 4;
        ctx.strokeRect(56, 62, width - 112, height - 124);

        ctx.strokeStyle = secondary;
        ctx.lineWidth = 2;
        ctx.strokeRect(72, 78, width - 144, height - 156);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primary;
        ctx.font = `700 26px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("ARTISAN HERITAGE  ·  EST. 2026", width / 2, 168);

        ctx.fillStyle = "#111318";
        const size = brand.length > 14 ? 92 : brand.length > 10 ? 118 : 144;
        ctx.font = `700 ${size}px Georgia, serif`;
        ctx.fillText(brand, width / 2, height / 2 - 26);

        ctx.fillStyle = secondary;
        ctx.fillRect(width / 2 - 140, height / 2 + 62, 114, 3);
        ctx.fillRect(width / 2 + 26, height / 2 + 62, 114, 3);
        ctx.save();
        ctx.translate(width / 2, height / 2 + 63);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-10, -10, 20, 20);
        ctx.restore();

        ctx.fillStyle = "#2d3139";
        ctx.font = `600 42px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub.toUpperCase(), width / 2, height / 2 + 136);

        ctx.fillStyle = "rgba(17,19,24,0.65)";
        ctx.font = `600 28px "IBM Plex Mono", monospace`;
        ctx.fillText(`PREMIUM QUALITY  ·  NET ${wt.toUpperCase()}`, width / 2, height - 134);
      }
    }

    drawExtraRowsOverlay(ctx, width, height, opts, false);

    if (opts.showSafeZones) {
      drawSafeZoneOverlay(ctx, width, height, false);
    }
  }

  return configureSharpTexture(
    compositeDedicatedLogoBand(canvas, opts, false),
    opts.maxAnisotropy
  );
}

/**
 * High-resolution 1536×1920 (4:5) front artwork for pouches, sachets, tubes, cartons & hex boxes.
 */
export function createPouchFrontTexture(opts: LabelOptions): THREE.CanvasTexture {
  const width = 1536;
  const height = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (opts.artworkImage) {
      drawArtworkFitted(
        ctx,
        opts.artworkImage,
        width,
        height,
        opts.fitMode || "cover",
        opts.artScale ?? 1,
        opts.accentHex
      );
      if (opts.uploadedImage)
        return configureSharpTexture(
          compositeDedicatedLogoBand(canvas, opts, true),
          opts.maxAnisotropy
        );
      if (opts.showSafeZones) drawSafeZoneOverlay(ctx, width, height, true);
      return configureSharpTexture(canvas, opts.maxAnisotropy);
    } else if (opts.photoImage && opts.photoMeta) {
      drawPhotoRetailLabel(ctx, width, height, opts.photoImage, opts.photoMeta, opts, true);
    } else {
      const style: LabelDesignStyle =
        opts.designStyle || (opts.darkTheme ? "luxe" : "swiss");
      const primary = opts.accentHex || "#14532d";
      const secondary = opts.secondaryHex || "#d4a853";
      const lines = splitBrandLines(opts.brandName || "MALABAR ROAST", 10);
      const sub = (opts.subtitle.trim() || "Filter Coffee");
      const wt = opts.weightText || "250 g";
      const primaryInk = pickContrastInk(primary);
      const secInk = pickContrastInk(secondary);

      if (style === "swiss") {
        ctx.fillStyle = "#f4efe6";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.016);

        // Top crisp color strip
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, 168);
        ctx.fillStyle = secondary;
        ctx.fillRect(0, 168, width, 18);

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primaryInk;
        ctx.font = `600 34px "IBM Plex Mono", monospace`;
        ctx.fillText("SIGNATURE SERIES", 96, 86);

        ctx.textAlign = "right";
        ctx.fillText("01 / 2026", width - 96, 86);

        // Bold left-aligned architectural typography
        ctx.textAlign = "left";
        ctx.fillStyle = "#0f172a";
        const brandSize = lines.length > 1 ? 148 : lines[0].length > 9 ? 150 : 186;
        ctx.font = `700 ${brandSize}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, 96, 396 + idx * (brandSize * 1.04));
        });

        const afterTitleY = 396 + lines.length * (brandSize * 1.04) + 28;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(96, afterTitleY);
        ctx.lineTo(width - 96, afterTitleY);
        ctx.stroke();

        ctx.fillStyle = primary;
        ctx.font = `600 66px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub, 96, afterTitleY + 92);

        // Minimal modern graphic window block
        const blockY = 980;
        ctx.fillStyle = primary;
        drawRoundedRect(ctx, 96, blockY, width - 192, 480, 28);
        ctx.fill();

        // Crisp concentric rings inside color block
        ctx.save();
        ctx.translate(width / 2, blockY + 240);
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(0, 0, 146, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = primaryInk;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, 186, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = primaryInk;
        ctx.textAlign = "center";
        ctx.font = `700 44px "IBM Plex Mono", monospace`;
        ctx.fillText("100%", 0, -14);
        ctx.font = `600 28px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("PURE CRAFT", 0, 38);
        ctx.restore();

        // Clean bottom tabular spec strip
        ctx.strokeStyle = "rgba(15,23,42,0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(96, 1600);
        ctx.lineTo(width - 96, 1600);
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "#64748b";
        ctx.font = `600 28px "IBM Plex Mono", monospace`;
        ctx.fillText("NET WEIGHT", 96, 1672);
        ctx.fillStyle = "#0f172a";
        ctx.font = `700 76px "IBM Plex Mono", monospace`;
        ctx.fillText(wt, 96, 1756);

        ctx.textAlign = "right";
        ctx.fillStyle = primary;
        ctx.font = `700 32px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("FRESH SEALED", width - 96, 1756);
      } else if (style === "colorblock") {
        // Bold modern DTC arched color-block layout
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, height);

        // Cream sculpted arch card filling lower 78%
        ctx.fillStyle = "#fbf7f0";
        ctx.beginPath();
        ctx.moveTo(88, height - 88);
        ctx.lineTo(88, 620);
        ctx.arc(width / 2, 620, width / 2 - 88, Math.PI, 0);
        ctx.lineTo(width - 88, height - 88);
        ctx.closePath();
        ctx.fill();

        // Secondary floating pill top
        ctx.fillStyle = secondary;
        drawRoundedRect(ctx, width / 2 - 220, 128, 440, 86, 43);
        ctx.fill();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = secInk;
        ctx.font = `700 34px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("NEW BATCH · FRESH", width / 2, 171);

        // Expressive centered brand inside arch
        ctx.fillStyle = primary;
        const brandSize = lines.length > 1 ? 148 : lines[0].length > 9 ? 146 : 184;
        ctx.font = `700 ${brandSize}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, width / 2, 740 + idx * (brandSize * 1.04));
        });

        const midY = 740 + lines.length * (brandSize * 1.04) + 28;
        ctx.fillStyle = secondary;
        drawRoundedRect(ctx, width / 2 - 90, midY, 180, 14, 7);
        ctx.fill();

        ctx.fillStyle = "#1e293b";
        ctx.font = `600 64px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub, width / 2, midY + 94);

        // Organic dot cluster accent
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.arc(width / 2, 1340, 124, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = primaryInk;
        ctx.font = `700 58px "IBM Plex Mono", monospace`;
        ctx.fillText(wt, width / 2, 1340);

        ctx.fillStyle = "#64748b";
        ctx.font = `600 32px "IBM Plex Mono", monospace`;
        ctx.fillText("NO PRESERVATIVES · SMALL BATCH", width / 2, 1660);
      } else if (style === "editorial") {
        // Gallery-grade quiet luxury editorial canvas
        ctx.fillStyle = "#f9f7f2";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.02);

        ctx.fillStyle = primary;
        ctx.fillRect(0, height - 38, width, 38);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primary;
        ctx.font = `500 32px "IBM Plex Mono", monospace`;
        ctx.fillText("S T U D I O   R E S E R V E", width / 2, 182);

        ctx.fillStyle = "#14161b";
        const brandSize = lines.length > 1 ? 156 : lines[0].length > 9 ? 158 : 196;
        ctx.font = `600 ${brandSize}px "Cormorant Garamond", Georgia, serif`;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, width / 2, 412 + idx * (brandSize * 1.05));
        });

        const subY = 412 + lines.length * (brandSize * 1.05) + 18;
        ctx.fillStyle = "#475569";
        ctx.font = `400 62px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(sub, width / 2, subY);

        drawEditorialMark(ctx, width / 2, 1180, 210, primary);

        ctx.strokeStyle = "rgba(20,22,27,0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(192, 1590);
        ctx.lineTo(width - 192, 1590);
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = "#334155";
        ctx.font = `500 38px "IBM Plex Mono", monospace`;
        ctx.fillText(`NET ${wt.toUpperCase()}`, 192, 1696);

        ctx.textAlign = "right";
        ctx.fillStyle = primary;
        ctx.font = `500 34px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("Small Batch Origin", width - 192, 1696);
      } else if (style === "bold") {
        // High-energy shelf-popping modern CPG poster layout
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, height);

        // Bold diagonal secondary ribbon across lower center
        ctx.save();
        ctx.translate(width / 2, 1180);
        ctx.rotate(-0.1);
        ctx.fillStyle = secondary;
        ctx.fillRect(-width, -140, width * 2, 280);
        ctx.fillStyle = secInk;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 84px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub.toUpperCase(), 0, 0);
        ctx.restore();

        // Top eyebrow bar
        ctx.fillStyle = shiftHexLightness(primary, -30);
        ctx.fillRect(0, 0, width, 152);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primaryInk;
        ctx.font = `700 36px "IBM Plex Mono", monospace`;
        ctx.fillText("ORIGINAL  ·  HIGH ENERGY  ·  PURE", width / 2, 76);

        // Massive stacked bold brand
        ctx.fillStyle = primaryInk;
        const brandSize = lines.length > 1 ? 186 : lines[0].length > 9 ? 174 : 216;
        ctx.font = `700 ${brandSize}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, width / 2, 470 + idx * (brandSize * 0.98));
        });

        // Crisp bottom net-weight badge
        ctx.fillStyle = primaryInk;
        drawRoundedRect(ctx, width / 2 - 250, 1560, 500, 148, 32);
        ctx.fill();
        ctx.fillStyle = primaryInk === "#ffffff" ? primary : "#ffffff";
        ctx.font = `700 76px "IBM Plex Mono", monospace`;
        ctx.fillText(wt.toUpperCase(), width / 2, 1634);
      } else if (style === "split") {
        // Contemporary 50/50 horizontal duo-tone split
        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, height * 0.52);
        ctx.fillStyle = "#faf8f4";
        ctx.fillRect(0, height * 0.52, width, height * 0.48);

        ctx.fillStyle = secondary;
        ctx.fillRect(0, height * 0.52 - 14, width, 28);

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primaryInk;
        ctx.font = `600 32px "IBM Plex Mono", monospace`;
        ctx.fillText("SIGNATURE  ·  BATCH 01", 104, 154);

        const brandSize = lines.length > 1 ? 156 : lines[0].length > 9 ? 152 : 192;
        ctx.font = `700 ${brandSize}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, 104, 480 + idx * (brandSize * 1.04));
        });

        ctx.fillStyle = "#0f172a";
        ctx.font = `700 84px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub, 104, 1188);

        ctx.fillStyle = "#475569";
        ctx.font = `500 36px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("Crafted in small batches for daily quality.", 104, 1296);

        ctx.strokeStyle = "rgba(15,23,42,0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(104, 1556);
        ctx.lineTo(width - 104, 1556);
        ctx.stroke();

        ctx.fillStyle = primary;
        ctx.font = `700 84px "IBM Plex Mono", monospace`;
        ctx.fillText(wt, 104, 1690);

        ctx.textAlign = "right";
        ctx.fillStyle = "#64748b";
        ctx.font = `600 30px "IBM Plex Mono", monospace`;
        ctx.fillText("100% ORIGINAL", width - 104, 1690);
      } else if (style === "minimal") {
        // Ultra-minimal gallery pure-type layout (Aesop / Byredo / Apple aesthetic)
        ctx.fillStyle = "#fbfbfa";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.015);

        ctx.fillStyle = primary;
        ctx.fillRect(108, 168, 160, 14);

        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#64748b";
        ctx.font = `500 32px "IBM Plex Mono", monospace`;
        ctx.fillText("FORMULATION NO. 01", 108, 252);

        ctx.fillStyle = "#0f172a";
        const brandSize = lines.length > 1 ? 148 : lines[0].length > 9 ? 146 : 182;
        ctx.font = `600 ${brandSize}px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, 104, 520 + idx * (brandSize * 1.06));
        });

        ctx.fillStyle = "#334155";
        ctx.font = `500 62px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub, 108, 1140);

        ctx.fillStyle = "#64748b";
        ctx.font = `400 36px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("Pure ingredients · Clean batch finish", 108, 1236);

        ctx.strokeStyle = "rgba(15,23,42,0.16)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(108, 1580);
        ctx.lineTo(width - 108, 1580);
        ctx.stroke();

        ctx.fillStyle = "#0f172a";
        ctx.font = `600 68px "IBM Plex Mono", monospace`;
        ctx.fillText(wt, 108, 1696);

        ctx.textAlign = "right";
        ctx.fillStyle = primary;
        ctx.font = `600 30px "IBM Plex Mono", monospace`;
        ctx.fillText("STUDIO EDITION", width - 108, 1696);
      } else if (style === "luxe") {
        // Dark obsidian & brushed gold luxury design
        ctx.fillStyle = "#131211";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.025);

        const grad = ctx.createRadialGradient(
          width / 2,
          height * 0.44,
          60,
          width / 2,
          height * 0.44,
          840
        );
        grad.addColorStop(0, "rgba(212, 168, 83, 0.16)");
        grad.addColorStop(1, "rgba(17, 21, 29, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = secondary;
        ctx.lineWidth = 5;
        ctx.strokeRect(84, 84, width - 168, height - 168);
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = 2;
        ctx.strokeRect(112, 112, width - 224, height - 224);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = secondary;
        ctx.font = `600 32px "IBM Plex Mono", monospace`;
        ctx.fillText("P R I V A T E   R E S E R V E", width / 2, 260);

        ctx.fillStyle = "#ffffff";
        const brandSize = lines.length > 1 ? 156 : lines[0].length > 9 ? 154 : 188;
        ctx.font = `500 ${brandSize}px "Cormorant Garamond", Georgia, serif`;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, width / 2, 590 + idx * (brandSize * 1.06));
        });

        const midY = 590 + lines.length * (brandSize * 1.06) + 28;
        ctx.fillStyle = secondary;
        ctx.fillRect(width / 2 - 180, midY, 360, 3);

        ctx.fillStyle = "#e2e8f0";
        ctx.font = `500 54px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub.toUpperCase(), width / 2, midY + 104);

        drawEditorialMark(ctx, width / 2, 1340, 148, secondary);

        ctx.fillStyle = "rgba(255,255,255,0.72)";
        ctx.font = `500 44px "IBM Plex Mono", monospace`;
        ctx.fillText(`NET ${wt.toUpperCase()}`, width / 2, 1690);
      } else {
        // Heritage framed craft layout
        ctx.fillStyle = "#fcfbf7";
        ctx.fillRect(0, 0, width, height);
        addPaperGrain(ctx, width, height, 0.02);

        ctx.fillStyle = primary;
        ctx.fillRect(0, 0, width, 240);
        ctx.fillStyle = secondary;
        ctx.fillRect(0, 240, width, 16);

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = primaryInk;
        ctx.font = `700 38px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("ARTISAN HERITAGE  ·  SMALL BATCH", width / 2, 120);

        ctx.strokeStyle = primary;
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 4;
        ctx.strokeRect(84, 340, width - 168, height - 420);
        ctx.globalAlpha = 1;

        ctx.fillStyle = "#0e1117";
        const brandSize = lines.length > 1 ? 136 : lines[0].length > 9 ? 142 : 172;
        ctx.font = `700 ${brandSize}px Georgia, serif`;
        lines.forEach((ln, idx) => {
          ctx.fillText(ln, width / 2, 540 + idx * (brandSize * 1.04));
        });

        const midY = 540 + lines.length * (brandSize * 1.04) + 18;
        ctx.fillStyle = secondary;
        ctx.fillRect(width / 2 - 220, midY, 180, 5);
        ctx.fillRect(width / 2 + 40, midY, 180, 5);
        ctx.save();
        ctx.translate(width / 2, midY + 2);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-13, -13, 26, 26);
        ctx.restore();

        ctx.fillStyle = primary;
        ctx.font = `700 62px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(sub.toUpperCase(), width / 2, midY + 106);

        ctx.save();
        ctx.translate(width / 2, 1230);
        ctx.fillStyle = primary;
        ctx.beginPath();
        ctx.arc(0, 0, 168, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, 146, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = primaryInk;
        ctx.font = `700 38px "IBM Plex Mono", monospace`;
        ctx.fillText("EST. 2026", 0, -14);
        ctx.font = `600 28px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("100% PURE", 0, 38);
        ctx.restore();

        ctx.strokeStyle = "#181c24";
        ctx.globalAlpha = 0.22;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(148, 1590);
        ctx.lineTo(width - 148, 1590);
        ctx.stroke();
        ctx.globalAlpha = 1;

        ctx.textAlign = "left";
        ctx.fillStyle = "#0e1117";
        ctx.font = `700 66px "IBM Plex Mono", monospace`;
        ctx.fillText(`NET WT. ${wt}`, 152, 1700);

        const vegX = width - 246;
        const vegY = 1658;
        ctx.strokeStyle = "#15803d";
        ctx.lineWidth = 8;
        ctx.strokeRect(vegX, vegY, 84, 84);
        ctx.fillStyle = "#15803d";
        ctx.beginPath();
        ctx.arc(vegX + 42, vegY + 42, 23, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawExtraRowsOverlay(ctx, width, height, opts, true);

    if (opts.showSafeZones) {
      drawSafeZoneOverlay(ctx, width, height, true);
    }
  }

  return configureSharpTexture(
    compositeDedicatedLogoBand(canvas, opts, true),
    opts.maxAnisotropy
  );
}

function drawExtraRowsOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: LabelOptions,
  isPortrait: boolean,
) {
  const rows = (opts.extraRows ?? []).map((r) => r.trim()).filter(Boolean).slice(0, 6);
  if (rows.length === 0) return;

  const langMeta = getLangMeta(opts.labelLang);
  const fontSize = isPortrait ? 34 : 26;
  const lineGap = isPortrait ? 58 : 44;
  const padX = isPortrait ? 34 : 24;
  const boxH = isPortrait ? 48 : 36;
  const maxW = width * 0.84;

  // Stack extra rows neatly above the bottom margin / seal area
  const bottomY = isPortrait ? height - 135 : height - 76;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 ${fontSize}px ${langMeta.fontFamily}`;

  rows.forEach((rowText, idx) => {
    const revIdx = rows.length - 1 - idx;
    const cy = bottomY - revIdx * lineGap;
    const tw = Math.min(maxW - padX * 2, ctx.measureText(rowText).width);
    const pw = tw + padX * 2;
    ctx.fillStyle = opts.darkTheme ? "rgba(255,255,255,0.16)" : "rgba(20,18,16,0.78)";
    drawRoundedRect(ctx, width / 2 - pw / 2, cy - boxH / 2, pw, boxH, boxH / 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(rowText, width / 2, cy + 1, maxW - padX * 2);
  });
  ctx.restore();
}

function drawSafeZoneOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  isPouch: boolean
) {
  ctx.save();
  const bleedPad = Math.round(width * 0.03);
  ctx.strokeStyle = "rgba(220, 38, 38, 0.94)";
  ctx.lineWidth = 6;
  ctx.setLineDash([22, 14]);
  ctx.strokeRect(bleedPad, bleedPad, width - bleedPad * 2, height - bleedPad * 2);

  const safePad = Math.round(width * 0.075);
  ctx.strokeStyle = "rgba(2, 132, 199, 0.95)";
  ctx.lineWidth = 6;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(safePad, safePad, width - safePad * 2, height - safePad * 2);

  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
  ctx.fillRect(safePad + 16, safePad + 16, Math.min(560, width - safePad * 2 - 32), 58);
  ctx.fillStyle = "#38bdf8";
  ctx.font = `700 ${Math.round(Math.min(width, height) * 0.028)}px monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("SAFE AREA · BLEED 3 mm", safePad + 34, safePad + 45);

  if (isPouch) {
    const foldY = Math.round(height * 0.9);
    ctx.fillStyle = "rgba(220, 38, 38, 0.18)";
    ctx.fillRect(0, foldY, width, height - foldY);
    ctx.strokeStyle = "rgba(220, 38, 38, 0.9)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, foldY);
    ctx.lineTo(width, foldY);
    ctx.stroke();

    ctx.fillStyle = "#991b1b";
    ctx.font = `700 32px monospace`;
    ctx.textAlign = "center";
    ctx.fillText("GUSSET / SEAL ZONE — KEEP TEXT ABOVE", width / 2, foldY + 68);
  }
  ctx.restore();
}

export function createBackPanelTexture(opts: BackTextureOptions): THREE.CanvasTexture {
  const width = opts.isLandscape ? 1600 : 1536;
  const height = opts.isLandscape ? 800 : 1920;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const mode = opts.backMode || (opts.uploadedBackImage ? "custom" : "auto");

    if (opts.uploadedBackImage && mode === "custom") {
      drawArtworkFitted(
        ctx,
        opts.uploadedBackImage,
        width,
        height,
        opts.fitMode || "cover",
        opts.artScale ?? 1,
        opts.accentHex
      );
      if (opts.showSafeZones) drawSafeZoneOverlay(ctx, width, height, false);
      return configureSharpTexture(canvas, opts.maxAnisotropy);
    }

    if (mode === "mirror" && opts.uploadedFrontImage) {
      drawArtworkFitted(
        ctx,
        opts.uploadedFrontImage,
        width,
        height,
        opts.fitMode || "cover",
        opts.artScale ?? 1,
        opts.accentHex
      );
      const stripH = opts.isLandscape ? 136 : 260;
      ctx.fillStyle = "rgba(255,255,255,0.95)";
      ctx.fillRect(0, height - stripH, width, stripH);
      drawBarcode(
        ctx,
        Math.round(width * 0.08),
        height - stripH + Math.round(stripH * 0.2),
        Math.round(width * 0.34),
        Math.round(stripH * 0.56),
        "#0e1117"
      );
      ctx.fillStyle = "#0e1117";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${opts.isLandscape ? 28 : 42}px monospace`;
      ctx.fillText(
        `NET ${opts.weightText || "100 g"} · MADE IN INDIA`,
        width - Math.round(width * 0.08),
        height - stripH / 2
      );
      if (opts.showSafeZones) drawSafeZoneOverlay(ctx, width, height, false);
      return configureSharpTexture(canvas, opts.maxAnisotropy);
    }

    const useMatchedColorBack = !opts.isLandscape && pickContrastInk(opts.accentHex) === "#ffffff";
    const isSunlitCoffeeBack = !opts.isLandscape && opts.secondaryHex === "#ff5a36";
    const isDarkBack = opts.designStyle === "luxe" || useMatchedColorBack;
    const bgHex = isSunlitCoffeeBack
      ? "#f8f3e8"
      : opts.designStyle === "luxe"
        ? "#131211"
        : useMatchedColorBack
          ? opts.accentHex
          : "#fbfaf7";
    const goldHex = opts.secondaryHex || "#f5b856";
    const ink = isDarkBack ? "#ffffff" : "#1b140e";
    const mutedInk = isDarkBack ? "rgba(255,255,255,0.84)" : "#3a3128";
    const borderInk = isSunlitCoffeeBack ? "#007f5f" : isDarkBack ? `${goldHex}aa` : "#0f172a";
    const rowLineInk = isDarkBack ? "rgba(255,255,255,0.2)" : "rgba(27,20,14,0.16)";
    const bandHex = isSunlitCoffeeBack ? "#007f5f" : isDarkBack ? goldHex : opts.accentHex;

    const copy = getBackPanelCopy(opts.industryLabel || "food");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, width, height);
    addPaperGrain(ctx, width, height, 0.018);

    if (opts.isLandscape) {
      ctx.fillStyle = bandHex;
      ctx.fillRect(0, 0, width, 40);

      ctx.fillStyle = ink;
      ctx.textAlign = "left";
      ctx.font = `600 44px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(copy.heading, 78, 128);

      ctx.fillStyle = mutedInk;
      ctx.font = `500 26px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(copy.line1, 78, 184);
      ctx.fillText(copy.line2, 78, 224);

      ctx.strokeStyle = borderInk;
      ctx.lineWidth = 3;
      ctx.strokeRect(78, 276, 820, 396);
      ctx.fillStyle = ink;
      ctx.font = `700 28px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(copy.tableTitle, 112, 330);

      copy.rows.forEach(([k, v], i) => {
        const y = 408 + i * 70;
        ctx.strokeStyle = rowLineInk;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(112, y - 34);
        ctx.lineTo(864, y - 34);
        ctx.stroke();

        ctx.textAlign = "left";
        ctx.fillStyle = mutedInk;
        ctx.font = `600 28px monospace`;
        ctx.fillText(k, 112, y);
        ctx.textAlign = "right";
        ctx.fillStyle = ink;
        ctx.fillText(v, 864, y);
      });

      ctx.textAlign = "left";
      ctx.fillStyle = ink;
      ctx.font = `600 30px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText((opts.brandName || "BRAND").toUpperCase().slice(0, 18), 960, 130);

      ctx.fillStyle = mutedInk;
      ctx.font = `600 25px monospace`;
      ctx.fillText(`NET WT: ${opts.weightText || "100 g"}`, 960, 298);
      ctx.fillText("BATCH:  [CLIENT PRINT]", 960, 344);
      ctx.fillText("MFG/EXP:[MM / YYYY]", 960, 390);
      ctx.fillText(copy.licenseLabel.replace(/\s+/g, " "), 960, 436);

      if (isDarkBack) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(948, 480, 544, 176);
      }
      drawBarcode(ctx, 960, 494, 520, 148, "#0f172a");
      ctx.textAlign = "center";
      ctx.fillStyle = ink;
      ctx.font = `600 26px monospace`;
      ctx.fillText("8 901234 567890", 960 + 260, 682);
    } else {
      const isCoffeeBack =
        opts.secondaryHex === "#ff5a36" ||
        /coffee|roast|espresso|arabica|estate|malabar|filter|cold brew|madras|coorg|nilgiri|saffron|volcanic|terracotta/i.test(
          `${opts.brandName || ""} ${opts.subtitle || ""} ${opts.industryLabel || ""}`
        );
      const isSunlitPopBack = !isDarkBack && opts.secondaryHex === "#ff5a36";
      const padX = 128;
      const contentW = width - padX * 2;

      // Matching top color bar
      if (isSunlitPopBack) {
        ctx.fillStyle = "#00664c";
        ctx.fillRect(0, 0, width * 0.6, 28);
        ctx.fillStyle = "#d93e1e";
        ctx.fillRect(width * 0.6, 0, width * 0.25, 28);
        ctx.fillStyle = "#ffb703";
        ctx.fillRect(width * 0.85, 0, width * 0.15, 28);
      } else {
        ctx.fillStyle = bandHex;
        ctx.fillRect(0, 0, width, 18);
      }

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isSunlitPopBack ? "#d93e1e" : bandHex;
      ctx.font = `800 32px "IBM Plex Mono", monospace`;
      ctx.fillText(
        isCoffeeBack ? "ROASTER'S NOTES  ·  BATCH 01" : "PRODUCT DETAILS",
        padX,
        304
      );

      ctx.fillStyle = ink;
      ctx.font = isSunlitPopBack
        ? `900 92px "DM Sans", "Helvetica Neue", Arial, sans-serif`
        : `700 84px "Cormorant Garamond", Georgia, serif`;
      ctx.fillText(
        (opts.brandName || "BRAND").toUpperCase().slice(0, 20),
        padX,
        396,
        contentW
      );

      ctx.fillStyle = rowLineInk;
      ctx.fillRect(padX, 464, contentW, 3);

      if (isCoffeeBack) {
        // High-contrast specialty coffee origin & tasting card
        ctx.fillStyle = mutedInk;
        ctx.font = `500 36px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("100% single-origin Arabica beans, slow-roasted in small", padX, 536);
        ctx.fillText("batches and nitrogen-flushed for peak aroma & crema.", padX, 592);

        // Roast Profile bar
        ctx.fillStyle = isDarkBack ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.05)";
        drawRoundedRect(ctx, padX, 668, contentW, 138, 22);
        ctx.fill();
        ctx.strokeStyle = borderInk;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        ctx.fillStyle = bandHex;
        ctx.font = `700 28px "IBM Plex Mono", monospace`;
        ctx.fillText("ROAST LEVEL", padX + 44, 718);
        ctx.fillStyle = ink;
        ctx.font = `700 36px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText("Medium-Dark Roast  ·  Rich Body", padX + 44, 766);

        for (let d = 0; d < 5; d++) {
          ctx.beginPath();
          ctx.arc(width - padX - 240 + d * 48, 738, 15, 0, Math.PI * 2);
          ctx.fillStyle = d < 4 ? bandHex : rowLineInk;
          ctx.fill();
        }

        // 3 Crisp Brew Guide Cards
        ctx.fillStyle = bandHex;
        ctx.font = `700 28px "IBM Plex Mono", monospace`;
        ctx.fillText("HOW TO BREW", padX, 882);

        const brews = [
          { title: "SOUTH INDIAN FILTER", ratio: "2 tbsp : 120 ml", time: "15 min drip" },
          { title: "POUR-OVER V60", ratio: "15 g : 250 ml", time: "92°C · 2:45 min" },
          { title: "FRENCH PRESS", ratio: "18 g : 300 ml", time: "93°C · 4 min" },
        ];
        const cardGap = 28;
        const cardW = (contentW - cardGap * 2) / 3;
        brews.forEach((b, idx) => {
          const cxCard = padX + idx * (cardW + cardGap);
          ctx.fillStyle = isDarkBack ? "rgba(255,255,255,0.08)" : "#ffffff";
          drawRoundedRect(ctx, cxCard, 924, cardW, 204, 20);
          ctx.fill();
          ctx.strokeStyle = rowLineInk;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = bandHex;
          ctx.font = `700 23px "IBM Plex Mono", monospace`;
          ctx.fillText(b.title, cxCard + 28, 978, cardW - 56);
          ctx.fillStyle = ink;
          ctx.font = `700 34px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
          ctx.fillText(b.ratio, cxCard + 28, 1038, cardW - 56);
          ctx.fillStyle = mutedInk;
          ctx.font = `500 26px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
          ctx.fillText(b.time, cxCard + 28, 1088, cardW - 56);
        });

        // Key Specs grid (no generic 364 kcal food macros!)
        const specs: [string, string][] = [
          ["ORIGIN", "Chikmagalur, Karnataka"],
          ["ELEVATION", "1,450 m ASL · Washed"],
          ["INGREDIENTS", "100% Roasted Arabica Coffee"],
          ["STORAGE", "Keep sealed, cool & dry"],
        ];
        specs.forEach(([k, v], i) => {
          const y = 1212 + i * 74;
          ctx.fillStyle = bandHex;
          ctx.font = `700 26px "IBM Plex Mono", monospace`;
          ctx.textAlign = "left";
          ctx.fillText(k, padX, y);
          ctx.fillStyle = ink;
          ctx.font = `600 32px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
          ctx.textAlign = "right";
          ctx.fillText(v, width - padX, y);
          ctx.fillStyle = rowLineInk;
          ctx.fillRect(padX, y + 34, contentW, 2);
        });
      } else {
        ctx.fillStyle = ink;
        ctx.font = `700 54px "Cormorant Garamond", Georgia, serif`;
        ctx.fillText(copy.heading, padX, 540);
        ctx.fillStyle = mutedInk;
        ctx.font = `500 36px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(copy.line1, padX, 616);
        ctx.fillText(copy.line2, padX, 672);

        ctx.strokeStyle = borderInk;
        ctx.lineWidth = 4;
        ctx.strokeRect(padX, 742, contentW, 470);
        ctx.fillStyle = ink;
        ctx.font = `700 40px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
        ctx.fillText(copy.tableTitle, padX + 46, 818);

        ctx.font = `600 34px monospace`;
        copy.rows.forEach(([k, v], i) => {
          const y = 910 + i * 76;
          ctx.strokeStyle = rowLineInk;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(padX + 46, y - 46);
          ctx.lineTo(width - padX - 46, y - 46);
          ctx.stroke();
          ctx.textAlign = "left";
          ctx.fillStyle = mutedInk;
          ctx.fillText(k, padX + 46, y);
          ctx.textAlign = "right";
          ctx.fillStyle = ink;
          ctx.fillText(v, width - padX - 46, y);
        });
      }

      // Balanced bottom row: crisp barcode directly on sunlit stock (or white card on dark pouches)
      if (isDarkBack) {
        ctx.fillStyle = "#ffffff";
        drawRoundedRect(ctx, padX, 1456, 600, 232, 18);
        ctx.fill();
      }
      drawBarcode(ctx, padX + (isDarkBack ? 36 : 0), 1484, 528, 140, "#1b140e");
      ctx.textAlign = "center";
      ctx.fillStyle = "#1b140e";
      ctx.font = `700 32px monospace`;
      ctx.fillText("8 906123 450251", padX + (isDarkBack ? 300 : 264), 1658);

      const cleanBackWt = (opts.weightText || "250g").replace(/\s*G$/i, "g").replace(/\s*ML$/i, "ml");
      ctx.textAlign = "right";
      ctx.fillStyle = ink;
      ctx.font = `800 44px "DM Sans", "Helvetica Neue", Arial, sans-serif`;
      ctx.fillText(`NET ${cleanBackWt}`, width - padX, 1502);
      ctx.fillStyle = mutedInk;
      ctx.font = `700 28px "IBM Plex Mono", monospace`;
      ctx.fillText("BEST BEFORE: 6 MO FROM ROAST", width - padX, 1556);
      ctx.fillText("FSSAI: YOUR LICENSE NO.", width - padX, 1606);
      ctx.fillText("ROASTED & PACKED IN INDIA", width - padX, 1656);
    }

    if (opts.showSafeZones) {
      drawSafeZoneOverlay(ctx, width, height, false);
    }
  }

  return configureSharpTexture(canvas, opts.maxAnisotropy);
}

function drawBarcode(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  targetW: number,
  barH: number,
  barColor = "#0e1117"
) {
  const pattern = [4, 2, 6, 3, 2, 5, 4, 2, 8, 3, 2, 6, 4, 3, 2, 7, 3, 2, 5, 4, 2, 6, 2, 4, 5, 2, 7, 3];
  const totalUnits = pattern.reduce((a, b) => a + b, 0);
  const unit = targetW / totalUnits;
  let cursor = bx;
  ctx.fillStyle = barColor;
  pattern.forEach((w, idx) => {
    if (idx % 2 === 0) {
      ctx.fillRect(cursor, by, w * unit, barH);
    }
    cursor += w * unit;
  });
}

export function createPouchBackTexture(
  accentHex: string,
  maxAnisotropy: number,
  uploadedBackImage?: HTMLImageElement | null
): THREE.CanvasTexture {
  return createBackPanelTexture({
    accentHex,
    maxAnisotropy,
    uploadedBackImage,
    backMode: uploadedBackImage ? "custom" : "auto",
  });
}

export function createCrimpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = "#b8b8b8";
    for (let x = 0; x < size; x += 12) {
      ctx.fillRect(x, 0, 4, size);
    }
    ctx.fillStyle = "#4c4c4c";
    for (let y = 0; y < size; y += 24) {
      ctx.fillRect(0, y, size, 3);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 2);
  texture.anisotropy = Math.max(4, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.04,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, "rgba(24, 21, 18, 0.32)");
    grad.addColorStop(0.4, "rgba(24, 21, 18, 0.12)");
    grad.addColorStop(1, "rgba(24, 21, 18, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createWoodLidTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#6b4c35";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 140; i++) {
      const y = (i / 140) * size;
      const alpha = 0.04 + ((i * 19) % 10) * 0.008;
      ctx.strokeStyle =
        i % 2 === 0
          ? `rgba(38,24,14,${alpha})`
          : `rgba(148,110,78,${alpha})`;
      ctx.lineWidth = 2 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 64) {
        ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 0.4) * 3.5);
      }
      ctx.stroke();
    }
  }

  return configureSharpTexture(canvas, maxAnisotropy);
}

/**
 * Generates a fine tactile cotton-paper / matte-film micro-bump map so light rolls
 * realistically across printed surfaces instead of looking like flat computer plastic.
 */
export function createPaperMicroBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const imgData = ctx.createImageData(size, size);
    const data = imgData.data;
    for (let i = 0; i < size * size; i++) {
      // Deterministic lightweight grain hash
      const x = i % size;
      const y = (i / size) | 0;
      const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const v = Math.floor(112 + (n - Math.floor(n)) * 32);
      const o = i * 4;
      data[o] = v;
      data[o + 1] = v;
      data[o + 2] = v;
      data[o + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.max(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

