"use client";

import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import Link from "next/link";

export default function GuidelinesPage() {
  const lastUpdated = "December 3, 2026";

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-black text-white mb-4">Content Guidelines</h1>
          <p className="text-text-muted mb-8">Last updated: {lastUpdated}</p>

          <div className="prose prose-invert max-w-none space-y-8">
            {/* Introduction */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Our Commitment</h2>
              <p className="text-text-muted">
                Fable & Me creates personalized storybooks for families. We are committed to providing a safe,
                positive, and appropriate experience for all users. These guidelines help ensure that all
                content on our platform meets our standards for children&apos;s stories.
              </p>
            </section>

            {/* Photo Requirements */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Photo Requirements</h2>

              <h3 className="text-lg font-bold text-green-400 mt-4 mb-2">✓ Acceptable Photos</h3>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>Clear, well-lit photos of family members (with consent)</li>
                <li>Photos of your pets</li>
                <li>Photos where the subject is clearly visible</li>
                <li>Casual, everyday photos (don&apos;t need to be professional)</li>
                <li>Photos appropriate for a children&apos;s storybook</li>
              </ul>

              <h3 className="text-lg font-bold text-red-400 mt-6 mb-2">✗ Prohibited Photos</h3>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Without Consent:</strong> Photos of anyone without their permission
                  (or parental permission for minors)
                </li>
                <li>
                  <strong className="text-white">Celebrities & Public Figures:</strong> Photos of famous people,
                  politicians, athletes, actors, etc.
                </li>
                <li>
                  <strong className="text-white">Copyrighted Characters:</strong> Disney characters, superheroes,
                  cartoon characters, or any licensed IP
                </li>
                <li>
                  <strong className="text-white">Inappropriate Content:</strong> Any photos containing nudity,
                  violence, weapons, drugs, or adult themes
                </li>
                <li>
                  <strong className="text-white">AI-Generated Faces:</strong> Deepfakes or AI-generated images
                  of real people
                </li>
                <li>
                  <strong className="text-white">Group Photos for Single Characters:</strong> Photos with multiple
                  people where you want to use just one (crop first)
                </li>
              </ul>
            </section>

            {/* Story Content */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Story Content Guidelines</h2>

              <h3 className="text-lg font-bold text-green-400 mt-4 mb-2">✓ Appropriate Story Themes</h3>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>Adventure and exploration</li>
                <li>Friendship and kindness</li>
                <li>Family and love</li>
                <li>Learning and discovery</li>
                <li>Courage and overcoming challenges</li>
                <li>Imagination and creativity</li>
                <li>Nature and animals</li>
                <li>Sports and teamwork</li>
              </ul>

              <h3 className="text-lg font-bold text-red-400 mt-6 mb-2">✗ Prohibited Story Content</h3>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>Violence, gore, or harm to people or animals</li>
                <li>Scary or horror content inappropriate for children</li>
                <li>Bullying, harassment, or discrimination</li>
                <li>Adult themes, romance, or suggestive content</li>
                <li>Illegal activities or substance use</li>
                <li>Hate speech or discriminatory language</li>
                <li>Religious proselytizing or political content</li>
                <li>Content that could embarrass or harm the subject</li>
              </ul>
            </section>

            {/* Consent Requirements */}
            <section className="bg-accent-pink/10 border border-accent-pink/30 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-accent-pink mb-4">Consent Requirements</h2>
              <p className="text-text-muted mb-4">
                <strong className="text-white">Before uploading any photo, you must have proper consent:</strong>
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-3">
                <li>
                  <strong className="text-white">Your Own Photo:</strong> You can upload photos of yourself.
                </li>
                <li>
                  <strong className="text-white">Your Children:</strong> As a parent or legal guardian, you can
                  upload photos of your minor children.
                </li>
                <li>
                  <strong className="text-white">Other Adults:</strong> You must have explicit permission from
                  the person pictured.
                </li>
                <li>
                  <strong className="text-white">Other People&apos;s Children:</strong> You must have written
                  consent from their parent or legal guardian.
                </li>
                <li>
                  <strong className="text-white">Your Pets:</strong> You can upload photos of pets you own or care for.
                </li>
              </ul>
              <p className="text-text-muted mt-4 p-3 bg-brand-dark/50 rounded-lg">
                <strong className="text-accent-gold">Remember:</strong> You are legally responsible for ensuring
                you have proper consent for all photos you upload. Uploading photos without consent may result
                in account suspension and potential legal consequences.
              </p>
            </section>

            {/* AI Limitations */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Understanding AI Limitations</h2>
              <p className="text-text-muted mb-4">
                Our AI creates artistic illustrations inspired by your photos. Please understand:
              </p>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Artistic Interpretation:</strong> Characters are stylized
                  illustrations, not photorealistic reproductions.
                </li>
                <li>
                  <strong className="text-white">Likeness May Vary:</strong> The AI captures general features
                  but may not perfectly match the original photo.
                </li>
                <li>
                  <strong className="text-white">Style Consistency:</strong> All characters in your book will
                  share the same artistic style for visual harmony.
                </li>
                <li>
                  <strong className="text-white">Regeneration Available:</strong> If you&apos;re not satisfied,
                  you can regenerate illustrations (tokens required).
                </li>
                <li>
                  <strong className="text-white">Review Your Book:</strong> Always review your generated book
                  before sharing or printing.
                </li>
              </ul>
            </section>

            {/* Content Moderation */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Content Moderation</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Automated Screening:</strong> Photos may be automatically
                  screened for inappropriate content.
                </li>
                <li>
                  <strong className="text-white">Manual Review:</strong> We may manually review content that
                  is flagged or reported.
                </li>
                <li>
                  <strong className="text-white">Content Removal:</strong> We reserve the right to remove any
                  content that violates these guidelines.
                </li>
                <li>
                  <strong className="text-white">Account Action:</strong> Violations may result in warning,
                  suspension, or permanent ban.
                </li>
              </ul>
            </section>

            {/* Reporting */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Reporting Violations</h2>
              <p className="text-text-muted mb-4">
                If you believe content on Fable & Me violates these guidelines, please report it:
              </p>
              <ul className="list-none text-text-muted space-y-2">
                <li>
                  <strong className="text-white">Email:</strong>{" "}
                  <a href="mailto:report@fableandme.com" className="text-accent-gold hover:underline">
                    report@fableandme.com
                  </a>
                </li>
                <li>
                  <strong className="text-white">Include:</strong> Description of the concern and any relevant details
                </li>
              </ul>
              <p className="text-text-muted mt-4">
                We take all reports seriously and will investigate promptly.
              </p>
            </section>

            {/* Takedown Requests */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Takedown Requests</h2>
              <p className="text-text-muted mb-4">
                If you believe your photo or likeness has been used without your consent:
              </p>
              <ol className="list-decimal pl-6 text-text-muted space-y-2">
                <li>
                  Email{" "}
                  <a href="mailto:legal@fableandme.com" className="text-accent-gold hover:underline">
                    legal@fableandme.com
                  </a>{" "}
                  with &quot;Takedown Request&quot; in the subject line
                </li>
                <li>Provide your full name and contact information</li>
                <li>Describe the content and how to identify it (if known)</li>
                <li>Explain why you believe it violates your rights</li>
                <li>Include a statement that you have a good faith belief the use is unauthorized</li>
              </ol>
              <p className="text-text-muted mt-4">
                We will investigate and respond within 48 hours for urgent requests.
              </p>
            </section>

            {/* Best Practices */}
            <section className="bg-accent-gold/10 border border-accent-gold/30 rounded-2xl p-6">
              <h2 className="text-xl font-bold text-accent-gold mb-4">Tips for Best Results</h2>
              <ul className="list-disc pl-6 text-text-muted space-y-2">
                <li>Use clear, front-facing photos with good lighting</li>
                <li>Avoid photos with sunglasses, hats, or face coverings</li>
                <li>Crop group photos to show only the intended subject</li>
                <li>Use recent photos for the most accurate likeness</li>
                <li>Provide accurate ages for proper character proportions</li>
                <li>Review generated content before sharing with others</li>
                <li>Contact support if you have questions about what&apos;s allowed</li>
              </ul>
            </section>

            {/* Links */}
            <section className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <h2 className="text-xl font-bold text-white mb-4">Related Policies</h2>
              <ul className="list-none text-text-muted space-y-2">
                <li>
                  <Link href="/terms" className="text-accent-gold hover:underline">
                    Terms of Service →
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="text-accent-gold hover:underline">
                    Privacy Policy →
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="text-accent-gold hover:underline">
                    Contact Us →
                  </Link>
                </li>
              </ul>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
