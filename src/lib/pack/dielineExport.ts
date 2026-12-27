/**
 * Client-side vector converters from WingsForShare parametric SVG dielines
 * into industry-standard AutoCAD .DXF (R12) and vector print-ready .PDF (1.4).
 * Zero external dependencies — runs instantaneously in the browser.
 */

interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  fold: boolean;
}

interface TextItem {
  x: number;
  y: number;
  text: string;
  size: number;
}

interface ParsedDieline {
  vbX: number;
  vbY: number;
  vbW: number;
  vbH: number;
  segs: Seg[];
  texts: TextItem[];
}

function unescXml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function attr(tag: string, name: string): string | null {
  const m = tag.match(new RegExp(`\\b${name}="([^"]*)"`));
  return m ? m[1] : null;
}

/** Parse our generated SVG string into clean millimeter line segments + labels. */
function parseDielineSvg(svg: string): ParsedDieline {
  const vbMatch = svg.match(/viewBox="([^"]+)"/);
  const vb = vbMatch
    ? vbMatch[1].trim().split(/[\s,]+/).map(Number)
    : [0, 0, 300, 300];
  const [vbX = 0, vbY = 0, vbW = 300, vbH = 300] = vb;

  const segs: Seg[] = [];
  const texts: TextItem[] = [];

  // <line x1 y1 x2 y2 stroke-dasharray? />
  const lineTags = svg.match(/<line\b[^>]*\/?>/g) ?? [];
  for (const t of lineTags) {
    const x1 = Number(attr(t, "x1"));
    const y1 = Number(attr(t, "y1"));
    const x2 = Number(attr(t, "x2"));
    const y2 = Number(attr(t, "y2"));
    if ([x1, y1, x2, y2].every(Number.isFinite)) {
      const fold = t.includes("stroke-dasharray") || (attr(t, "stroke") ?? "").toLowerCase() === "#e85a2a";
      segs.push({ x1, y1, x2, y2, fold });
    }
  }

  // <rect x y width height rx? />
  const rectTags = svg.match(/<rect\b[^>]*\/?>/g) ?? [];
  for (const t of rectTags) {
    // Skip solid background fill rects without stroke
    const stroke = attr(t, "stroke");
    if (!stroke || stroke === "none") continue;
    const x = Number(attr(t, "x") ?? 0);
    const y = Number(attr(t, "y") ?? 0);
    const w = Number(attr(t, "width"));
    const h = Number(attr(t, "height"));
    if ([x, y, w, h].every(Number.isFinite) && w > 0 && h > 0) {
      const fold = t.includes("stroke-dasharray") || stroke.toLowerCase() === "#e85a2a";
      segs.push({ x1: x, y1: y, x2: x + w, y2: y, fold });
      segs.push({ x1: x + w, y1: y, x2: x + w, y2: y + h, fold });
      segs.push({ x1: x + w, y1: y + h, x2: x, y2: y + h, fold });
      segs.push({ x1: x, y1: y + h, x2: x, y2: y, fold });
    }
  }

  // <path d="M x y L x y ... Z" />
  const pathTags = svg.match(/<path\b[^>]*\/?>/g) ?? [];
  for (const t of pathTags) {
    const d = attr(t, "d");
    if (!d) continue;
    const stroke = (attr(t, "stroke") ?? "").toLowerCase();
    const fold = t.includes("stroke-dasharray") || stroke === "#e85a2a";
    const tokens = d.match(/[MLZmlz]|-?\d+(?:\.\d+)?/g) ?? [];
    let i = 0;
    let cmd = "";
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    while (i < tokens.length) {
      const tok = tokens[i];
      if (/^[MLZmlz]$/.test(tok)) {
        cmd = tok;
        i++;
        if (cmd === "Z" || cmd === "z") {
          if (Math.hypot(sx - cx, sy - cy) > 0.01) {
            segs.push({ x1: cx, y1: cy, x2: sx, y2: sy, fold });
          }
          cx = sx;
          cy = sy;
        }
        continue;
      }
      if ((cmd === "M" || cmd === "L") && i + 1 < tokens.length) {
        const nx = Number(tokens[i]);
        const ny = Number(tokens[i + 1]);
        i += 2;
        if (cmd === "M") {
          cx = nx;
          cy = ny;
          sx = nx;
          sy = ny;
          cmd = "L";
        } else {
          segs.push({ x1: cx, y1: cy, x2: nx, y2: ny, fold });
          cx = nx;
          cy = ny;
        }
      } else {
        i++;
      }
    }
  }

  // <text x y font-size>...</text>
  const textRegex = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
  let tm: RegExpExecArray | null;
  while ((tm = textRegex.exec(svg)) !== null) {
    const x = Number(attr(tm[1], "x") ?? 0);
    const y = Number(attr(tm[1], "y") ?? 0);
    const size = Number(attr(tm[1], "font-size") ?? 3.2);
    const text = unescXml(tm[2].replace(/<[^>]+>/g, "").trim());
    if (text && Number.isFinite(x) && Number.isFinite(y)) {
      texts.push({ x, y, text, size });
    }
  }

  return { vbX, vbY, vbW, vbH, segs, texts };
}

/**
 * Generate AutoCAD R12 ASCII .DXF in millimeters with separate CUT (color 7)
 * and CREASE (color 1, dashed) layers — opens cleanly in AutoCAD, CorelDRAW & Illustrator.
 */
export function buildDielineDxf(svg: string): string {
  const { vbY, vbH, segs, texts } = parseDielineSvg(svg);
  const flipY = (y: number) => vbY + vbH - y; // DXF Y-axis points upward

  const lines: string[] = [
    "0", "SECTION",
    "2", "HEADER",
    "9", "$INSUNITS",
    "70", "4", // 4 = millimeters
    "0", "ENDSEC",
    "0", "SECTION",
    "2", "TABLES",
    "0", "TABLE",
    "2", "LAYER",
    "70", "3",
    "0", "LAYER", "2", "CUT", "70", "0", "62", "7", "6", "CONTINUOUS",
    "0", "LAYER", "2", "CREASE", "70", "0", "62", "1", "6", "DASHED",
    "0", "LAYER", "2", "LABELS", "70", "0", "62", "8", "6", "CONTINUOUS",
    "0", "ENDTAB",
    "0", "ENDSEC",
    "0", "SECTION",
    "2", "ENTITIES",
  ];

  for (const s of segs) {
    lines.push(
      "0", "LINE",
      "8", s.fold ? "CREASE" : "CUT",
      "10", s.x1.toFixed(3),
      "20", flipY(s.y1).toFixed(3),
      "30", "0",
      "11", s.x2.toFixed(3),
      "21", flipY(s.y2).toFixed(3),
      "31", "0",
    );
  }

  for (const t of texts) {
    const clean = t.text.replace(/[^\x20-\x7E]/g, " ");
    lines.push(
      "0", "TEXT",
      "8", "LABELS",
      "10", t.x.toFixed(3),
      "20", flipY(t.y).toFixed(3),
      "30", "0",
      "40", Math.max(2, t.size).toFixed(2),
      "1", clean,
    );
  }

  lines.push("0", "ENDSEC", "0", "EOF");
  return lines.join("\r\n") + "\r\n";
}

function pdfEsc(s: string): string {
  return s
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/**
 * Generate a 1:1 true-scale vector print-ready PDF 1.4 in millimeters (converted to PDF pt).
 * Solid black = CUT, dashed orange = CREASE. Zero external dependencies.
 */
export function buildDielinePdf(svg: string, title = "WingsForShare 1:1 Dieline"): Blob {
  const MM_TO_PT = 72 / 25.4;
  const { vbX, vbY, vbW, vbH, segs, texts } = parseDielineSvg(svg);
  const padMm = 14;
  const footerMm = 10;
  const pageWpt = (vbW + padMm * 2) * MM_TO_PT;
  const pageHpt = (vbH + padMm * 2 + footerMm) * MM_TO_PT;

  const tx = (x: number) => ((x - vbX + padMm) * MM_TO_PT).toFixed(2);
  const ty = (y: number) => ((vbH - (y - vbY) + padMm + footerMm) * MM_TO_PT).toFixed(2);

  const ops: string[] = [];
  // White page background
  ops.push("1 1 1 rg");
  ops.push(`0 0 ${pageWpt.toFixed(2)} ${pageHpt.toFixed(2)} re f`);

  // CUT lines (solid dark)
  ops.push("0.08 0.07 0.06 RG 0.8 w [] 0 d");
  for (const s of segs) {
    if (!s.fold) ops.push(`${tx(s.x1)} ${ty(s.y1)} m ${tx(s.x2)} ${ty(s.y2)} l S`);
  }

  // CREASE / FOLD lines (dashed orange)
  ops.push("0.91 0.35 0.16 RG 0.65 w [5 3] 0 d");
  for (const s of segs) {
    if (s.fold) ops.push(`${tx(s.x1)} ${ty(s.y1)} m ${tx(s.x2)} ${ty(s.y2)} l S`);
  }

  // Reset dash + draw labels
  ops.push("[] 0 d 0.25 0.23 0.21 rg");
  for (const t of texts) {
    const fsize = Math.max(6, Math.min(18, t.size * MM_TO_PT * 0.9)).toFixed(1);
    ops.push(`BT /F1 ${fsize} Tf ${tx(t.x)} ${ty(t.y)} Td (${pdfEsc(t.text)}) Tj ET`);
  }

  // Title footer block (1:1 mm scale legend)
  ops.push("0.1 0.1 0.1 rg");
  ops.push(
    `BT /F1 8 Tf ${(padMm * MM_TO_PT).toFixed(2)} ${(5 * MM_TO_PT).toFixed(2)} Td (${pdfEsc(
      `${title}  |  1:1 Scale (${vbW.toFixed(0)} x ${vbH.toFixed(0)} mm)  |  Solid Black = CUT  |  Dashed Orange = CREASE  |  wingsforshare.com`,
    )}) Tj ET`,
  );

  const streamContent = ops.join("\n") + "\n";

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWpt.toFixed(2)} ${pageHpt.toFixed(2)}] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`,
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    `5 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

  return new Blob([pdf], { type: "application/pdf" });
}
