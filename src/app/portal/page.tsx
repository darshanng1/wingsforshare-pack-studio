import type { Metadata } from "next";
import { PortalApp } from "@/components/portal/portalapp";

export const metadata: Metadata = {
  title: "Client Portal | WingsForShare 3D Packaging Studio",
  description:
    "Tell us what you need — a 3D pouch, carton, bottle, can or jar for food, beverages, medicine or personal care. Update the pack, review it in 3D and download the render.",
};

export default function PortalPage() {
  return <PortalApp />;
}

