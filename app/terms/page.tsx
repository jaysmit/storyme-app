"use client";

import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import Link from "next/link";

export default function TermsPage() {
  const lastUpdated = "December 3, 2026";

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4">Terms of Service</h1>
          <p className="text-text-muted mb-8">Last updated: {lastUpdated}</p>

          <div className="prose prose-invert max-w-none space-y-8">
            {/* Introduction */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">1. Agreement to Terms</h2>
              <p className="text-text-muted mb-4">
                By accessing or using Fable & Me (&quot;the Service&quot;), you agree to be bound by these Terms of Service
                (&quot;Terms&quot;). If you do not agree to these Terms, do not use the Service.
              </p>
              <p className="text-text-muted">
                Fable & Me is an AI-powered personalized storybook creation service operated in Australia.
                These Terms constitute a legally binding agreement between you and Fable & Me.
              </p>
            </section>

            {/* Eligibility */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">2. Eligibility</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>You must be at least 18 years old to create an account and use the Service.</li>
                <li>By creating an account, you represent that you are at least 18 years of age.</li>
                <li>Parents and legal guardians may create storybooks featuring their minor children.</li>
                <li>You may not use the Service if you have been previously banned or removed.</li>
              </ul>
            </section>

            {/* Photo Rights and Consent */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">3. Photo Rights and Consent</h2>
              <p className="text-text-muted mb-4">By uploading photos to Fable & Me, you represent and warrant that:</p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Your Own Photos:</strong> You own the photos or have obtained
                  all necessary rights and permissions to use them.
                </li>
                <li>
                  <strong className="text-white">Adult Subjects:</strong> For photos of adults, you have their
                  explicit consent to create AI-generated artwork based on their likeness.
                </li>
                <li>
                  <strong className="text-white">Minor Subjects:</strong> For photos of minors (under 18), you are
                  the parent or legal guardian, OR you have obtained written consent from their parent or legal guardian.
                </li>
                <li>
                  <strong className="text-white">No Unauthorized Subjects:</strong> You will not upload photos of
                  celebrities, public figures, or any person without their consent.
                </li>
                <li>
                  <strong className="text-white">Appropriate Content:</strong> All photos are appropriate for a
                  children&apos;s storybook and comply with our{" "}
                  <Link href="/guidelines" className="text-accent-gold hover:underline">
                    Content Guidelines
                  </Link>.
                </li>
              </ul>
              <p className="text-text-muted mt-4">
                <strong className="text-white">Important:</strong> You acknowledge that by uploading photos of minors,
                you are solely responsible for obtaining and maintaining proper consent. Fable & Me relies on your
                representations and is not responsible for verifying consent.
              </p>
            </section>

            {/* AI-Generated Content Disclaimer */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">4. AI-Generated Content Disclaimer</h2>
              <p className="text-text-muted mb-4">
                <strong className="text-white">Important Notice:</strong> Fable & Me uses artificial intelligence to
                generate character illustrations and story content. By using the Service, you acknowledge and accept:
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Artistic Interpretation:</strong> AI-generated illustrations are
                  artistic interpretations, not photorealistic reproductions. Character likeness may vary.
                </li>
                <li>
                  <strong className="text-white">No Guarantee of Accuracy:</strong> We do not guarantee that
                  generated characters will perfectly match uploaded photos in terms of features, proportions, or likeness.
                </li>
                <li>
                  <strong className="text-white">AI Limitations:</strong> AI technology has inherent limitations
                  and may occasionally produce unexpected or imperfect results.
                </li>
                <li>
                  <strong className="text-white">Continuous Improvement:</strong> We continuously work to improve
                  our AI, but results may vary between generations.
                </li>
                <li>
                  <strong className="text-white">Review Your Book:</strong> You are responsible for reviewing your
                  generated storybook before sharing or printing.
                </li>
              </ul>
            </section>

            {/* Token System and Payments */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">5. Token System and Payments</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Token Currency:</strong> Fable & Me uses a token system for generating
                  content. Tokens are purchased in AUD (Australian Dollars).
                </li>
                <li>
                  <strong className="text-white">Token Usage:</strong> Tokens are consumed when generating character
                  illustrations and book pages. Token costs are displayed before generation.
                </li>
                <li>
                  <strong className="text-white">Non-Refundable:</strong> Tokens are non-refundable once used for
                  generation, regardless of the output quality.
                </li>
                <li>
                  <strong className="text-white">Unused Tokens:</strong> Unused tokens do not expire and remain in
                  your account until used.
                </li>
                <li>
                  <strong className="text-white">Secure Payments:</strong> All payments are processed securely through
                  Stripe. We do not store your payment card details.
                </li>
                <li>
                  <strong className="text-white">Price Changes:</strong> We may change token pricing at any time.
                  Price changes do not affect previously purchased tokens.
                </li>
              </ul>
            </section>

            {/* Refund Policy */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">6. Refund Policy</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Digital Goods:</strong> Due to the nature of digital goods and
                  AI-generated content, token purchases are generally non-refundable.
                </li>
                <li>
                  <strong className="text-white">Exceptions:</strong> We may issue refunds at our discretion for:
                  <ul className="list-disc pl-6 mt-2 space-y-1">
                    <li>Technical failures that prevented content generation</li>
                    <li>Duplicate charges or billing errors</li>
                    <li>Significantly defective output (assessed case-by-case)</li>
                  </ul>
                </li>
                <li>
                  <strong className="text-white">Printed Books:</strong> For physical printed books, refunds or
                  reprints may be available for printing defects within 14 days of delivery.
                </li>
                <li>
                  <strong className="text-white">Contact Us:</strong> For refund requests, contact{" "}
                  <a href="mailto:support@fableandme.com" className="text-accent-gold hover:underline">
                    support@fableandme.com
                  </a>
                </li>
              </ul>
            </section>

            {/* Intellectual Property */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">7. Intellectual Property</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Your Content:</strong> You retain ownership of photos you upload.
                  You grant us a license to process them for the purpose of creating your storybook.
                </li>
                <li>
                  <strong className="text-white">Your Books:</strong> Your personalized storybooks are created for
                  your personal, non-commercial use. You may share them with family and friends.
                </li>
                <li>
                  <strong className="text-white">Our Content:</strong> Story templates, art styles, underlying
                  technology, and the Fable & Me brand remain our intellectual property.
                </li>
                <li>
                  <strong className="text-white">Restrictions:</strong> You may not sell, redistribute, or
                  commercially exploit your generated storybooks without our written permission.
                </li>
              </ul>
            </section>

            {/* Prohibited Uses */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">8. Prohibited Uses</h2>
              <p className="text-text-muted mb-4">You agree not to use Fable & Me to:</p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>Upload photos without proper consent or rights</li>
                <li>Create content featuring celebrities, public figures, or copyrighted characters</li>
                <li>Generate inappropriate, offensive, or harmful content</li>
                <li>Attempt to create photorealistic images for deception or fraud</li>
                <li>Violate any applicable laws or regulations</li>
                <li>Interfere with or disrupt the Service</li>
                <li>Circumvent security measures or access restrictions</li>
                <li>Use automated systems to access the Service without permission</li>
              </ul>
              <p className="text-text-muted mt-4">
                See our{" "}
                <Link href="/guidelines" className="text-accent-gold hover:underline">
                  Content Guidelines
                </Link>{" "}
                for detailed prohibited content rules.
              </p>
            </section>

            {/* Limitation of Liability */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">9. Limitation of Liability</h2>
              <p className="text-text-muted mb-4">
                <strong className="text-white">To the maximum extent permitted by law:</strong>
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  Fable & Me is provided &quot;as is&quot; and &quot;as available&quot; without warranties of any kind,
                  express or implied.
                </li>
                <li>
                  We do not warrant that the Service will be uninterrupted, error-free, or that AI-generated
                  content will meet your expectations.
                </li>
                <li>
                  <strong className="text-white">Our total liability for any claim arising from your use of the
                  Service shall not exceed the amount you paid to us in the 12 months preceding the claim.</strong>
                </li>
                <li>
                  We are not liable for any indirect, incidental, special, consequential, or punitive damages,
                  including loss of profits, data, or goodwill.
                </li>
                <li>
                  We are not responsible for how you use generated content or any consequences thereof.
                </li>
              </ul>
              <p className="text-text-muted mt-4">
                <em>Some jurisdictions do not allow limitation of certain warranties or damages, so some limitations
                may not apply to you.</em>
              </p>
            </section>

            {/* Indemnification */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">10. Indemnification</h2>
              <p className="text-text-muted">
                You agree to indemnify, defend, and hold harmless Fable & Me, its officers, directors, employees,
                and agents from any claims, damages, losses, liabilities, and expenses (including legal fees)
                arising from:
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-2 mt-4">
                <li>Your use of the Service</li>
                <li>Your violation of these Terms</li>
                <li>Your violation of any rights of another person or entity</li>
                <li>Photos or content you upload without proper consent</li>
                <li>Your distribution or use of generated storybooks</li>
              </ul>
            </section>

            {/* Dispute Resolution */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">11. Dispute Resolution</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Informal Resolution:</strong> Before filing any formal legal claim,
                  you agree to contact us and attempt to resolve the dispute informally for at least 30 days.
                </li>
                <li>
                  <strong className="text-white">Governing Law:</strong> These Terms are governed by the laws of
                  the State of Victoria, Australia.
                </li>
                <li>
                  <strong className="text-white">Jurisdiction:</strong> Any disputes that cannot be resolved
                  informally shall be submitted to the courts of Victoria, Australia.
                </li>
                <li>
                  <strong className="text-white">Class Action Waiver:</strong> You agree to resolve any disputes
                  with us on an individual basis and waive any right to participate in class actions.
                </li>
              </ul>
            </section>

            {/* Account Termination */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">12. Account Termination</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Your Right to Terminate:</strong> You may delete your account at
                  any time through your account settings.
                </li>
                <li>
                  <strong className="text-white">Our Right to Terminate:</strong> We may suspend or terminate your
                  account if you violate these Terms or for any other reason at our discretion.
                </li>
                <li>
                  <strong className="text-white">Effect of Termination:</strong> Upon termination, your access to
                  the Service will cease. Unused tokens are non-refundable upon termination.
                </li>
                <li>
                  <strong className="text-white">Data Deletion:</strong> Upon account deletion, your personal data
                  will be deleted in accordance with our{" "}
                  <Link href="/privacy" className="text-accent-gold hover:underline">
                    Privacy Policy
                  </Link>.
                </li>
              </ul>
            </section>

            {/* Changes to Terms */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">13. Changes to Terms</h2>
              <p className="text-text-muted">
                We may update these Terms from time to time. We will notify you of material changes by posting
                the new Terms on this page and updating the &quot;Last updated&quot; date. Your continued use of
                the Service after changes constitutes acceptance of the new Terms.
              </p>
            </section>

            {/* Contact */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">14. Contact Us</h2>
              <p className="text-text-muted">
                If you have questions about these Terms, please contact us at:{" "}
                <a href="mailto:legal@fableandme.com" className="text-accent-gold hover:underline">
                  legal@fableandme.com
                </a>
              </p>
            </section>

            {/* Australian Consumer Law Notice */}
            <section className="bg-accent-gold/10 border border-accent-gold/30 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-accent-gold mb-4">Australian Consumer Law Notice</h2>
              <p className="text-text-muted">
                Nothing in these Terms excludes, restricts, or modifies any consumer rights under the
                Australian Consumer Law (ACL) that cannot be excluded, restricted, or modified by agreement.
                If the ACL applies, our liability for breach of a guarantee that cannot be excluded is limited
                to re-supplying the services or paying the cost of re-supplying the services.
              </p>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
