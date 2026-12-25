"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brandlogo";

export const STANDARD_NAV = [
  { href: "/", label: "Home" },
  { href: "/studio", label: "3D Studio" },
  { href: "/pricing", label: "Pricing" },
  { href: "/services/3d-packaging-design", label: "Services" },
  { href: "/portal", label: "Client Portal" },
] as const;

interface SiteHeaderProps {
  activePath: "/" | "/studio" | "/pricing" | "/services/3d-packaging-design" | "/portal";
  rightSlot?: ReactNode;
  sticky?: boolean;
}

export function SiteHeader({ activePath, rightSlot, sticky = true }: SiteHeaderProps) {
  const [open, setOpen] = useState(false);

  return (
    <header
      className={`${
        sticky ? "sticky top-0" : "relative"
      } z-40 border-b border-ink/10 bg-wash/95 backdrop-blur`}
    >
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="flex shrink-0 items-center" aria-label="WingsForShare Home">
          <BrandLogo className="h-8 w-auto sm:h-9" />
        </Link>

        {/* Identical standard navigation on every page */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
          {STANDARD_NAV.map((item) => {
            const active = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`text-sm transition-colors ${
                  active
                    ? "font-semibold text-accent-strong"
                    : "font-medium text-ink/70 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {rightSlot}
          <Link
            href="/studio"
            className="hidden h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-wash transition-colors hover:bg-accent hover:text-ink md:inline-flex"
          >
            Open Studio <ArrowUpRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-ink/15 text-ink transition-colors hover:border-ink/45 md:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu — exact same 5 standard links */}
      {open && (
        <div className="border-t border-ink/10 bg-wash px-5 pb-5 pt-2 md:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {STANDARD_NAV.map((item) => {
              const active = activePath === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-between border-b border-ink/10 py-3.5 text-base ${
                    active ? "font-semibold text-accent-strong" : "font-medium text-ink"
                  }`}
                >
                  {item.label}
                  <ArrowUpRight className="h-4 w-4 text-ink/40" />
                </Link>
              );
            })}
          </nav>
          <Link
            href="/studio"
            onClick={() => setOpen(false)}
            className="mt-4 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full bg-ink text-sm font-semibold text-wash"
          >
            Open 3D Studio <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </header>
  );
}
