import type { Metadata } from "next";
import { PricingPage } from "@/components/pack/pricingpage";
import { absoluteUrl } from "@/lib/pack/siteConfig";

export const metadata: Metadata = {
  title: "Pricing & Bundles — From ₹99",
  description:
    "Compare WingsForShare Pack Studio pay-per-pack plans (₹99, ₹499, ₹799) and Business/Agency (₹2,499/mo) with commercial rights, 1:1 dielines (.SVG/.PDF/.DXF), 3D (.GLB/.OBJ/.HTML) and 2K video exports.",
  alternates: { canonical: absoluteUrl("/pricing") },
};

export default function Page() {
  return <PricingPage />;
}
