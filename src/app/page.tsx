import type { Metadata } from "next";
import { StudioWorkbench } from "@/components/pack/StudioWorkbench";

export const metadata: Metadata = {
  title: "WingsForShare — 3D Packaging Studio",
  description:
    "Design your 3D packaging, upload artwork or logo, preview live, pay via direct UPI (from ₹99), and download watermark-free 4K renders, proof sheets, SVG dielines, .GLB 3D models & payment invoices.",
};

export default function Home() {
  return <StudioWorkbench />;
}
