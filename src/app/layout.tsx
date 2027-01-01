import type { Metadata } from "next";
import {
  Anton,
  Cormorant_Garamond,
  DM_Sans,
  Rubik,
} from "next/font/google";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-editorial",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-modern",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const SITE_URL = "https://www.wingsforshare.com";
const APP_URL = "https://wingsforshare-pack-studio.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "WingsForShare — 3D Packaging Design Studio",
    template: "%s | WingsForShare 3D Packaging Studio",
  },
  description:
    "Design a stand-up pouch, carton, bottle, can or jar in 3D, personalise the label live, download a studio render and a print-ready dieline. By WingsForShare, Bangalore.",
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
    siteName: "WingsForShare",
    url: APP_URL,
    title: "WingsForShare — 3D Packaging Design Studio",
    description:
      "Design a pouch, carton, bottle, can or jar in 3D, personalise the label live and download a studio render and dieline.",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "WingsForShare — 3D Packaging Design Studio",
    description:
      "Design a pouch, carton, bottle, can or jar in 3D, personalise the label live and download a studio render and dieline.",
  },
  robots: { index: true, follow: true },
  authors: [{ name: "WingsForShare", url: SITE_URL }],
  creator: "WingsForShare",
  publisher: "WingsForShare",
};

const ORG_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: "WingsForShare",
  legalName: "WingsForShare Digital Solutions",
  url: SITE_URL,
  logo: `${SITE_URL}/brand/logo-light.png`,
  email: "info@wingsforshare.com",
  telephone: "+918618764541",
  address: {
    "@type": "PostalAddress",
    streetAddress: "15, A.K Max Layout, Kuduregere",
    addressLocality: "Bangalore",
    addressRegion: "Karnataka",
    postalCode: "562162",
    addressCountry: "IN",
  },
  sameAs: ["https://www.linkedin.com/company/wings-for-share/"],
};

const APP_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "WingsForShare 3D Packaging Studio",
  url: APP_URL,
  applicationCategory: "DesignApplication",
  operatingSystem: "Web",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
  provider: { "@id": `${SITE_URL}/#organization` },
  description:
    "Browser-based 3D packaging design studio with 15 pack formats, live label design, studio renders and SVG dieline export.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${rubik.variable} ${cormorant.variable} ${dmSans.variable} h-full antialiased`}
    >
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=DM+Sans:wght@400;600;700;900&family=Noto+Sans+Devanagari:wght@400;600;700&family=Noto+Sans+Kannada:wght@400;600;700&family=Noto+Sans+Tamil:wght@400;600;700&family=Noto+Sans+Telugu:wght@400;600;700&display=swap"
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
