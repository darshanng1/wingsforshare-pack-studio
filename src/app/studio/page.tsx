import type { Metadata } from "next";
import { StudioWorkbench } from "@/components/pack/StudioWorkbench";

export const metadata: Metadata = {
  title: "Full 3D Studio Workbench",
  description:
    "Interactive user-side 3D packaging studio: upload front & back artwork, set exact mm dimensions, inspect live 2D dielines, and export 4K PNG renders, 4-angle proof sheets, SVG dielines, and real .GLB 3D models.",
};

export default function StudioPage() {
  return <StudioWorkbench />;
}
