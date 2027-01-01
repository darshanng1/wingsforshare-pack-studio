import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brandlogo";
import { SITE_CONFIG } from "@/lib/pack/siteConfig";

interface LegalPageShellProps {
  title: string;
  subtitle: string;
  activePath: "/privacy" | "/terms" | "/refund";
  children: ReactNode;
}

const LEGAL_LINKS: Array<{ href: "/privacy" | "/terms" | "/refund"; label: string }> = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & License" },
  { href: "/refund", label: "Refund Policy" },
];

export function LegalPageShell({
  title,
  subtitle,
  activePath,
  children,
}: LegalPageShellProps) {
  return (
    <div className="min-h-screen bg-[#f7f4ef] text-[#171412]">
      <header className="sticky top-0 z-20 border-b border-black/10 bg-[#f7f4ef]/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <Link href="/" className="flex items-center gap-2.5" aria-label="WingsForShare home">
            <BrandLogo className="h-7 w-auto" />
          </Link>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href="/" className="text-black/70 transition-colors hover:text-[#171412]">
              Storefront
            </Link>
            <Link href="/pricing" className="text-black/70 transition-colors hover:text-[#171412]">
              Pricing
            </Link>
            <Link
              href="/studio"
              className="rounded-full bg-[#171412] px-3.5 py-1.5 text-white transition-colors hover:bg-[#d94b1e]"
            >
              Open 3D Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
        <nav aria-label="Legal documents" className="mb-6 flex flex-wrap gap-2">
          {LEGAL_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activePath === item.href
                  ? "border-[#171412] bg-[#171412] text-white"
                  : "border-black/15 bg-white text-black/70 hover:border-black/40 hover:text-[#171412]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <header className="mb-8 border-b border-black/10 pb-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#d94b1e]">
            Legal & Compliance
          </p>
          <h1 className="mt-2 font-aero text-[clamp(2.2rem,5vw,3.4rem)] uppercase leading-none text-[#171412]">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-black/70">{subtitle}</p>
          <p className="mt-2 text-xs text-black/50">
            Last updated: {SITE_CONFIG.lastUpdated} · {SITE_CONFIG.legalName}
          </p>
        </header>

        <article className="space-y-7 text-sm leading-relaxed text-black/80 [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-[#171412] [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
          {children}
        </article>

        <section className="mt-10 rounded-2xl border border-black/10 bg-white p-5 text-xs leading-relaxed text-black/70">
          <p className="font-bold uppercase tracking-[0.14em] text-[#171412]">
            Grievance Officer & Legal Contact
          </p>
          <p className="mt-2">
            <strong>{SITE_CONFIG.legalName}</strong> · Attn: {SITE_CONFIG.grievanceOfficer}
            <br />
            {SITE_CONFIG.address.street}, {SITE_CONFIG.address.city},{" "}
            {SITE_CONFIG.address.state} {SITE_CONFIG.address.postalCode},{" "}
            {SITE_CONFIG.address.country}
            <br />
            Email:{" "}
            <a href={`mailto:${SITE_CONFIG.email}`} className="underline hover:text-[#171412]">
              {SITE_CONFIG.email}
            </a>{" "}
            · Phone:{" "}
            <a href={`tel:${SITE_CONFIG.phoneTel}`} className="underline hover:text-[#171412]">
              {SITE_CONFIG.phoneDisplay}
            </a>
          </p>
        </section>
      </main>

      <footer className="border-t border-black/10 bg-[#f7f4ef] py-6 text-center text-xs text-black/60">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-x-5 gap-y-2 px-5">
          <span>© {new Date().getFullYear()} {SITE_CONFIG.legalName}</span>
          <Link href="/privacy" className="underline hover:text-[#171412]">Privacy</Link>
          <Link href="/terms" className="underline hover:text-[#171412]">Terms</Link>
          <Link href="/refund" className="underline hover:text-[#171412]">Refunds</Link>
          <a href={SITE_CONFIG.parentSiteUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#171412]">
            wingsforshare.com
          </a>
        </div>
      </footer>
    </div>
  );
}
