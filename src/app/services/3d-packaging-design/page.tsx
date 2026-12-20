import type { Metadata } from "next";
import { ServicePage } from "@/components/pack/ServicePage";
import { MERCHANT, SERVICE_FAQ, SERVICES, formatInr } from "@/lib/pack/services";

const title = "3D Packaging Design Service — from ₹99, Pay by UPI | WingsForShare";
const description =
  "3D packaging design for pouches, cartons, bottles, cans and jars. Studio renders and print-ready dielines from ₹99. Pay by UPI — GPay, PhonePe, Paytm or BHIM. Call +91 86187 64541.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: MERCHANT.serviceUrl },
  openGraph: {
    title,
    description,
    url: MERCHANT.serviceUrl,
    siteName: MERCHANT.brandName,
    type: "website",
    locale: "en_IN",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Service",
      "@id": `${MERCHANT.serviceUrl}#service`,
      name: "3D Packaging Design",
      serviceType: "Packaging design and 3D product rendering",
      url: MERCHANT.serviceUrl,
      description,
      provider: {
        "@type": "Organization",
        name: MERCHANT.brandName,
        url: MERCHANT.website,
        telephone: MERCHANT.phoneTel,
        email: MERCHANT.email,
      },
      areaServed: { "@type": "Country", name: "India" },
      offers: SERVICES.map((s) => ({
        "@type": "Offer",
        name: s.name,
        description: s.summary,
        price: String(s.priceInr),
        priceCurrency: "INR",
        url: MERCHANT.serviceUrl,
        availability: "https://schema.org/InStock",
      })),
    },
    {
      "@type": "FAQPage",
      "@id": `${MERCHANT.serviceUrl}#faq`,
      mainEntity: SERVICE_FAQ.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "WingsForShare", item: MERCHANT.website },
        { "@type": "ListItem", position: 2, name: "3D Packaging Design", item: MERCHANT.serviceUrl },
      ],
    },
  ],
};

export default function ThreeDPackagingDesignPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ServicePage />
      <noscript>
        <p>
          3D packaging design packages:{" "}
          {SERVICES.map((s) => `${s.name} ${formatInr(s.priceInr)}`).join(", ")}. Pay by UPI to{" "}
          {MERCHANT.upiId} or call {MERCHANT.phoneDisplay}.
        </p>
      </noscript>
    </>
  );
}
