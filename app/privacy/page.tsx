"use client";

import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import Link from "next/link";

export default function PrivacyPage() {
  const lastUpdated = "December 3, 2026";

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4">Privacy Policy</h1>
          <p className="text-text-muted mb-8">Last updated: {lastUpdated}</p>

          <div className="prose prose-invert max-w-none space-y-8">
            {/* Introduction */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">1. Introduction</h2>
              <p className="text-text-muted mb-4">
                Fable & Me (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) respects your privacy and is committed
                to protecting your personal information. This Privacy Policy explains how we collect, use, disclose,
                and safeguard your information when you use our AI-powered storybook creation service.
              </p>
              <p className="text-text-muted">
                We comply with the Australian Privacy Act 1988 (Cth) and the Australian Privacy Principles (APPs).
                By using Fable & Me, you consent to the practices described in this policy.
              </p>
            </section>

            {/* Children's Privacy - Prominent Section */}
            <section className="bg-accent-pink/10 border border-accent-pink/30 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-accent-pink mb-4">2. Children&apos;s Privacy</h2>
              <p className="text-text-muted mb-4">
                <strong className="text-white">Important:</strong> Fable & Me is designed to create storybooks featuring
                children, but our service is intended for use by adults (parents and guardians) only.
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Account Holders Must Be 18+:</strong> Only adults aged 18 and over
                  may create accounts and use our service.
                </li>
                <li>
                  <strong className="text-white">Parental Consent Required:</strong> When uploading photos of minors,
                  the uploader must confirm they are the parent/guardian or have obtained parental consent.
                </li>
                <li>
                  <strong className="text-white">We Do Not Knowingly Collect Children&apos;s Data Directly:</strong> We
                  do not knowingly collect personal information directly from children under 13 (or 16 in some regions).
                </li>
                <li>
                  <strong className="text-white">Photos of Children:</strong> Photos of children are uploaded by adults
                  with parental authority or consent. These photos are:
                  <ul className="list-disc pl-6 mt-2 space-y-1">
                    <li>Stored securely with encryption</li>
                    <li>Used only to generate storybook characters</li>
                    <li>Never shared with third parties</li>
                    <li>Deleted upon request or account deletion</li>
                  </ul>
                </li>
                <li>
                  <strong className="text-white">AI Processing:</strong> Photos are processed by AI to create
                  illustrated characters. Original photos are not published or made publicly accessible.
                </li>
              </ul>
            </section>

            {/* Information We Collect */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">3. Information We Collect</h2>

              <h3 className="text-lg font-bold text-white mt-4 mb-2">3.1 Information You Provide</h3>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Account Information:</strong> Email address, password (hashed),
                  and optional display name.
                </li>
                <li>
                  <strong className="text-white">Character Information:</strong> Names, ages, and other details
                  you provide about characters for your storybooks.
                </li>
                <li>
                  <strong className="text-white">Photos:</strong> Images you upload to create character illustrations.
                </li>
                <li>
                  <strong className="text-white">Story Content:</strong> Custom story descriptions, themes, and
                  preferences you provide.
                </li>
                <li>
                  <strong className="text-white">Payment Information:</strong> Processed securely by Stripe; we
                  only store transaction IDs and purchase history, not card details.
                </li>
                <li>
                  <strong className="text-white">Communications:</strong> Messages you send to our support team.
                </li>
              </ul>

              <h3 className="text-lg font-bold text-white mt-6 mb-2">3.2 Automatically Collected Information</h3>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>Device information (browser type, operating system)</li>
                <li>IP address and approximate location</li>
                <li>Usage data (pages visited, features used, timestamps)</li>
                <li>Cookies and similar technologies (see Section 7)</li>
              </ul>
            </section>

            {/* How We Use Information */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">4. How We Use Your Information</h2>
              <p className="text-text-muted mb-4">We use your information to:</p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Provide Our Service:</strong> Create personalized storybooks
                  using uploaded photos and preferences.
                </li>
                <li>
                  <strong className="text-white">Process Payments:</strong> Handle token purchases and transactions.
                </li>
                <li>
                  <strong className="text-white">Improve Our Service:</strong> Analyze usage patterns, fix bugs,
                  and enhance features.
                </li>
                <li>
                  <strong className="text-white">Customer Support:</strong> Respond to inquiries and provide assistance.
                </li>
                <li>
                  <strong className="text-white">Security:</strong> Detect and prevent fraud, abuse, and security threats.
                </li>
                <li>
                  <strong className="text-white">Legal Compliance:</strong> Comply with applicable laws and regulations.
                </li>
                <li>
                  <strong className="text-white">Communications:</strong> Send service-related notifications
                  (e.g., book completion, account updates).
                </li>
              </ul>
              <p className="text-text-muted mt-4">
                <strong className="text-white">We do not:</strong> Sell your personal information, use your photos
                for advertising, or share your data with third parties for their marketing purposes.
              </p>
            </section>

            {/* Third-Party Services */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">5. Third-Party Service Providers</h2>
              <p className="text-text-muted mb-4">
                We share information with the following third-party services, solely for providing our service:
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-3">
                <li>
                  <strong className="text-white">Supabase (Database & Storage):</strong> Stores account data,
                  character information, and uploaded photos. Located: Australia/US.
                  <a href="https://supabase.com/privacy" target="_blank" rel="noopener noreferrer"
                     className="text-accent-gold hover:underline ml-1">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <strong className="text-white">OpenAI (AI Processing):</strong> Processes photos to generate
                  character illustrations. Photos are sent for processing but not stored by OpenAI for training.
                  Located: US.
                  <a href="https://openai.com/privacy" target="_blank" rel="noopener noreferrer"
                     className="text-accent-gold hover:underline ml-1">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <strong className="text-white">Stripe (Payments):</strong> Processes payment transactions securely.
                  We do not receive or store your full card details.
                  <a href="https://stripe.com/privacy" target="_blank" rel="noopener noreferrer"
                     className="text-accent-gold hover:underline ml-1">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <strong className="text-white">Vercel (Hosting):</strong> Hosts our website and application.
                  <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer"
                     className="text-accent-gold hover:underline ml-1">
                    Privacy Policy
                  </a>
                </li>
                <li>
                  <strong className="text-white">Resend (Email):</strong> Sends transactional emails
                  (book completion, account notifications).
                  <a href="https://resend.com/privacy" target="_blank" rel="noopener noreferrer"
                     className="text-accent-gold hover:underline ml-1">
                    Privacy Policy
                  </a>
                </li>
              </ul>
            </section>

            {/* Data Retention */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">6. Data Retention</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Account Data:</strong> Retained while your account is active and
                  for up to 30 days after deletion for backup purposes.
                </li>
                <li>
                  <strong className="text-white">Original Photos:</strong> Stored while your account is active.
                  Deleted within 30 days of account deletion.
                </li>
                <li>
                  <strong className="text-white">Generated Storybooks:</strong> Stored while your account is active.
                  Deleted upon account deletion.
                </li>
                <li>
                  <strong className="text-white">Transaction Records:</strong> Retained for 7 years as required
                  for tax and legal purposes.
                </li>
                <li>
                  <strong className="text-white">Support Communications:</strong> Retained for 2 years to improve
                  customer service.
                </li>
              </ul>
            </section>

            {/* Cookies */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">7. Cookies and Tracking</h2>
              <p className="text-text-muted mb-4">We use cookies and similar technologies for:</p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Essential Cookies:</strong> Required for authentication and
                  security (session management, CSRF protection).
                </li>
                <li>
                  <strong className="text-white">Preference Cookies:</strong> Remember your settings and preferences.
                </li>
                <li>
                  <strong className="text-white">Analytics:</strong> We may use anonymous analytics to understand
                  how users interact with our service (no personal data tracked).
                </li>
              </ul>
              <p className="text-text-muted mt-4">
                You can control cookies through your browser settings. Disabling essential cookies may affect
                the functionality of our service.
              </p>
            </section>

            {/* Your Rights */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">8. Your Privacy Rights</h2>
              <p className="text-text-muted mb-4">
                Under the Australian Privacy Act and applicable laws, you have the right to:
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Access:</strong> Request a copy of personal information we hold about you.
                </li>
                <li>
                  <strong className="text-white">Correction:</strong> Request correction of inaccurate or incomplete
                  information.
                </li>
                <li>
                  <strong className="text-white">Deletion:</strong> Request deletion of your account and associated
                  personal information.
                </li>
                <li>
                  <strong className="text-white">Data Portability:</strong> Request your data in a portable format.
                </li>
                <li>
                  <strong className="text-white">Withdraw Consent:</strong> Withdraw consent for processing where
                  consent is the legal basis.
                </li>
                <li>
                  <strong className="text-white">Complaint:</strong> Lodge a complaint with the Office of the
                  Australian Information Commissioner (OAIC).
                </li>
              </ul>
              <p className="text-text-muted mt-4">
                To exercise these rights, visit your{" "}
                <Link href="/account" className="text-accent-gold hover:underline">
                  Account Settings
                </Link>{" "}
                or contact us at{" "}
                <a href="mailto:privacy@fableandme.com" className="text-accent-gold hover:underline">
                  privacy@fableandme.com
                </a>
              </p>
            </section>

            {/* Data Security */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">9. Data Security</h2>
              <p className="text-text-muted mb-4">We protect your data through:</p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Encryption:</strong> All data is encrypted in transit (TLS 1.3)
                  and at rest.
                </li>
                <li>
                  <strong className="text-white">Access Controls:</strong> Strict access controls and authentication
                  for all systems.
                </li>
                <li>
                  <strong className="text-white">Secure Storage:</strong> Photos and personal data stored in secure,
                  access-controlled cloud infrastructure.
                </li>
                <li>
                  <strong className="text-white">Regular Audits:</strong> Periodic security reviews and updates.
                </li>
                <li>
                  <strong className="text-white">Password Hashing:</strong> Passwords are hashed using industry-standard
                  algorithms (bcrypt).
                </li>
              </ul>
              <p className="text-text-muted mt-4">
                While we implement robust security measures, no system is completely secure. Please contact us
                immediately if you suspect unauthorized access to your account.
              </p>
            </section>

            {/* Data Breach */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">10. Data Breach Response</h2>
              <p className="text-text-muted">
                In the event of a data breach that may cause serious harm to affected individuals, we will:
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-2 mt-4">
                <li>Notify the OAIC within 30 days as required by the Notifiable Data Breaches scheme</li>
                <li>Notify affected individuals as soon as practicable</li>
                <li>Take steps to contain the breach and mitigate harm</li>
                <li>Provide information about steps individuals can take to protect themselves</li>
              </ul>
            </section>

            {/* International Transfers */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">11. International Data Transfers</h2>
              <p className="text-text-muted">
                Your data may be transferred to and processed in countries outside Australia, including the
                United States, where our service providers (OpenAI, Stripe) are located. These transfers are
                necessary to provide our service. We ensure appropriate safeguards are in place, including
                selecting providers with strong privacy practices and contractual protections.
              </p>
            </section>

            {/* Changes to Policy */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">12. Changes to This Policy</h2>
              <p className="text-text-muted">
                We may update this Privacy Policy from time to time. We will notify you of material changes by
                posting the new policy on this page and updating the &quot;Last updated&quot; date. For significant
                changes, we may also send an email notification. Your continued use of the Service after changes
                constitutes acceptance of the updated policy.
              </p>
            </section>

            {/* Contact */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">13. Contact Us</h2>
              <p className="text-text-muted mb-4">
                If you have questions about this Privacy Policy or our data practices, please contact us:
              </p>
              <ul className="list-none text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Email:</strong>{" "}
                  <a href="mailto:privacy@fableandme.com" className="text-accent-gold hover:underline">
                    privacy@fableandme.com
                  </a>
                </li>
                <li>
                  <strong className="text-white">General Inquiries:</strong>{" "}
                  <a href="mailto:hello@fableandme.com" className="text-accent-gold hover:underline">
                    hello@fableandme.com
                  </a>
                </li>
              </ul>
            </section>

            {/* OAIC Notice */}
            <section className="bg-accent-gold/10 border border-accent-gold/30 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-accent-gold mb-4">Office of the Australian Information Commissioner</h2>
              <p className="text-text-muted mb-4">
                If you are not satisfied with our response to a privacy concern, you may contact the OAIC:
              </p>
              <ul className="list-none text-text-muted space-y-1">
                <li><strong className="text-white">Website:</strong>{" "}
                  <a href="https://www.oaic.gov.au" target="_blank" rel="noopener noreferrer"
                     className="text-accent-gold hover:underline">
                    www.oaic.gov.au
                  </a>
                </li>
                <li><strong className="text-white">Phone:</strong> 1300 363 992</li>
                <li><strong className="text-white">Email:</strong> enquiries@oaic.gov.au</li>
              </ul>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
