import Image from "next/image";
import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";

export default function PricingPage() {
  const plans = [
    {
      tag: "Instant",
      name: "Digital book",
      price: "$14.20",
      ship: "no shipping",
      image: "/images/digital-book.jpg",
      items: [
        "Illustrated PDF and e-reader version",
        "Read on any screen in minutes",
        "3 free amendments",
      ],
      featured: false,
    },
    {
      tag: "Great value",
      name: "Softcover",
      price: "$23",
      ship: "+ shipping",
      image: "/images/softcover.jpg",
      items: [
        "Matte paperback for everyday reading",
        "Includes the digital copy",
        "3 free amendments",
      ],
      featured: false,
    },
    {
      tag: "Most loved",
      name: "Deluxe hardcover",
      price: "$34",
      ship: "+ shipping",
      image: "/images/deluxe-hardcover.jpg",
      items: [
        "Gold-foil hardcover, premium paper",
        "Personalised dedication page",
        "Includes the digital copy",
        "3 free amendments",
      ],
      featured: true,
    },
    {
      tag: "For gifting",
      name: "Treasure chest",
      price: "$119",
      ship: "+ shipping",
      image: "/images/treasure-chest.jpg",
      items: [
        "Deluxe hardcover in a keepsake box",
        "Character poster print",
        "Gift message and chosen delivery date",
        "3 free amendments",
      ],
      featured: false,
    },
  ];

  const printFaqs = [
    {
      q: "When will printed books be available?",
      a: "We are working hard to bring printed books to you soon. Join our newsletter to be notified when they launch!",
    },
    {
      q: "What paper quality do you use?",
      a: "Our softcover uses 170gsm matte art paper. Hardcover editions use premium 200gsm silk paper with a lay-flat binding.",
    },
    {
      q: "Do you ship internationally?",
      a: "Yes! We will ship worldwide. Shipping costs and delivery times vary by location.",
    },
    {
      q: "Can I order multiple copies?",
      a: "Absolutely! Perfect for grandparents, godparents, or keeping extras for yourself. Bulk discounts will be available.",
    },
  ];

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col">
      <Header theme="dark" />

      <main className="flex-1 py-16 px-6">
        <div className="max-w-6xl mx-auto">
          {/* Token CTA */}
          <div className="bg-gradient-to-r from-brand-purple to-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 mb-12 text-center">
            <h2 className="text-2xl font-bold text-white mb-2">Digital Books</h2>
            <p className="text-text-muted mb-4">
              Create instant digital storybooks with tokens. New accounts start with 15 free tokens - enough for your first book!
            </p>
            <Link
              href="/tokens"
              className="inline-block bg-accent-gold text-brand-dark font-bold px-8 py-3 rounded-full hover:bg-accent-gold/90 transition-colors no-underline"
            >
              Get Tokens
            </Link>
          </div>

          <div className="text-center mb-12">
            <h1 className="text-5xl font-black text-white mb-4">Printed Books</h1>
            <p className="text-xl text-text-muted max-w-2xl mx-auto">
              Coming soon! Turn your digital book into a beautiful printed keepsake.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`rounded-3xl flex flex-col overflow-hidden ${
                  plan.featured
                    ? "bg-brand-purple text-white border-2 border-accent-gold"
                    : "bg-brand-purple-light border border-brand-purple-muted text-white"
                }`}
              >
                <div
                  className={`h-[160px] overflow-hidden relative ${
                    plan.featured ? "bg-[#2A2470]" : "bg-brand-purple-muted"
                  }`}
                >
                  <Image
                    src={plan.image}
                    alt={plan.name}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 25vw"
                  />
                </div>
                <div className="p-6 flex flex-col gap-4 flex-1">
                  <span
                    className={`font-handwritten text-lg ${
                      plan.featured ? "text-accent-gold" : "text-accent-teal"
                    }`}
                  >
                    {plan.tag}
                  </span>
                  <h3 className="text-2xl font-black leading-tight">{plan.name}</h3>
                  <div className="flex items-baseline gap-2">
                    <strong className="font-display text-4xl">{plan.price}</strong>
                    <span className="text-sm text-text-muted">{plan.ship}</span>
                  </div>
                  {plan.items.map((item, i) => (
                    <span key={i} className="text-sm flex gap-2 items-start">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill={plan.featured ? "#F4C95D" : "#0F8C7A"}
                        className="shrink-0 mt-0.5"
                      >
                        <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
                      </svg>
                      {item}
                    </span>
                  ))}
                  <button
                    disabled
                    className="mt-auto text-center font-extrabold text-base py-4 rounded-full bg-brand-purple-muted text-text-muted cursor-not-allowed"
                  >
                    Coming soon
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Print FAQ Section */}
          <div className="mt-16">
            <h2 className="text-3xl font-black text-white text-center mb-8">
              Frequently Asked Questions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
              {printFaqs.map((faq, i) => (
                <div
                  key={i}
                  className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6"
                >
                  <h3 className="text-lg font-bold text-white mb-2">{faq.q}</h3>
                  <p className="text-text-muted">{faq.a}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Notify Me CTA */}
          <div className="mt-16 text-center">
            <div className="bg-gradient-to-r from-accent-teal/20 to-accent-gold/20 border border-accent-teal/30 rounded-2xl p-8 max-w-2xl mx-auto">
              <h2 className="text-2xl font-bold text-white mb-3">
                Be the first to know
              </h2>
              <p className="text-text-muted mb-6">
                Sign up to our newsletter and we will notify you when printed books launch.
              </p>
              <Link
                href="/#newsletter"
                className="inline-block bg-accent-teal text-white font-bold px-8 py-3 rounded-full hover:bg-accent-teal/90 transition-colors no-underline"
              >
                Join the waitlist
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
