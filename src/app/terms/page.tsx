import type { Metadata } from "next";
import { LegalPageShell } from "@/components/pack/LegalPageShell";
import { SITE_CONFIG, absoluteUrl } from "@/lib/pack/siteConfig";

export const metadata: Metadata = {
  title: "Terms of Service & License",
  description:
    "Commercial use license, customer artwork responsibility, print/FSSAI/barcode disclaimers, pricing/tax notes, and governing law for WingsForShare 3D Packaging Studio.",
  alternates: { canonical: absoluteUrl("/terms") },
};

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms & License"
      subtitle="Usage rules, commercial licensing rights, and essential pre-print verification obligations for packaging files downloaded from WingsForShare."
      activePath="/terms"
    >
      <section>
        <h2>1. Commercial License for Paid Downloads</h2>
        <ul>
          <li>
            <strong>Free Watermarked Previews:</strong> For evaluation and layout checking only. Do
            not use watermarked previews for commercial print, ads, or resale.
          </li>
          <li>
            <strong>Paid Exports (₹99 / ₹499 / ₹799):</strong> Grant a non-exclusive, perpetual
            commercial license to print, publish, and sell your own brand&apos;s products using the
            downloaded PNGs, dielines (<code>.SVG</code>, <code>.PDF</code>, <code>.DXF</code>), 3D
            models (<code>.GLB</code>, <code>.OBJ</code>, <code>.HTML</code>), and videos.
          </li>
          <li>
            <strong>Business / Agency Plan (₹2,499/mo):</strong> Permits commercial client delivery
            and reseller packaging work while your plan is active.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. Customer Artwork &amp; Trademark Responsibility</h2>
        <p>
          You confirm that you own or hold permission to use all brand names, logos, taglines,
          photographs, and text you upload or type into the studio. {SITE_CONFIG.legalName} is not
          liable for third-party trademark, copyright, or IP disputes arising from user-supplied
          content.
        </p>
      </section>

      <section>
        <h2>3. Mandatory Pre-Print &amp; Regulatory Disclaimer (India)</h2>
        <p>
          Built-in sample elements — including placeholder <strong>barcodes</strong> (such as{" "}
          <code>8901234567890</code>), <strong>Veg / Non-Veg symbols</strong>,{" "}
          <strong>100% PURE</strong> badges, ingredients blocks, and nutrition tables — are
          editable starter templates only. Before sending any file to commercial printing, you are
          solely responsible for verifying:
        </p>
        <ul>
          <li>Valid <strong>FSSAI</strong> license number, food category, and allergen declarations.</li>
          <li>Accurate <strong>GS1-registered barcode</strong>, batch number, and best-before dates.</li>
          <li>
            <strong>Legal Metrology (Packaged Commodities) Rules</strong> — MRP (incl. all taxes),
            Net Quantity, packer/manufacturer address, and consumer-care details.
          </li>
          <li>
            Final <strong>1:1 millimeter dieline tolerances</strong>, bleed, fold lines, and print
            proofs with your packaging printer/die-maker.
          </li>
        </ul>
      </section>

      <section>
        <h2>4. Pricing, Payments &amp; Taxes</h2>
        <p>
          All prices are listed in Indian Rupees (INR). Tax/GST applicability is shown on your
          checkout summary or invoice; if you require a formal tax invoice or have billing
          questions before paying, contact{" "}
          <a href={`mailto:${SITE_CONFIG.email}`} className="underline">
            {SITE_CONFIG.email}
          </a>
          . Because orders are delivered digitally, you must save and back up your downloaded files
          immediately after unlock.
        </p>
      </section>

      <section>
        <h2>5. Acceptable Use &amp; Availability</h2>
        <p>
          You may not attempt to bypass payment gates, reverse-engineer private APIs, scrape sample
          assets for competing mockup libraries, or use automated tools to abuse server endpoints.
          We may update features, templates, or pricing over time without prior notice.
        </p>
      </section>

      <section>
        <h2>6. Limitation of Liability &amp; Governing Law</h2>
        <p>
          Files are provided &ldquo;as is&rdquo; after user review in preview mode. To the maximum
          extent permitted by law, {SITE_CONFIG.legalName}&apos;s liability for any claim is limited
          to the amount actually paid for the specific order. These terms are governed by the laws
          of India, with exclusive jurisdiction in the courts of{" "}
          <strong>Bangalore, Karnataka</strong>.
        </p>
      </section>
    </LegalPageShell>
  );
}
