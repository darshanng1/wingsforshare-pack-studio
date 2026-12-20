import type { Metadata } from "next";
import { Anton, Rubik } from "next/font/google";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  subsets: ["latin"],
  weight: "400",
});

const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
});

export const metadata: Metadata = {
  title: "WingsForShare — 3D Packaging Design Studio",
  description:
    "Design a stand-up pouch, carton, bottle, can or jar in 3D, personalise the label live and download a studio render. Print-ready packaging design from ₹99.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${anton.variable} ${rubik.variable} h-full antialiased`}>
      <body className="min-h-full bg-wash font-aero-sans text-ink transition-colors">
        {children}
      </body>
    </html>
  );
}
