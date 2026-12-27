import type { Metadata } from "next";
import { StudioWorkbench } from "@/components/pack/StudioWorkbench";

export const metadata: Metadata = {
  title: "3D & Dieline Studio — WingsForShare",
  description:
    "Full interactive 3D packaging configurator with exact mm dimensions, 1:1 print-ready SVG dielines, .GLB exports, logo placement & paid AI studio tools.",
};

export default function StudioPage() {
  return <StudioWorkbench />;
}
