import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";

const faqs = [
  {
    q: "What are tokens and how do they work?",
    a: "Tokens are used to generate AI illustrations. Each character illustration or book page costs 1 token. New accounts start with 5 free tokens. You can purchase more tokens or redeem coupon codes.",
  },
  {
    q: "How much does a book cost?",
    a: "A typical 10-page book uses about 11 tokens (1 for cover + 10 for interior pages). Token packs start at $9.99 AUD for 60 tokens during beta. Character illustrations are reusable - once created, they can appear in unlimited future books at no extra cost.",
  },
  {
    q: "How does the character transformation work?",
    a: "Upload a clear, front-facing photo of each person. Our AI creates a storybook character that maintains their likeness while fitting perfectly into the chosen art style.",
  },
  {
    q: "How many characters can I include in one book?",
    a: "Each book can feature up to 5 characters - perfect for the whole family including pets!",
  },
  {
    q: "What age range are the books suitable for?",
    a: "Our stories are designed for children aged 3-10, with different art styles suited to different age groups.",
  },
  {
    q: "How long does it take to generate a book?",
    a: "Digital book generation typically takes 2-5 minutes depending on the number of pages. You can close your browser - generation continues in the background and you'll receive an email when it's ready.",
  },
  {
    q: "Can I make changes after I've created my book?",
    a: "Yes! Each completed book includes 3 free edits. After that, each page regeneration costs 1 token. You can describe what changes you want and our AI will update the image while keeping your characters looking the same.",
  },
  {
    q: "What if I'm not happy with the character transformation?",
    a: "You can regenerate the character illustration with adjusted settings. If you're still not satisfied, contact us and we'll help make it right.",
  },
  {
    q: "Are the photos stored securely?",
    a: "Yes, all photos are encrypted and stored securely. We never share your images with third parties. You can delete your account and all data at any time from Account Settings.",
  },
  {
    q: "Do tokens expire?",
    a: "No, tokens never expire. Use them whenever you're ready to create.",
  },
  {
    q: "How do I edit a completed book?",
    a: "Open any completed book and click the Edit button. You can describe changes you want (like 'make the sky more blue' or 'add more stars') and regenerate individual pages. The first 3 edits per book are free!",
  },
  {
    q: "Can I create my own custom story?",
    a: "Yes! Choose 'Create Your Own Story' on the create page. Describe your story idea, choose an art style, and our AI will write and illustrate a unique book just for your family.",
  },
];

export default function FAQPage() {
  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-16 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h1 className="text-5xl font-black text-white mb-4">
              Frequently Asked Questions
            </h1>
            <p className="text-xl text-text-muted">
              Everything you need to know about creating your storybook.
            </p>
          </div>

          <div className="space-y-6">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6"
              >
                <h3 className="text-lg font-bold text-white mb-3">{faq.q}</h3>
                <p className="text-text-muted">{faq.a}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-text-muted mb-4">Still have questions?</p>
            <a
              href="mailto:hello@fableandme.com"
              className="inline-block bg-accent-gold text-brand-dark font-extrabold px-8 py-4 rounded-full"
            >
              Contact us
            </a>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
