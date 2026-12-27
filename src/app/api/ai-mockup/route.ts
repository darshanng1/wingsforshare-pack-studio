import { NextResponse } from "next/server";
import {
  consumeAiTokenCredit,
  isAdminSecretValid,
  verifyAiOrderToken,
} from "@/lib/pack/aiToken";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_SIZES = new Set(["1024x1024", "1024x1536", "1536x1024"]);

const STYLE_PROMPTS: Record<string, string> = {
  "modern-cream":
    "bright sunlit warm cream matte packaging with crisp bold geometric sans-serif typography, joyful modern flat-vector botanical/ingredient illustration, vibrant coral, emerald and marigold accents, Araku / Blue Bottle / Third Wave flagship aesthetic",
  "kraft-topo":
    "natural unbleached matte kraft paper packaging with subtle blind-embossed botanical leaf border, deep forest-green minimalist emblem plaque, clean crisp modern serif typography, authentic tactile paper grain",
  "navy-copper":
    "deep matte midnight-navy packaging with intricate metallic copper-gold woodcut botanical engraving illustration along the lower half, refined editorial serif typography, luxury specialty boutique feel",
  "emerald-crest":
    "rich matte forest-emerald packaging with arched vintage cream serif headline, bold centered iconic crest/emblem illustration surrounded by delicate leaves, warm artisan heritage aesthetic",
  "bold-pop":
    "vibrant high-saturation supermarket-stopping 2026 D2C packaging with bold color-blocking, juicy dynamic ingredient splash graphic, crisp ultra-legible display typography, bright appetizing commercial pop",
  "clean-minimal":
    "ultra-clean Scandinavian/Japanese apothecary packaging on frosted ivory or muted stone stock, crisp hairline grid, refined typography, understated luxury aesthetic",
};

const SCENE_PROMPTS: Record<string, string> = {
  cafe: "standing on a warm sunlit wooden specialty café table with blurred brick/window daylight, indoor plants and subtle bokeh café interior behind, golden morning shadows, DSLR 85mm f/1.8 lens, editorial product photography",
  marble: "standing on a bright sunlit cream travertine/marble kitchen countertop with soft dappled leaf shadows, clean neutral airy interior bokeh behind, crisp daylight commercial brand photography",
  wood: "resting on a rich dark walnut/espresso studio table with warm directional window light, moody architectural bokeh background, luxury artisan product campaign shot",
  white: "isolated on a seamless pure bright white commercial photography sweep (#FFFFFF) with crisp soft natural contact shadow beneath the base, balanced light-tent highlights, Amazon / Shopify main listing hero packshot",
  kitchen: "styled on a bright sunlit modern Indian/global kitchen counter with subtle relevant natural props (fresh ingredients neatly out of focus beside/behind), ultra-sharp focus on packaging, commercial FMCG advertising photo",
};

function sanitizeField(val: unknown, maxLen: number): string {
  return String(val ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function buildPackagingPrompt(input: {
  mode: "photo" | "flat-label" | "clean-bg";
  productType: string;
  brandName: string;
  subtitle: string;
  notes: string;
  weight: string;
  packShape: string;
  styleId: string;
  sceneId: string;
  hasLogo: boolean;
}): string {
  const styleDesc = STYLE_PROMPTS[input.styleId] || STYLE_PROMPTS["modern-cream"];

  if (input.mode === "clean-bg") {
    return [
      `Clean, flat 2D full-bleed packaging BACKGROUND ARTWORK & BOTANICAL/TEXTURE ILLUSTRATION for "${input.productType}".`,
      `CRITICAL STRICT RULE: ZERO TEXT, ZERO LETTERS, ZERO WORDS, ZERO NUMBERS, ZERO LOGOS, ZERO BRAND NAMES, ZERO BADGES, ZERO LABELS, ZERO MOCKUP BAGS/BOTTLES/JARS/BOXES.`,
      `Keep the center area open, calm, and uncluttered so the designer can overlay their own editable logo, English/Kannada/Hindi/Tamil/Telugu text, barcode, and icons cleanly.`,
      `Style direction: ${styleDesc}.`,
      `Edge-to-edge rich commercial surface texture, natural lighting, tasteful subtle botanical or geometric accents framed toward the corners/edges only. Completely blank of any typography.`,
    ].join(" ");
  }

  if (input.mode === "flat-label") {
    return [
      `Flat 2D straight-on, edge-to-edge, print-ready graphic packaging FRONT LABEL ARTWORK for "${input.productType}".`,
      `STRICTLY FLAT GRAPHIC DESIGN ONLY: NO 3D bag, NO bottle, NO jar, NO box, NO table, NO shadows, NO background room, NO perspective, NO mockup hands, NO creases.`,
      `Exact printed brand name near the upper-center: "${input.brandName}" (spelled accurately and sharply legible).`,
      input.subtitle ? `Product subtitle / variant below brand: "${input.subtitle}".` : "",
      input.notes ? `Clean tasting notes / key claims: "${input.notes}".` : "",
      input.weight ? `Net weight near the bottom: "${input.weight}".` : "",
      input.hasLogo
        ? `Place the provided reference brand logo cleanly and compactly in the upper logo area without stretching.`
        : "",
      `Graphic design direction: ${styleDesc}.`,
      `Full-bleed background filling 100% of the canvas edge-to-edge with crisp balanced safe margins so it wraps cleanly onto a 3D package and 2D print dieline. No watermarks, no garbled letters, no extra random logos.`,
    ]
      .filter(Boolean)
      .join(" ");
  }

  const sceneDesc = SCENE_PROMPTS[input.sceneId] || SCENE_PROMPTS.cafe;

  const lines = [
    `Award-winning hyper-realistic commercial product photography of a ${input.packShape} for "${input.productType}".`,
    `Exact printed brand name on the front of the pack: "${input.brandName}" (spelled accurately and clearly legible).`,
    input.subtitle ? `Product subtitle / variant printed below brand: "${input.subtitle}".` : "",
    input.notes ? `Small tasting notes / key claims printed neatly: "${input.notes}".` : "",
    input.weight ? `Net weight printed cleanly near the bottom: "${input.weight}".` : "",
    input.hasLogo
      ? `Incorporate the provided reference brand logo cleanly and compactly in the upper logo area of the packaging without distortion or stretching.`
      : "",
    `Packaging graphic design direction: ${styleDesc}.`,
    `Physical realism: genuine flexible paper/laminate/glass/metal folds, realistic crimps, matte or foil surface sheen, crisp typography aligned accurately with the 3D surface curvature and folds.`,
    `Photography scene & lighting: ${sceneDesc}.`,
    `No watermarks, no UI overlays, no floating badges, no misspelled text, no garbled letters, no extra random brand logos.`,
  ];

  return lines.filter(Boolean).join(" ");
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; filename: string } | null {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mime = match[1];
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.byteLength > 4 * 1024 * 1024) return null;
  return { blob: new Blob([bytes], { type: mime }), filename: `reference.${ext}` };
}

export async function POST(req: Request) {
  const apiKey = process.env.OPENAI_API_KEY || "";
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "OPENAI_API_KEY is not configured yet. Add it to .env.local (local) or Vercel Environment Variables and restart.",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      token?: string;
      adminSecret?: string;
      mode?: "photo" | "flat-label" | "clean-bg";
      productType?: string;
      brandName?: string;
      subtitle?: string;
      notes?: string;
      weight?: string;
      packShape?: string;
      styleId?: string;
      sceneId?: string;
      size?: string;
      quality?: "medium" | "high";
      logoDataUrl?: string | null;
    };

    const headerSecret = req.headers.get("x-admin-secret") || "";
    const providedSecret = (headerSecret || body.adminSecret || "").trim();
    const isOwner = isAdminSecretValid(providedSecret);

    let verifiedNonce: string | null = null;
    let remainingAfter = -1;

    // STRICT WALLET PROTECTION: Never call OpenAI without a verified paid token or owner secret!
    if (!isOwner) {
      if (providedSecret && !body.token) {
        if (!process.env.ADMIN_SECRET) {
          return NextResponse.json(
            { error: "ADMIN_SECRET is not set on Vercel Environment Variables yet." },
            { status: 503 }
          );
        }
        return NextResponse.json(
          {
            error:
              "Wrong ADMIN_SECRET. Paste the exact ADMIN_SECRET from Vercel → Project Settings → Environment Variables (NOT the /admin login PIN 12345).",
          },
          { status: 401 }
        );
      }
      if (!body.token) {
        return NextResponse.json(
          {
            error:
              "Payment verification required. Free studio photo generation is disabled to protect API credits.",
          },
          { status: 402 }
        );
      }
      const check = verifyAiOrderToken(body.token);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 402 });
      }
      verifiedNonce = check.payload.nonce;
      remainingAfter = Math.max(0, check.remaining - 1);
    }

    const productType = sanitizeField(body.productType, 80) || "specialty coffee";
    const brandName = sanitizeField(body.brandName, 36) || "MALABAR";
    const subtitle = sanitizeField(body.subtitle, 48);
    const notes = sanitizeField(body.notes, 80);
    const weight = sanitizeField(body.weight, 24) || "250 g";
    const packShape = sanitizeField(body.packShape, 64) || "flat-bottom side-gusset coffee bag";
    const styleId = sanitizeField(body.styleId, 32) || "modern-cream";
    const sceneId = sanitizeField(body.sceneId, 32) || "cafe";
    const size = ALLOWED_SIZES.has(body.size || "") ? String(body.size) : "1024x1024";
    const quality = body.quality === "medium" ? "medium" : "high";
    const model = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.6-sunburst";

    const mode =
      body.mode === "clean-bg"
        ? "clean-bg"
        : body.mode === "flat-label"
          ? "flat-label"
          : "photo";
    const refLogo = body.logoDataUrl ? dataUrlToBlob(body.logoDataUrl) : null;
    const prompt = buildPackagingPrompt({
      mode,
      productType,
      brandName,
      subtitle,
      notes,
      weight,
      packShape,
      styleId,
      sceneId,
      hasLogo: Boolean(refLogo),
    });

    let openAiRes: Response;
    if (refLogo) {
      const form = new FormData();
      form.append("model", model);
      form.append("prompt", prompt);
      form.append("size", size);
      form.append("quality", quality);
      form.append("n", "1");
      form.append("image", refLogo.blob, refLogo.filename);
      openAiRes = await fetch("https://api.openai.com/v1/images/edits", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
      });
    } else {
      openAiRes = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          prompt,
          size,
          quality,
          n: 1,
        }),
      });
    }

    const payload = (await openAiRes.json().catch(() => ({}))) as {
      data?: { b64_json?: string; url?: string }[];
      error?: { message?: string };
    };

    if (!openAiRes.ok) {
      return NextResponse.json(
        {
          error: payload?.error?.message || `OpenAI Images API error (${openAiRes.status}).`,
        },
        { status: openAiRes.status >= 400 && openAiRes.status < 600 ? openAiRes.status : 502 }
      );
    }

    const first = payload.data?.[0];
    const imageUrl = first?.b64_json
      ? `data:image/png;base64,${first.b64_json}`
      : first?.url || null;

    if (!imageUrl) {
      return NextResponse.json(
        { error: "OpenAI returned no image data." },
        { status: 502 }
      );
    }

    if (verifiedNonce) {
      consumeAiTokenCredit(verifiedNonce);
    }

    return NextResponse.json({
      imageUrl,
      model,
      remaining: isOwner ? null : remainingAfter,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "AI photoshoot failed." },
      { status: 500 }
    );
  }
}
