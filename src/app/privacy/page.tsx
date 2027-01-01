import type { Metadata } from "next";
import { LegalPageShell } from "@/components/pack/LegalPageShell";
import { SITE_CONFIG, absoluteUrl } from "@/lib/pack/siteConfig";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How WingsForShare 3D Packaging Studio handles account info, uploaded artwork, local browser storage, and payment references under India's DPDP Act 2023.",
  alternates: { canonical: absoluteUrl("/privacy") },
};

export default function PrivacyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle="Clear summary of what data this packaging studio stores, how uploaded logos and artwork are processed, and how to request deletion."
      activePath="/privacy"
    >
      <section>
        <h2>1. Information We Handle</h2>
        <ul>
          <li>
            <strong>Account & Order Details:</strong> Name, email address, selected pack plan, and
            optional UPI transaction reference (UTR) entered during checkout.
          </li>
          <li>
            <strong>Design Inputs & Uploaded Logos:</strong> Brand names, subtitles, regional
            language label rows, dimensions, and logo/background images you load into the studio.
          </li>
          <li>
            <strong>Local Browser Storage:</strong> To keep design editing instant and private,
            your saved drafts, local sign-in profile, and recorded orders are stored directly in
            your browser&apos;s <code>localStorage</code> / <code>sessionStorage</code>. Clearing
            browser data removes those local records.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. How We Use Your Data</h2>
        <ul>
          <li>To render your 3D packaging previews, print dielines, PNGs, 3D files, and videos.</li>
          <li>To verify direct UPI payments, issue invoices, and deliver custom logo/photo orders.</li>
          <li>To respond to support or grievance requests sent via email or WhatsApp.</li>
          <li>
            We do <strong>not</strong> sell, rent, or trade your personal data or uploaded brand
            artwork to advertisers or data brokers.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Uploaded Files & Third-Party Processing</h2>
        <p>
          In the browser-based <strong>Design Canvas</strong> and <strong>3D Studio</strong>, your
          logos, text, and exported files are processed locally on your device — they are not
          uploaded to any server unless you explicitly share them on WhatsApp or email for manual
          support, or an authorized admin runs an optional studio photo request.
        </p>
      </section>

      <section>
        <h2>4. Payments & Security</h2>
        <p>
          We do not collect or store card numbers, CVVs, or UPI PINs. Payments made through your
          UPI app occur directly inside your bank/UPI provider&apos;s secure application. Order
          verification APIs run over HTTPS.
        </p>
      </section>

      <section>
        <h2>5. Your Rights (India — DPDP Act 2023)</h2>
        <p>
          You may request access, correction, or deletion of any personal information you shared
          with {SITE_CONFIG.legalName} via email or WhatsApp by writing to{" "}
          <a href={`mailto:${SITE_CONFIG.email}`} className="underline">
            {SITE_CONFIG.email}
          </a>
          . We aim to acknowledge requests within 72 hours and resolve them within 15 business days.
        </p>
      </section>

      <section>
        <h2>6. Policy Updates</h2>
        <p>
          We may update this Privacy Policy as we add server-side accounts, email delivery, or
          payment gateways. Changes take effect once posted on this page with an updated date.
        </p>
      </section>
    </LegalPageShell>
  );
}
