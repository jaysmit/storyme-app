import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";

const faqCategories = [
  {
    title: "Getting Started",
    icon: "✨",
    faqs: [
      {
        q: "What is Fable & Me?",
        a: "Fable & Me lets you create personalized picture books where your family members become the illustrated heroes. Upload photos of your kids, grandparents, or even pets, and our AI transforms them into storybook characters.",
      },
      {
        q: "How does the character transformation work?",
        a: "Upload a clear, front-facing photo of each person. Our AI creates a storybook character that maintains their likeness while fitting perfectly into the chosen art style.",
      },
      {
        q: "What age range are the books suitable for?",
        a: "Our stories are designed for children aged 3-10, with different art styles suited to different age groups. Custom stories let you choose the reading level.",
      },
      {
        q: "How many characters can I include in one book?",
        a: "Each book can feature up to 5 characters - perfect for the whole family including pets!",
      },
    ],
  },
  {
    title: "Tokens & Pricing",
    icon: "🪙",
    faqs: [
      {
        q: "What are tokens and how do they work?",
        a: "Tokens are used to generate AI illustrations. Each character illustration or book page costs 1 token. New accounts start with 15 free tokens - enough to create your first complete book! You can purchase more tokens or redeem coupon codes.",
      },
      {
        q: "How much does a book cost?",
        a: "A typical 10-page book uses about 11 tokens (1 for cover + 10 for interior pages). Token packs start at $9.99 AUD for 60 tokens during beta. Character illustrations are reusable - once created, they can appear in unlimited future books at no extra cost.",
      },
      {
        q: "Do tokens expire?",
        a: "No, tokens never expire. Use them whenever you are ready to create.",
      },
      {
        q: "Where can I see my purchase history?",
        a: "Go to Account Settings and click 'View Transaction History' to see all your token purchases and usage. You can also access this from the menu dropdown.",
      },
      {
        q: "What is your refund policy?",
        a: "If you are not satisfied with your purchase, contact us within 7 days and we will work with you to make it right. This may include regenerating images or issuing a refund.",
      },
    ],
  },
  {
    title: "Creating Books",
    icon: "📚",
    faqs: [
      {
        q: "How long does it take to generate a book?",
        a: "Digital book generation typically takes 2-5 minutes depending on the number of pages. You can close your browser - generation continues in the background and you will receive an email when it is ready.",
      },
      {
        q: "Can I create my own custom story?",
        a: "Yes! Choose 'Create Your Own Story' on the create page. Describe your story idea, choose an art style, and our AI will write and illustrate a unique book just for your family.",
      },
      {
        q: "Can I make changes after I have created my book?",
        a: "Yes! Each completed book includes 3 free edits. After that, each page regeneration costs 1 token. You can describe what changes you want and our AI will update the image while keeping your characters looking the same.",
      },
      {
        q: "How do I edit a completed book?",
        a: "Open any completed book and click the Edit button. You can describe changes you want (like 'make the sky more blue' or 'add more stars') and regenerate individual pages. The first 3 edits per book are free!",
      },
      {
        q: "What if I am not happy with the character transformation?",
        a: "You can regenerate the character illustration with adjusted settings. If you are still not satisfied, contact us and we will help make it right.",
      },
    ],
  },
  {
    title: "Privacy & Security",
    icon: "🔒",
    faqs: [
      {
        q: "Are the photos stored securely?",
        a: "Yes, all photos are encrypted and stored securely. We never share your images with third parties. You can delete your account and all data at any time from Account Settings.",
      },
      {
        q: "Who can see my books?",
        a: "Your books are private by default. Only you can see them when logged in. We plan to add sharing features in the future, but you will always control who sees your creations.",
      },
      {
        q: "How do I delete my data?",
        a: "Go to Account Settings and scroll to the Danger Zone. You can delete your entire account and all associated data permanently. You can also delete individual characters or books.",
      },
      {
        q: "Do you use my photos to train AI?",
        a: "No. Your photos are used only to generate your characters and are not used to train any AI models. Your privacy is paramount.",
      },
    ],
  },
  {
    title: "Printed Books",
    icon: "🎁",
    faqs: [
      {
        q: "Can I order a printed copy?",
        a: "Printed books are coming soon! We are working on beautiful hardcover and softcover options. Join our newsletter to be notified when they launch.",
      },
      {
        q: "What paper quality will you use?",
        a: "Our softcover will use 170gsm matte art paper. Hardcover editions will use premium 200gsm silk paper with a lay-flat binding.",
      },
      {
        q: "Will you ship internationally?",
        a: "Yes! We will ship worldwide when printed books launch. Shipping costs and delivery times will vary by location.",
      },
    ],
  },
];

export default function FAQPage() {
  // Generate FAQ schema for rich snippets
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqCategories.flatMap(category =>
      category.faqs.map(faq => ({
        "@type": "Question",
        "name": faq.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.a
        }
      }))
    )
  };

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <Header theme="dark" />

      <main className="flex-1 py-16 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl font-black text-white mb-4">
              Frequently Asked Questions
            </h1>
            <p className="text-xl text-text-muted">
              Everything you need to know about creating your storybook.
            </p>
          </div>

          {/* Quick Links */}
          <div className="flex flex-wrap justify-center gap-3 mb-12">
            {faqCategories.map((category) => (
              <a
                key={category.title}
                href={`#${category.title.toLowerCase().replace(/\s+/g, "-")}`}
                className="px-4 py-2 bg-brand-purple-light border border-brand-purple-muted rounded-full text-white hover:bg-brand-purple-muted transition-colors text-sm"
              >
                {category.icon} {category.title}
              </a>
            ))}
          </div>

          {/* FAQ Categories */}
          <div className="space-y-12">
            {faqCategories.map((category) => (
              <section
                key={category.title}
                id={category.title.toLowerCase().replace(/\s+/g, "-")}
                className="scroll-mt-20"
              >
                <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                  <span className="text-3xl">{category.icon}</span>
                  {category.title}
                </h2>
                <div className="space-y-4">
                  {category.faqs.map((faq, i) => (
                    <div
                      key={i}
                      className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6"
                    >
                      <h3 className="text-lg font-bold text-white mb-3">
                        {faq.q}
                      </h3>
                      <p className="text-text-muted">{faq.a}</p>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>

          {/* Contact CTA */}
          <div className="mt-16 text-center">
            <div className="bg-gradient-to-r from-brand-purple to-brand-purple-light border border-brand-purple-muted rounded-2xl p-8">
              <h2 className="text-2xl font-bold text-white mb-3">
                Still have questions?
              </h2>
              <p className="text-text-muted mb-6">
                We are here to help! Reach out and we will get back to you as soon as possible.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/contact"
                  className="inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full hover:bg-accent-gold/90 transition-colors no-underline"
                >
                  Contact Us
                </Link>
                <a
                  href="mailto:hello@fableandme.com"
                  className="inline-block border-2 border-white text-white font-extrabold px-8 py-4 rounded-full hover:bg-white/10 transition-colors no-underline"
                >
                  Email Us
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
