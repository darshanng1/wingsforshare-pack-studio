import type { Metadata } from "next";
import { ServicePage } from "@/components/pack/ServicePage";

export const metadata: Metadata = {
  title: "3D Packaging Design Services — From ₹99",
  description:
    "Direct MSME UPI packaging design, 1:1 print dielines (.SVG/.PDF/.DXF), 3D models (.GLB/.OBJ) and 3D product videos starting at ₹99.",
};

export default function Page() {
  return <ServicePage />;
}
