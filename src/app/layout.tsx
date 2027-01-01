import type { Metadata } from "next";
import { APP_URL, SITE_CONFIG } from "@/lib/pack/siteConfig";
import "./globals.css";

const SITE_URL = SITE_CONFIG.parentSiteUrl;
const GSC_TOKEN = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "WingsForShare — 3D Packaging Design Studio",
    template: "%s | WingsForShare 3D Packaging Studio",
  },
  description:
    "Design a stand-up pouch, carton, bottle, can or jar in 3D, edit front & back labels in English, Kannada, Hindi, Tamil or Telugu, and download print-ready dielines, 3D models & videos.",
  keywords: [
    "3D packaging design",
    "packaging mockup generator",
    "dieline generator",
    "stand-up pouch design",
    "packaging design India",
    "WingsForShare",
  ],
  alternates: { canonical: APP_URL },
  openGraph: {
    type: "website",
    siteName: SITE_CONFIG.brandName,
    url: APP_URL,
    title: "WingsForShare — 3D Packaging Design Studio",
    description:
      "Design a pouch, carton, bottle, can or jar in 3D, edit front & back labels live, and download studio renders, dielines & videos.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "WingsForShare — 3D Packaging Design Studio",
    description:
      "Design a pouch, carton, bottle, can or jar in 3D, edit front & back labels live, and download studio renders, dielines & videos.",
  },
  robots: { index: true, follow: true },
  ...(GSC_TOKEN ? { verification: { google: GSC_TOKEN } } : {}),
  authors: [{ name: SITE_CONFIG.brandName, url: SITE_URL }],
  creator: SITE_CONFIG.brandName,
  publisher: SITE_CONFIG.brandName,
};

const ORG_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: SITE_CONFIG.brandName,
  legalName: SITE_CONFIG.legalName,
  url: SITE_URL,
  logo: `${SITE_URL}/brand/logo-light.png`,
  email: SITE_CONFIG.email,
  telephone: SITE_CONFIG.phoneTel,
  address: {
    "@type": "PostalAddress",
    streetAddress: SITE_CONFIG.address.street,
    addressLocality: SITE_CONFIG.address.city,
    addressRegion: SITE_CONFIG.address.state,
    postalCode: SITE_CONFIG.address.postalCode,
    addressCountry: SITE_CONFIG.address.countryCode,
  },
  sameAs: ["https://www.linkedin.com/company/wings-for-share/"],
};

const APP_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_CONFIG.productName,
  url: APP_URL,
  applicationCategory: "DesignApplication",
  operatingSystem: "Web",
  offers: {
    "@type": "AggregateOffer",
    lowPrice: "99",
    highPrice: "2499",
    priceCurrency: "INR",
    offerCount: "4",
  },
  provider: { "@id": `${SITE_URL}/#organization` },
  description:
    "Browser-based 3D packaging design studio with 15 pack formats, editable front & back label canvas, 4K renders, .SVG/.PDF/.DXF dielines, .GLB/.OBJ 3D models and 2K video exports.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Anton&family=Cormorant+Garamond:wght@400;500;600;700&family=DM+Sans:wght@400;500;600;700;900&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Kannada:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Sans+Telugu:wght@400;600;700&family=Rubik:wght@300;400;500;600&display=swap"
        />
      </head>
      <body className="min-h-full bg-wash font-aero-sans text-ink transition-colors">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_LD) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(APP_LD) }}
        />
        {children}
      </body>
    </html>
  );
}
