import type { Metadata } from "next";
import { AdminPanel } from "@/components/pack/AdminPanel";

export const metadata: Metadata = {
  title: "Admin — WingsForShare",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPanel />;
}
