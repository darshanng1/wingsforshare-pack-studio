import type { Metadata } from "next";
import { ServicePage } from "@/components/pack/ServicePage";
import { absoluteUrl } from "@/lib/pack/siteConfig";

export const metadata: Metadata = {
  title: "3D Packaging Design Services — From ₹99",
  description:
    "Direct UPI packaging design, 1:1 print dielines (.SVG/.PDF/.DXF), 3D models (.GLB/.OBJ) and 3D product videos starting at ₹99.",
  alternates: { canonical: absoluteUrl("/services/3d-packaging-design") },
};

export default function Page() {
  return <ServicePage />;
}
