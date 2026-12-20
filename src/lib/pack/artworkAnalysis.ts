import type { TemplateId } from "./industryCatalog";

export interface ArtworkAnalysis {
  dominantHex: string;
  secondaryHex: string;
  isDarkBackground: boolean;
  aspectRatio: number; // width / height
  suggestedTemplate: TemplateId;
  suggestionReason: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Samples an uploaded artwork/photo on an offscreen canvas to extract its
 * dominant brand color, secondary color, background luminance, and best-fit 3D shape.
 */
export function analyzeArtworkImage(img: HTMLImageElement): ArtworkAnalysis {
  const sampleW = 64;
  const sampleH = 64;
  const canvas = document.createElement("canvas");
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext("2d");

  let dominantHex = "#14532d";
  let secondaryHex = "#d97706";
  let isDarkBackground = false;

  if (ctx) {
    ctx.drawImage(img, 0, 0, sampleW, sampleH);
    const data = ctx.getImageData(0, 0, sampleW, sampleH).data;

    // Bucket quantized RGB colors (step 24) preferring saturated, opaque pixels
    const buckets = new Map<
      string,
      { r: number; g: number; b: number; weight: number; count: number }
    >();
    const allBuckets = new Map<
      string,
      { r: number; g: number; b: number; count: number }
    >();
    let lumSum = 0;
    let opaqueCount = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 180) continue;

      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      lumSum += lum;
      opaqueCount++;

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;

      const key = `${Math.round(r / 28)},${Math.round(g / 28)},${Math.round(b / 28)}`;
      const existingAll = allBuckets.get(key);
      if (existingAll) {
        existingAll.r += r;
        existingAll.g += g;
        existingAll.b += b;
        existingAll.count += 1;
      } else {
        allBuckets.set(key, { r, g, b, count: 1 });
      }

      // Skip pure white/near-white background for brand color pick
      if (lum > 0.93 && sat < 0.12) continue;

      const weight = 0.6 + sat * 3.2;
      const existing = buckets.get(key);
      if (existing) {
        existing.r += r;
        existing.g += g;
        existing.b += b;
        existing.weight += weight;
        existing.count += 1;
      } else {
        buckets.set(key, { r, g, b, weight, count: 1 });
      }
    }

    if (opaqueCount > 0) {
      isDarkBackground = lumSum / opaqueCount < 0.42;
    }

    const sorted = Array.from(buckets.values()).sort((a, b) => b.weight - a.weight);
    if (sorted.length > 0) {
      const top = sorted[0];
      dominantHex = rgbToHex(top.r / top.count, top.g / top.count, top.b / top.count);
      if (sorted.length > 1) {
        // Pick a second bucket reasonably distinct from the first
        const second =
          sorted.find((cand) => {
            const dr = cand.r / cand.count - top.r / top.count;
            const dg = cand.g / cand.count - top.g / top.count;
            const db = cand.b / cand.count - top.b / top.count;
            return Math.hypot(dr, dg, db) > 65;
          }) || sorted[1];
        secondaryHex = rgbToHex(
          second.r / second.count,
          second.g / second.count,
          second.b / second.count
        );
      }
    } else if (allBuckets.size > 0) {
      const fallback = Array.from(allBuckets.values()).sort((a, b) => b.count - a.count)[0];
      dominantHex = rgbToHex(
        fallback.r / fallback.count,
        fallback.g / fallback.count,
        fallback.b / fallback.count
      );
    }
  }

  const aspectRatio = img.width / Math.max(1, img.height);
  let suggestedTemplate: TemplateId = "pouch";
  let suggestionReason = "Balanced label ratio — ideal for Stand-Up Pouch";

  if (aspectRatio >= 1.65) {
    suggestedTemplate = "bar";
    suggestionReason = "Wide horizontal label — fits Chocolate Bar or Gift Box";
  } else if (aspectRatio >= 1.25) {
    suggestedTemplate = "tin";
    suggestionReason = "Landscape wrap — fits Tin/Canister, Jar, or Drink Can";
  } else if (aspectRatio <= 0.56) {
    suggestedTemplate = "tube";
    suggestionReason = "Tall narrow label — fits Toothpaste Tube or Hex Box";
  } else if (aspectRatio <= 0.72) {
    suggestedTemplate = "carton";
    suggestionReason = "Portrait carton ratio — fits Toothpaste/Retail Carton";
  } else if (aspectRatio <= 0.88) {
    suggestedTemplate = "pouch";
    suggestionReason = "Classic 4:5 retail ratio — fits Stand-Up Pouch or Sachet";
  } else {
    suggestedTemplate = "tub";
    suggestionReason = "Square label ratio — fits Protein Tub, Jar, or Carry Bag";
  }

  return {
    dominantHex,
    secondaryHex,
    isDarkBackground,
    aspectRatio,
    suggestedTemplate,
    suggestionReason,
  };
}

/**
 * Generates realistic back-panel copy tailored to each product industry.
 */
export function getBackPanelCopy(category: string): {
  heading: string;
  line1: string;
  line2: string;
  tableTitle: string;
  rows: [string, string][];
  licenseLabel: string;
} {
  const cat = category.toLowerCase();
  if (cat.includes("cosmetic") || cat.includes("skincare")) {
    return {
      heading: "Directions & Ingredients",
      line1: "Apply a small amount evenly on clean skin or brush gently.",
      line2: "For external use only. Avoid direct contact with eyes.",
      tableTitle: "Key Active Formulation",
      rows: [
        ["Botanical Extracts", "Natural Origin"],
        ["Paraben & Sulfate Free", "Verified"],
        ["Skin / pH Balance", "pH 5.5"],
        ["Dermatologically Tested", "Yes"],
      ],
      licenseLabel: "MFG LIC:    [COS / AYU NO.]",
    };
  }
  if (cat.includes("pharma") || cat.includes("supplement")) {
    return {
      heading: "Supplement Information",
      line1: "Recommended usage: 1 serving daily or as directed by expert.",
      line2: "Keep tightly sealed in a cool, dry place below 25°C.",
      tableTitle: "Nutritional Profile (Per Serving)",
      rows: [
        ["Energy", "124 kcal"],
        ["Protein", "24.0 g"],
        ["Carbohydrates", "3.8 g"],
        ["Added Sugar", "0.0 g"],
      ],
      licenseLabel: "FSSAI LIC:  [100XXXXXXXXXX]",
    };
  }
  if (cat.includes("incense") || cat.includes("apparel") || cat.includes("ecommerce")) {
    return {
      heading: "Care & Handling",
      line1: "Handcrafted quality packaging. Keep away from direct moisture.",
      line2: "100% recyclable board & responsible inks used.",
      tableTitle: "Product Specifications",
      rows: [
        ["Material Grade", "300 GSM Board"],
        ["Origin", "Made in India"],
        ["Finish Type", "Premium Print"],
        ["Recyclable", "100% Eco"],
      ],
      licenseLabel: "SUPPORT:    [CARE@BRAND.COM]",
    };
  }
  return {
    heading: "Product Information",
    line1: "Crafted from selected quality ingredients with airtight seal.",
    line2: "Store in a cool, dry place away from direct sunlight.",
    tableTitle: "Nutrition Facts (Per 100 g approx.)",
    rows: [
      ["Energy", "384 kcal"],
      ["Protein", "9.6 g"],
      ["Total Carbohydrates", "62.4 g"],
      ["Total Fat", "10.8 g"],
    ],
    licenseLabel: "FSSAI LIC:  [100XXXXXXXXXX]",
  };
}
