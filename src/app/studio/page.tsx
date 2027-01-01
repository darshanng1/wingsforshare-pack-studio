import type { Metadata } from "next";
import { StudioWorkbench } from "@/components/pack/StudioWorkbench";
import { absoluteUrl } from "@/lib/pack/siteConfig";

export const metadata: Metadata = {
  title: "3D & Dieline Studio",
  description:
    "Full interactive 3D packaging studio with exact mm dimensions, editable front & back Design Canvas, regional Indian scripts, 1:1 print dielines (.SVG/.PDF/.DXF), .GLB/.OBJ exports & 2K video.",
  alternates: { canonical: absoluteUrl("/studio") },
};

export default function StudioPage() {
  return <StudioWorkbench />;
}
