import type { Metadata } from "next";
import { PricingPage } from "@/components/pack/pricingpage";

export const metadata: Metadata = {
  title: "Pricing | WingsForShare 3D Packaging Studio",
  description:
    "WingsForShare 3D Studio plans in INR — Free, Lite, Pro and Business. Watermark-free renders, dieline exports and higher-resolution outputs, priced in rupees.",
};

export default function Page() {
  return <PricingPage />;
}
