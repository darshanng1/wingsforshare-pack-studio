import type { Metadata } from "next";
import { LegalPageShell } from "@/components/pack/LegalPageShell";
import { SITE_CONFIG, absoluteUrl } from "@/lib/pack/siteConfig";

export const metadata: Metadata = {
  title: "Refund & Cancellation Policy",
  description:
    "Clear refund, replacement, and cancellation policy for instant digital packaging downloads and custom design orders from WingsForShare.",
  alternates: { canonical: absoluteUrl("/refund") },
};

export default function RefundPage() {
  return (
    <LegalPageShell
      title="Refund & Cancellation"
      subtitle="Straightforward rules for instant digital downloads, custom logo/photo add-ons, duplicate UPI transfers, and technical issues."
      activePath="/refund"
    >
      <section>
        <h2>1. Instant Digital Downloads (₹99 / ₹499)</h2>
        <p>
          Because clean PNGs, dielines (<code>.SVG</code>, <code>.PDF</code>, <code>.DXF</code>),
          3D models (<code>.GLB</code>, <code>.OBJ</code>, <code>.HTML</code>), and videos are
          delivered instantaneously and cannot be &ldquo;returned,&rdquo; completed digital orders
          are generally <strong>non-refundable</strong> once watermark-free downloads are unlocked.
          Please inspect the live preview and dimensions carefully before paying.
        </p>
      </section>

      <section>
        <h2>2. When You Are Eligible for a Refund or Free Fix</h2>
        <ul>
          <li>
            <strong>Duplicate Payment:</strong> You accidentally transferred twice for the same
            order reference — 100% of the duplicate amount is refunded.
          </li>
          <li>
            <strong>Technical File Defect:</strong> A downloaded file is corrupted or fails to match
            the dimensions shown in preview, and we cannot supply a corrected file within 3 business
            days.
          </li>
          <li>
            <strong>Unfulfilled Order:</strong> Your UPI debit succeeded with a valid UTR, yet the
            order was neither unlocked nor delivered.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Custom Services & Brand Combo Pack (₹799+)</h2>
        <p>
          For custom vector logo design or studio photography work not yet started, you may request
          cancellation within <strong>12 hours</strong> of payment for a refund minus the instant
          digital pack portion already unlocked. Once initial custom concepts have been shared, the
          service fee is non-refundable (agreed revision rounds continue as included).
        </p>
      </section>

      <section>
        <h2>4. How to Request a Review</h2>
        <p>
          Email{" "}
          <a href={`mailto:${SITE_CONFIG.email}`} className="underline">
            {SITE_CONFIG.email}
          </a>{" "}
          or message WhatsApp (<strong>{SITE_CONFIG.phoneDisplay}</strong>) within{" "}
          <strong>7 days</strong> of payment with:
        </p>
        <ul>
          <li>Your order reference number and payment date.</li>
          <li>The 12-digit UPI UTR / transaction ID.</li>
          <li>A brief description or screenshot of the issue.</li>
        </ul>
      </section>

      <section>
        <h2>5. Refund Timeline</h2>
        <p>
          Approved refunds are returned to the original UPI/bank account within{" "}
          <strong>5–7 business days</strong>. We will send confirmation by email or WhatsApp once
          processed by {SITE_CONFIG.legalName}.
        </p>
      </section>
    </LegalPageShell>
  );
}
