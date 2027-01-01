/**
 * Single source of truth for domain, SEO, and legal contact metadata.
 * When moving to a custom domain, set NEXT_PUBLIC_SITE_URL in Vercel env vars
 * (e.g. https://pack.yourdomain.com) and robots.txt, sitemap.xml, canonicals,
 * Open Graph URLs, and JSON-LD will all update automatically.
 */
const RAW_APP_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
  "https://wingsforshare-pack-studio.vercel.app";

export const APP_URL = RAW_APP_URL.replace(/\/+$/, "");

export const SITE_CONFIG = {
  appUrl: APP_URL,
  parentSiteUrl: "https://www.wingsforshare.com",
  brandName: "WingsForShare",
  legalName: "WingsForShare Digital Solutions",
  productName: "WingsForShare 3D Packaging Studio",
  grievanceOfficer: "Darshan N.G",
  email: "info@wingsforshare.com",
  phoneDisplay: "+91 86187 64541",
  phoneTel: "+918618764541",
  address: {
    street: "15, A.K Max Layout, Kuduregere",
    city: "Bangalore",
    state: "Karnataka",
    postalCode: "562162",
    country: "India",
    countryCode: "IN",
  },
  lastUpdated: "1 January 2027",
} as const;

export function absoluteUrl(path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return clean === "/" ? APP_URL : `${APP_URL}${clean}`;
}
