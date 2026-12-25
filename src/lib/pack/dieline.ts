import { getTemplateMeta, type TemplateId } from "./industryCatalog";

export interface DielineDims {
  widthMm: number;
  heightMm: number;
  depthMm: number;
}

export interface DielineOptions {
  brandName?: string;
  subtitle?: string;
  /** Optional front artwork data URL to preview inside the print panel. */
  frontArtworkDataUrl?: string | null;
}

export interface DielineMeta {
  flatWidthMm: number;
  flatHeightMm: number;
  panelSummary: string;
}

const CUT = "#14110f";
const FOLD = "#e85a2a";
const INK = "#4b463f";

type Pt = [number, number];

function escXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function poly(points: Pt[]): string {
  return (
    points
      .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
      .join(" ") + " Z"
  );
}

function line(x1: number, y1: number, x2: number, y2: number, fold = true): string {
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${
    fold ? FOLD : CUT
  }" stroke-width="${fold ? 0.5 : 0.6}" ${fold ? 'stroke-dasharray="2.4 1.6"' : ""} />`;
}

function label(x: number, y: number, text: string, size = 3.2, opacity = 0.75): string {
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Helvetica, Arial, sans-serif" font-size="${size}" fill="${INK}" fill-opacity="${opacity}" text-anchor="middle">${escXml(text)}</text>`;
}

/* ------------------------------------------------------------------ */
/* Tuck-end carton: glue | side | front | side, with lid + tuck flaps */
/* ------------------------------------------------------------------ */
function boxDieline(w: number, h: number, d: number) {
  const glue = 15;
  const tuck = Math.max(12, Math.min(22, h * 0.09));
  const dust = Math.max(10, Math.min(d * 0.45, 26));

  const x0 = 0;
  const x1 = glue;
  const x2 = glue + d;
  const x3 = glue + d + w;
  const x4 = glue + 2 * d + w;

  const yTuck = 0;
  const yLid = tuck;
  const yBody = tuck + d;
  const yBodyEnd = yBody + h;
  const yBotLid = yBodyEnd + d;
  const yBotTuck = yBotLid + tuck;

  const outline: Pt[] = [
    [x2, yTuck],
    [x3, yTuck],
    [x3, yBody],
    [x3, yBody - dust],
    [x4, yBody - dust],
    [x4, yBody],
    [x4, yBodyEnd],
    [x4, yBodyEnd + dust],
    [x3, yBodyEnd + dust],
    [x3, yBodyEnd],
    [x3, yBotLid],
    [x3, yBotTuck],
    [x2, yBotTuck],
    [x2, yBotLid],
    [x2, yBodyEnd],
    [x2, yBodyEnd + dust],
    [x1, yBodyEnd + dust],
    [x1, yBodyEnd],
    [x0, yBodyEnd],
    [x0, yBody],
    [x1, yBody],
    [x1, yBody - dust],
    [x2, yBody - dust],
    [x2, yBody],
  ];

  const folds = [
    // body verticals
    line(x1, yBody, x1, yBodyEnd),
    line(x2, yBody, x2, yBodyEnd),
    line(x3, yBody, x3, yBodyEnd),
    // body horizontals
    line(x1, yBody, x3, yBody),
    line(x1, yBodyEnd, x3, yBodyEnd),
    // lid / tuck creases
    line(x2, yLid, x3, yLid),
    line(x2, yBotLid, x3, yBotLid),
  ].join("");

  const labels = [
    label((x2 + x3) / 2, yBody + h / 2 - 4, "FRONT", 6, 0.6),
    label(x1 + d / 2, yBody + h / 2, "SIDE", 3.4),
    label(x3 + d / 2, yBody + h / 2, "SIDE", 3.4),
    label(glue / 2, yBody + h / 2, "GLUE", 2.6, 0.55),
    label((x2 + x3) / 2, yLid + d / 2 + 1, "LID / TOP", 3.4),
    label((x2 + x3) / 2, yBodyEnd + d / 2 + 1, "LID / BASE", 3.4),
    label((x2 + x3) / 2, yBodyEnd + d + tuck / 2 + 1, "TUCK", 3),
    label((x2 + x3) / 2, yTuck + tuck / 2 + 1, "TUCK", 3),
  ].join("");

  return {
    width: x4,
    height: yBotTuck,
    body:
      `<path d="${poly(outline)}" fill="#ffffff" stroke="${CUT}" stroke-width="0.7" stroke-linejoin="round" />` +
      folds +
      labels,
  };
}

/* ------------------------------------------------------------------ */
/* Stand-up pouch front panel                                          */
/* ------------------------------------------------------------------ */
function pouchDieline(w: number, h: number, d: number) {
  const r = Math.max(10, Math.min(20, w * 0.09));
  const topSeal = h * 0.1;
  const zip = h * 0.14;
  const gusset = h * 0.9;
  const sideSeal = w * 0.05;

  const body =
    `<rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="#ffffff" stroke="${CUT}" stroke-width="0.7" />` +
    line(0, topSeal, w, topSeal) +
    line(sideSeal, topSeal, sideSeal, gusset) +
    line(w - sideSeal, topSeal, w - sideSeal, gusset) +
    line(sideSeal, zip, w - sideSeal, zip) +
    line(sideSeal, gusset, w - sideSeal, gusset) +
    label(w / 2, topSeal / 2 + 1.2, "TOP SEAL", 2.8) +
    label(w / 2, zip - 1.6, "ZIPPER / TEAR LINE", 2.4, 0.7) +
    label(w / 2, h * 0.52, "FRONT — PRINT AREA", 5, 0.55) +
    label(w / 2, h - 6.5, "BOTTOM GUSSET", 2.8, 0.7) +
    label(w / 2, h - 2.4, `${w} × ${h} mm · gusset ${d} mm`, 2.4, 0.5);

  return { width: w, height: h, body };
}

/* ------------------------------------------------------------------ */
/* Wrap label around a cylinder / jar / bottle (circumference × height)*/
/* ------------------------------------------------------------------ */
function wrapDieline(w: number, h: number, d: number) {
  const circ = Math.round(Math.PI * d);
  const seam = 8;
  const total = circ + seam;

  const body =
    `<rect x="0" y="0" width="${total}" height="${h}" fill="#ffffff" stroke="${CUT}" stroke-width="0.7" />` +
    line(seam, 0, seam, h) +
    line(seam + circ, 0, seam + circ, h) +
    line(0, h * 0.13, total, h * 0.13) +
    line(0, h * 0.87, total, h * 0.87) +
    label(total / 2, h * 0.48, "WRAP LABEL", 5.5, 0.55) +
    label(total / 2, h * 0.48 + 6, `circumference ${circ} mm × height ${h} mm`, 2.6, 0.6) +
    label(seam / 2, h / 2, "SEAM", 2.2, 0.55) +
    label(total / 2, h * 0.13 - 1.4, "TOP SAFE MARGIN", 2.2, 0.55) +
    label(total / 2, h * 0.87 + 3.4, "BOTTOM SAFE MARGIN", 2.2, 0.55);

  return { width: total, height: h, body };
}

/* ------------------------------------------------------------------ */
/* Hexagonal box: six side panels + glue flap                          */
/* ------------------------------------------------------------------ */
function hexDieline(w: number, h: number, d: number) {
  const side = Math.max(18, Math.round((Math.PI * d) / 6));
  const glue = 12;
  const total = side * 6 + glue;

  let body = `<rect x="0" y="0" width="${total}" height="${h}" fill="#ffffff" stroke="${CUT}" stroke-width="0.7" />`;
  for (let i = 1; i < 6; i++) body += line(side * i, 0, side * i, h);
  body += line(side * 6, 0, side * 6, h);
  for (let i = 0; i < 6; i++) body += label(side * i + side / 2, h / 2, `PANEL ${i + 1}`, 2.8, 0.6);
  body += label(side * 6 + glue / 2, h / 2, "GLUE", 2.2, 0.55);
  body += label(total / 2, h - 4, `side ${side} mm · height ${h} mm`, 2.4, 0.5);

  return { width: total, height: h, body };
}

/* ------------------------------------------------------------------ */
/* Paper / carry bag: front | gusset | back | gusset                   */
/* ------------------------------------------------------------------ */
function bagDieline(w: number, h: number, d: number) {
  const total = 2 * w + 2 * d;
  const hem = 20;

  const body =
    `<rect x="0" y="0" width="${total}" height="${h}" fill="#ffffff" stroke="${CUT}" stroke-width="0.7" />` +
    line(w, 0, w, h) +
    line(w + d, 0, w + d, h) +
    line(2 * w + d, 0, 2 * w + d, h) +
    line(0, hem, total, hem) +
    label(w / 2, h / 2, "FRONT", 5, 0.55) +
    label(w + d / 2, h / 2, "GUSSET", 3, 0.55) +
    label(w + d + w / 2, h / 2, "BACK", 5, 0.55) +
    label(2 * w + d + d / 2, h / 2, "GUSSET", 3, 0.55) +
    label(total / 2, hem / 2 + 1, "TOP HEM / FOLD", 2.6, 0.6);

  return { width: total, height: h, body };
}

export function getDielineMeta(templateId: TemplateId, dims: DielineDims): DielineMeta {
  const meta = getTemplateMeta(templateId);
  const w = Math.max(20, Math.round(dims.widthMm));
  const h = Math.max(20, Math.round(dims.heightMm));
  const d = Math.max(10, Math.round(dims.depthMm));
  switch (meta.dielineKind) {
    case "pouch":
      return {
        flatWidthMm: w,
        flatHeightMm: h,
        panelSummary: `Front ${w} × ${h} mm · Gusset ${d} mm`,
      };
    case "wrap": {
      const circ = Math.round(Math.PI * d);
      return {
        flatWidthMm: circ + 8,
        flatHeightMm: h,
        panelSummary: `Wrap ${circ} mm + 8 mm seam × ${h} mm`,
      };
    }
    case "hex": {
      const side = Math.max(18, Math.round((Math.PI * d) / 6));
      return {
        flatWidthMm: side * 6 + 12,
        flatHeightMm: h,
        panelSummary: `6 × ${side} mm panels + 12 mm glue`,
      };
    }
    case "bag":
      return {
        flatWidthMm: 2 * w + 2 * d,
        flatHeightMm: h,
        panelSummary: `Front/Back ${w} mm · 2 × ${d} mm gussets`,
      };
    case "box":
    case "mailer":
    default: {
      const tuck = Math.max(12, Math.min(22, h * 0.09));
      return {
        flatWidthMm: Math.round(15 + 2 * d + w),
        flatHeightMm: Math.round(2 * tuck + 2 * d + h),
        panelSummary: `Glue + 2×${d} side + ${w} front + flaps`,
      };
    }
  }
}

export function buildDielineSvg(
  templateId: TemplateId,
  dims: DielineDims,
  options?: DielineOptions,
): string {
  const meta = getTemplateMeta(templateId);
  const w = Math.max(20, Math.round(dims.widthMm));
  const h = Math.max(20, Math.round(dims.heightMm));
  const d = Math.max(10, Math.round(dims.depthMm));

  let art: { width: number; height: number; body: string };
  let frontRect: { x: number; y: number; w: number; h: number } | null = null;
  switch (meta.dielineKind) {
    case "pouch":
      art = pouchDieline(w, h, d);
      frontRect = { x: w * 0.05, y: h * 0.14, w: w * 0.9, h: h * 0.76 };
      break;
    case "wrap":
      art = wrapDieline(w, h, d);
      frontRect = { x: 8, y: h * 0.13, w: Math.round(Math.PI * d), h: h * 0.74 };
      break;
    case "hex":
      art = hexDieline(w, h, d);
      break;
    case "bag":
      art = bagDieline(w, h, d);
      frontRect = { x: 0, y: 20, w, h: h - 20 };
      break;
    case "box":
    case "mailer":
    default: {
      art = boxDieline(w, h, d);
      const glue = 15;
      const tuck = Math.max(12, Math.min(22, h * 0.09));
      frontRect = { x: glue + d, y: tuck + d, w, h };
      break;
    }
  }

  const artOverlay =
    options?.frontArtworkDataUrl && frontRect
      ? `<image href="${options.frontArtworkDataUrl}" x="${frontRect.x.toFixed(1)}" y="${frontRect.y.toFixed(1)}" width="${frontRect.w.toFixed(1)}" height="${frontRect.h.toFixed(1)}" preserveAspectRatio="xMidYMid slice" opacity="0.88" />`
      : "";

  const pad = 18;
  const header = 22;
  const footer = 14;
  const pageW = art.width + pad * 2;
  const pageH = art.height + pad * 2 + header + footer;
  const brandSuffix = options?.brandName?.trim()
    ? ` · ${escXml(options.brandName.trim())}`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${pageW}mm" height="${pageH}mm" viewBox="0 0 ${pageW} ${pageH}">
  <rect width="${pageW}" height="${pageH}" fill="#ffffff" />
  <text x="${pad}" y="${pad + 6}" font-family="Helvetica, Arial, sans-serif" font-size="6" font-weight="700" fill="#14110f">${escXml(meta.name)} — dieline${brandSuffix}</text>
  <text x="${pad}" y="${pad + 12.5}" font-family="Helvetica, Arial, sans-serif" font-size="3.2" fill="${INK}">${w} × ${h} × ${d} mm · Flat sheet ${Math.round(art.width)} × ${Math.round(art.height)} mm · WingsForShare 3D Packaging Studio</text>
  <g transform="translate(${pad}, ${pad + header})">
    ${art.body}
    ${artOverlay}
  </g>
  <g transform="translate(${pad}, ${pageH - 8})">
    <line x1="0" y1="-2" x2="7" y2="-2" stroke="${CUT}" stroke-width="0.6" />
    <text x="9" y="0" font-family="Helvetica, Arial, sans-serif" font-size="2.8" fill="${INK}">Cut</text>
    <line x1="22" y1="-2" x2="29" y2="-2" stroke="${FOLD}" stroke-width="0.5" stroke-dasharray="2.4 1.6" />
    <text x="31" y="0" font-family="Helvetica, Arial, sans-serif" font-size="2.8" fill="${INK}">Fold / crease</text>
    <text x="${pageW - pad - 18}" y="0" font-family="Helvetica, Arial, sans-serif" font-size="2.6" fill="${INK}" text-anchor="end">Schematic reference · confirm with your printer</text>
  </g>
</svg>`;
}

export function dielineFileName(templateId: TemplateId, dims: DielineDims): string {
  const meta = getTemplateMeta(templateId);
  const slug = meta.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `${slug}-${Math.round(dims.widthMm)}x${Math.round(dims.heightMm)}x${Math.round(dims.depthMm)}-dieline.svg`;
}
