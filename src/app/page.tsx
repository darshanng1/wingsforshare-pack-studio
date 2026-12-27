import type { Metadata } from "next";
import { PackagingShowcaseApp } from "@/components/pack/PackagingShowcaseApp";

export const metadata: Metadata = {
  title: "WingsForShare — Commercial Packaging Design from ₹99",
  description:
    "Browse commercial AI packaging designs for Coffee, Tea, Jelly, Chocolate, Skincare, Drinks & Spices. Sign up, start at ₹99 for your clean Front Design, and upgrade step-by-step to the ₹499 Full Launch Pack or ₹799 Brand Combo.",
};

export default function Home() {
  return <PackagingShowcaseApp />;
}
