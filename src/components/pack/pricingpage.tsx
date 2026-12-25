import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { BrandLogo } from "@/components/brandlogo";

const USD_INR = 88;

const PLANS = [
  {
    id: "free",
    name: "Free",
    usd: 0,
    inr: 0,
    yearlyUsd: 0,
    yearlyInr: 0,
    blurb: "Try the studio with no commitment.",
    cta: "Start free",
    href: "/portal",
    highlight: false,
    features: [
      "Unlimited projects and image uploads",
      "All 15 pack formats in live 3D",
      "Standard render speed",
      "Watermark on exports",
      "For personal use only",
    ],
  },
  {
    id: "lite",
    name: "Lite",
    usd: 9,
    inr: 799,
    yearlyUsd: 108,
    yearlyInr: 9499,
    blurb: "Essential tools for beginners.",
    cta: "Get Lite",
    href: "mailto:hello@wingsforshare.com?subject=WingsForShare%20Studio%20%E2%80%94%20Lite%20plan",
    highlight: false,
    features: [
      "Remove all watermarks",
      "Export dieline templates: not supported",
      "Up to 2K rendered images",
      "Up to 2K AI background images",
      "For personal use only",
      "300 AI credits per month",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    usd: 17,
    inr: 1499,
    yearlyUsd: 199,
    yearlyInr: 17499,
    blurb: "Advanced features for serious creators and professionals.",
    cta: "Get Pro",
    href: "mailto:hello@wingsforshare.com?subject=WingsForShare%20Studio%20%E2%80%94%20Pro%20plan",
    highlight: true,
    features: [
      "Everything in Lite, plus",
      "Unlimited dieline template exports",
      "Up to 4K rendered images",
      "Generate HTML code & remove sharing logo",
      "Invites & team management",
      "For personal use only",
      "3,000 AI credits per month",
    ],
  },
  {
    id: "business",
    name: "Business",
    usd: 59,
    inr: 5199,
    yearlyUsd: 708,
    yearlyInr: 62499,
    blurb: "Full rights and premium outputs for commercial use.",
    cta: "Get Business",
    href: "mailto:hello@wingsforshare.com?subject=WingsForShare%20Studio%20%E2%80%94%20Business%20plan",
    highlight: false,
    features: [
      "Everything in Pro, plus",
      "Up to 8K rendered images",
      "Advanced dieline template features",
      "Commercial use and resale licence",
      "10,000 AI credits per month",
    ],
  },
];

const COMPARE: { label: string; values: [string, string, string, string] }[] = [
  { label: "Project creation", values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited"] },
  { label: "Image uploads", values: ["Unlimited", "Unlimited", "Unlimited", "Unlimited"] },
  { label: "Remove all watermarks", values: ["—", "Yes", "Yes", "Yes"] },
  { label: "Use authorization", values: ["—", "Personal", "Personal", "Commercial + resale"] },
  { label: "Render speed", values: ["Standard", "Slow", "High", "Highest speed"] },
  { label: "Pack formats in live 3D", values: ["15", "15", "15", "15"] },
  { label: "Rendered image export", values: ["—", "Up to 2K", "Up to 4K", "Up to 8K"] },
  { label: "Dieline template export", values: ["—", "Not supported", "Unlimited", "Unlimited + advanced"] },
  { label: "AI credits / month", values: ["—", "300", "3,000", "10,000"] },
];

function inr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export function PricingPage() {
  return (
    <div className="min-h-screen bg-wash text-ink">
      <header className="border-b border-ink/10">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="WingsForShare 3D studio">
            <BrandLogo />
          </Link>
          <nav className="flex items-center gap-5 text-sm font-medium text-ink/60" aria-label="Pricing page">
            <Link href="/" className="transition-colors hover:text-ink">
              Home
            </Link>
            <Link href="/studio" className="font-semibold text-accent-strong transition-colors hover:text-ink">
              Full 3D Studio
            </Link>
            <Link href="/portal" className="transition-colors hover:text-ink">
              Client portal
            </Link>
            <Link href="/pricing" className="font-semibold text-ink">
              Pricing
            </Link>
            <a
              href="https://www.wingsforshare.com"
              target="_blank"
              rel="noopener noreferrer"
              className="transition-colors hover:text-ink"
            >
              wingsforshare.com ↗
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/55">
          WingsForShare 3D Studio · Pricing
        </p>
        <h1 className="mt-4 max-w-[20ch] font-aero text-[clamp(2.6rem,6.4vw,5rem)] uppercase leading-[0.92]">
          Choose your plan.
        </h1>
        <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-ink/70">
          Same plan structure and feature ladder as Pacdora, priced in Indian rupees. Start free,
          upgrade when you need watermark-free renders, dieline exports and higher-resolution
          files — pay in ₹ with UPI or bank transfer.
        </p>
        <p className="mt-2 text-xs text-ink/50">
          Prices in ₹ INR, converted at 1 USD ≈ ₹{USD_INR}. Yearly billing is shown at the same
          discount as the monthly plans above.
        </p>

        <div className="mt-10 grid gap-4 lg:grid-cols-4">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex flex-col rounded-3xl border p-6 ${
                plan.highlight
                  ? "border-ink bg-ink text-wash shadow-xl"
                  : "border-ink/10 bg-white"
              }`}
            >
              {plan.highlight && (
                <span className="absolute right-5 top-5 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">
                  Best Value
                </span>
              )}
              <h2 className="font-aero text-2xl uppercase tracking-wide">{plan.name}</h2>
              <p className={`mt-1 text-xs ${plan.highlight ? "text-wash/65" : "text-ink/55"}`}>
                {plan.blurb}
              </p>
              <div className="mt-5 flex items-baseline gap-1">
                <span className="font-aero text-5xl leading-none">{inr(plan.inr)}</span>
                <span className={`text-xs ${plan.highlight ? "text-wash/65" : "text-ink/55"}`}>
                  {plan.inr === 0 ? "" : plan.id === "lite" ? "/month" : "/seat/month"}
                </span>
              </div>
              <p className={`mt-1 text-[11px] ${plan.highlight ? "text-wash/55" : "text-ink/45"}`}>
                {plan.inr === 0
                  ? "Free forever"
                  : `Billed ${inr(plan.yearlyInr)} annually (USD $${plan.yearlyUsd})`}
              </p>

              <ul className="mt-5 space-y-2 text-[13px]">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        plan.highlight ? "text-accent" : "text-accent-strong"
                      }`}
                    />
                    <span className={plan.highlight ? "text-wash/85" : "text-ink/75"}>{f}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={`mt-6 inline-flex h-11 items-center justify-center rounded-full px-5 text-sm font-semibold transition-colors ${
                  plan.highlight
                    ? "bg-accent text-ink hover:bg-wash"
                    : "border border-ink/15 hover:border-ink/50"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>

        <section className="mt-16">
          <h2 className="font-aero text-[clamp(1.8rem,3.4vw,2.6rem)] uppercase leading-none">
            Compare features
          </h2>
          <div className="mt-5 overflow-x-auto rounded-3xl border border-ink/10 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-[11px] uppercase tracking-wide text-ink/50">
                  <th className="px-5 py-3 font-semibold">Feature</th>
                  {PLANS.map((p) => (
                    <th key={p.id} className="px-5 py-3 font-semibold">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((row) => (
                  <tr key={row.label} className="border-b border-ink/5 last:border-0">
                    <td className="px-5 py-3 font-medium text-ink/80">{row.label}</td>
                    {row.values.map((v, i) => (
                      <td key={i} className="px-5 py-3 text-ink/70">
                        {v === "—" ? (
                          <Minus className="h-4 w-4 text-ink/30" />
                        ) : (
                          v
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-14 rounded-3xl bg-ink p-6 text-wash sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-wash/55">
                Looking for team or education pricing?
              </p>
              <h2 className="mt-2 font-aero text-[clamp(1.8rem,3.4vw,2.6rem)] uppercase leading-[0.95]">
                Buying for an organisation?
              </h2>
            </div>
            <a
              href="mailto:hello@wingsforshare.com?subject=Team%20pricing%20enquiry"
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-semibold text-ink transition-colors hover:bg-wash"
            >
              Contact us
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
