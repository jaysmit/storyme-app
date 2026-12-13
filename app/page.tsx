import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";
import TotalUsersCounter from "@/components/TotalUsersCounter";
import MessageSentToast from "@/components/MessageSentToast";

// Blur placeholder for hero images (tiny base64 for instant visual feedback)
const heroBlurDataURL = "data:image/jpeg;base64,/9j/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAAIAAoDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAAUG/8QAHxAAAQQCAgMAAAAAAAAAAAAAAQACAxEEIQUSFEFx/8QAFQEBAQAAAAAAAAAAAAAAAAAAAwT/xAAXEQADAQAAAAAAAAAAAAAAAAAAAREx/9oADAMBAAIRAxEAPwCxzzcxwk8iOOTDBJA2dWKJofVnHx8J3db4hv08IinVuixNYf/Z";

const artStyles = [
  {
    slug: "enchanted-glow",
    name: "Enchanted glow",
    desc: "Our signature look. Rich painted light, golden sparkles and starry skies — pure bedtime wonder.",
    ages: "3–10",
    image: "/images/styles/enchanted-glow.jpg",
  },
  {
    slug: "watercolour-dream",
    name: "Watercolour dream",
    desc: "Soft washes and pastel skies that melt into the page. Gentle, calm and dreamy.",
    ages: "0–5",
    image: "/images/styles/watercolour-dream.jpg",
  },
  {
    slug: "pencil-sketch",
    name: "Pencil sketch",
    desc: "Hand-drawn graphite on cream paper, like an illustrator's sketchbook come to life.",
    ages: "3–10",
    image: "/images/styles/pencil-sketch.jpg",
  },
  {
    slug: "3d-animated",
    name: "3D animated",
    desc: "Cinematic, glossy and bursting with colour, like stepping into an animated film.",
    ages: "4–10",
    image: "/images/styles/3d-animated.jpg",
  },
  {
    slug: "paper-cut",
    name: "Paper-cut",
    desc: "Layered paper and felt with real depth and texture, like a handmade pop-up book.",
    ages: "2–8",
    image: "/images/styles/paper-cut.jpg",
  },
  {
    slug: "toy-bricks",
    name: "Toy bricks",
    desc: "A whole world built from bright toy bricks — castles, dragons and all.",
    ages: "3–10",
    image: "/images/styles/toy-bricks.jpg",
  },
  {
    slug: "shadow-silhouette",
    name: "Shadow silhouette",
    desc: "Bold black silhouettes against a glowing sunset sky, like a shadow-puppet show.",
    ages: "3–10",
    image: "/images/styles/shadow-silhouette.jpg",
  },
  {
    slug: "claymation",
    name: "Claymation",
    desc: "Hand-sculpted stop-motion clay miniatures with that charming handmade feel.",
    ages: "3–10",
    image: "/images/styles/claymation.jpg",
  },
  {
    slug: "anime-adventure",
    name: "Anime adventure",
    desc: "Expressive 2D anime style with bold colours and dynamic action poses.",
    ages: "6–12",
    image: "/images/styles/anime-adventure.jpg",
  },
  {
    slug: "pixel-adventure",
    name: "Pixel adventure",
    desc: "Retro 16-bit pixel art that looks like a classic video game come to life.",
    ages: "5–12",
    image: "/images/styles/pixel-adventure.jpg",
  },
  {
    slug: "comic-book",
    name: "Comic book",
    desc: "Bold inked lines, Ben-Day dots and action panels like a classic adventure comic.",
    ages: "6–12",
    image: "/images/styles/comic-book.jpg",
  },
];

const stories = [
  {
    slug: "dragon-castle-valley",
    title: "The Dragon of Castle Valley",
    tagline: "A dragon guards the road to the glowing castle. Only a brave crew can win their way past.",
    cast: "4 parts",
    image: "/images/the-dragon-of-castle-valley.jpg",
  },
  {
    slug: "fairy-glade",
    title: "The Fairy Glade",
    tagline: "Follow the fireflies past the mushroom houses to a glade where the fairies are waiting.",
    cast: "4 parts",
    image: "/images/the-fairy-glade.jpg",
  },
  {
    slug: "grand-final-day",
    title: "Grand Final Day",
    tagline: "One game, one final siren, and a whole family in the stands cheering.",
    cast: "5 parts",
    image: "/images/grand-final-day.jpg",
  },
  {
    slug: "cloud-ship",
    title: "Captain of the Cloud Ship",
    tagline: "Your little one takes the helm of a flying ship, with family as the crew.",
    cast: "4 parts",
    image: "/images/captain-of-the-cloud-ship.jpg",
  },
  {
    slug: "super-squad",
    title: "The Super Squad and the Sorceress",
    tagline: "A cheeky sorceress is turning the city upside down. Time to suit up.",
    cast: "4 parts",
    image: "/images/the-super-squad-and-the-sorceress.jpg",
  },
  {
    slug: "galaxy-road-trip",
    title: "The Great Galaxy Road Trip",
    tagline: "An old rocket turns out to be the fastest ride in the galaxy — and home before bedtime.",
    cast: "4 parts",
    image: "/images/the-great-galaxy-road-trip.jpg",
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Toast for contact form success */}
      <Suspense fallback={null}>
        <MessageSentToast />
      </Suspense>

      {/* Header */}
      <div className="relative bg-cream-light">
        <Header theme="light" />
      </div>

      <main id="main-content">
        {/* Hero Section */}
        <div className="relative bg-cream-light">
          <section className="relative flex flex-col lg:flex-row items-center gap-6 lg:gap-16 px-6 md:px-20 py-8 lg:py-20">
          <div className="flex flex-col gap-4 lg:gap-6 lg:max-w-[560px] lg:flex-1 z-10">
            <span className="self-start font-handwritten text-lg lg:text-xl text-accent-rust -rotate-3">
              Once upon a time, starring…
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-[68px] leading-tight lg:leading-none font-black tracking-tight text-text-dark">
              Your child,{" "}
              <span className="italic text-accent-rust">the hero</span> of their
              very own tale.
            </h1>

            {/* Mobile Hero Image - Below title */}
            <div className="lg:hidden relative w-full aspect-[4/3] rounded-2xl overflow-hidden shadow-xl my-2">
              <Image
                src="/images/hero-optimized.jpg"
                alt="Personalized storybook preview"
                fill
                priority
                placeholder="blur"
                blurDataURL={heroBlurDataURL}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 580px"
                className="object-cover"
              />
              {/* Sparkle decoration */}
              <div className="absolute -top-2 -right-2 w-10 h-10 z-10">
                <svg viewBox="0 0 64 64" fill="none">
                  <path d="M32 0l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" fill="#F4C95D" />
                </svg>
              </div>
            </div>

            {/* Description */}
            <p className="text-base lg:text-lg leading-relaxed text-text-dark-muted max-w-[440px]">
              Write your story, pick your crew, choose your art style and watch
              magic happen. Every step is free to explore until you're
              spellbound.
            </p>

            <div className="flex gap-3 items-center flex-wrap">
              <Link
                href="/create/custom"
                className="bg-accent-gold text-brand-dark no-underline font-extrabold text-base lg:text-lg px-5 lg:px-7 py-3 lg:py-4 rounded-full flex items-center gap-2 shadow-lg hover:bg-accent-gold-light transition-colors"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="hidden sm:block"
                >
                  <path d="m15 4-11 11 5 5 11-11z" />
                  <path d="M18 2v2M22 6h-2M20 2l-1 1" />
                </svg>
                Get started
              </Link>
            </div>

            {/* Trust badges - smaller on mobile */}
            <div className="flex flex-col gap-1.5 lg:gap-2 text-xs lg:text-sm font-bold text-text-dark-muted">
              <span className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#0F8C7A">
                  <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
                </svg>
                Free preview · Up to 5 heroes per book
              </span>
              <span className="flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="#0F8C7A">
                  <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
                </svg>
                Printed and at your door in 7 days
              </span>
            </div>

            {/* Total users counter */}
            <TotalUsersCounter className="mt-2" />
          </div>

          {/* Hero Image - Desktop only */}
          <div className="hidden lg:flex flex-1 items-center justify-center">
            <div className="relative w-full max-w-[770px]">
              {/* Decorative sparkles */}
              <div className="absolute -top-8 -left-8 w-20 h-20 z-10">
                <svg viewBox="0 0 64 64" fill="none">
                  <path
                    d="M32 0l4 14 14 4-14 4-4 14-4-14-14-4 14-4z"
                    fill="#F4C95D"
                  />
                </svg>
              </div>
              <div className="absolute -bottom-4 -right-4 w-12 h-12 z-10">
                <svg viewBox="0 0 64 64" fill="none">
                  <path
                    d="M32 0l4 14 14 4-14 4-4 14-4-14-14-4 14-4z"
                    fill="#B8431F"
                  />
                </svg>
              </div>

              {/* Main image */}
              <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border-4 border-white/50 relative">
                <Image
                  src="/images/hero-desktop.jpg"
                  alt="Personalized storybook preview"
                  fill
                  priority
                  placeholder="blur"
                  blurDataURL={heroBlurDataURL}
                  sizes="(max-width: 1200px) 50vw, 770px"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Step 1: Gather your crew */}
      <section className="relative bg-brand-teal text-white px-6 md:px-20 py-24">
        <div className="max-w-[760px]">
          <span className="font-handwritten text-3xl font-bold text-accent-teal-light">
            Step 1 · Gather your crew
          </span>
          <h2 className="mt-4 text-4xl md:text-[56px] font-black tracking-tight leading-tight">
            Every great quest needs a crew.
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-[#CDE6E2]">
            Upload one clear photo of each person — siblings, best mates, Nan
            and even the dog. We turn every photo into a storybook character
            who still looks just like them.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { name: "Mia", photo: "/images/mia-photo.jpg", character: "/images/mia-storybook.jpg", role: "Hero" },
            { name: "Leo", photo: "/images/leo-photo.jpg", character: "/images/leo-storybook.jpg", role: "Hero" },
            { name: "Nan", photo: "/images/nan-photo.jpg", character: "/images/nan-storybook.jpg", role: "Hero" },
            { name: "Pip", photo: "/images/pip-photo.jpg", character: "/images/pip-storybook.jpg", role: "The family dog" },
          ].map((char) => (
            <div
              key={char.name}
              className="bg-cream rounded-[28px] p-4 flex flex-col gap-4 shadow-xl"
            >
              <div className="relative grid grid-cols-2 gap-2">
                {/* Photo */}
                <div className="h-48 rounded-2xl overflow-hidden bg-[#EFE3C8] border-2 border-[#B9A67E] relative">
                  <Image
                    src={char.photo}
                    alt={`${char.name} photo`}
                    fill
                    quality={70}
                    sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 150px"
                    className="object-cover"
                  />
                </div>
                {/* Storybook character */}
                <div className="h-48 rounded-2xl overflow-hidden bg-gradient-to-b from-[#6B5BB0] via-[#2A2470] to-[#1E1B4B] border-2 border-[#6E67B8] relative">
                  <Image
                    src={char.character}
                    alt={`${char.name} character`}
                    fill
                    quality={70}
                    sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 150px"
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Arrow */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-accent-gold border-4 border-cream flex items-center justify-center">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#14163A"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <strong className="font-display text-2xl font-black text-text-dark">
                    {char.name}
                  </strong>
                  <span className="block text-sm text-text-dark-muted">
                    {char.role}
                  </span>
                </div>
                <span className="text-xs font-extrabold px-3 py-1.5 rounded-full bg-[#FFD9C7] text-text-dark">
                  Ready
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-3">
          <Link
            href="/create/custom"
            className="bg-accent-gold text-brand-dark no-underline font-extrabold text-lg px-9 py-5 rounded-full shadow-xl hover:bg-accent-gold-light transition-colors"
          >
            Get started
          </Link>
          <span className="text-sm text-accent-teal-light">
            One photo per person · up to 5 in a book
          </span>
        </div>
      </section>

      {/* Step 2: Choose your story */}
      <section className="bg-brand-dark px-6 md:px-20 py-28">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
          <div className="max-w-[760px]">
            <span className="font-handwritten text-3xl font-bold text-accent-gold">
              Step 2 · Create your story
            </span>
            <h2 className="mt-4 text-4xl md:text-[56px] font-black tracking-tight leading-tight text-white">
              Write your own unique adventure
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-text-muted">
              Describe your story and watch AI bring your vision to life, page by page.
            </p>
          </div>
        </div>

        {/* Create Your Own Story - Full width CTA */}
        <div className="mb-12">
          <Link
            href="/create/custom"
            className="group relative rounded-3xl overflow-hidden h-[280px] border-2 border-accent-gold/50 hover:border-accent-gold transition-all hover:scale-[1.01] block max-w-2xl"
          >
            {/* Background image */}
            <div className="absolute inset-0">
              <Image
                src="/images/create-own-story.jpg"
                alt=""
                fill
                quality={70}
                sizes="(max-width: 768px) 100vw, 672px"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-brand-dark/80 to-brand-dark/40" />
            </div>
            {/* Content */}
            <div className="relative h-full p-8 flex flex-col justify-end">
              <h3 className="text-2xl md:text-3xl font-black text-white mb-2 group-hover:text-accent-gold transition-colors">
                Create Your Own Story
              </h3>
              <p className="text-text-muted mb-4 max-w-md">
                Write any story you can imagine. AI brings your vision to life page by page.
              </p>
              <span className="flex items-center gap-2 text-accent-gold font-bold">
                Start creating
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </span>
            </div>
          </Link>
        </div>

        {/* Story cards for inspiration - no links */}
        <div className="mb-6">
          <h3 className="text-xl font-bold text-white">Get inspired by our adventures</h3>
          <p className="text-text-muted text-sm mt-1">Coming soon — professionally crafted story templates</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {stories.map((story) => (
            <div
              key={story.slug}
              className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl overflow-hidden flex flex-col opacity-75"
            >
              <div className="h-[200px] bg-gradient-to-br from-[#2C4F3E] to-[#1B1446] relative overflow-hidden">
                <Image
                  src={story.image}
                  alt={story.title}
                  fill
                  quality={70}
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 300px"
                  className="object-cover"
                />
                <span className="absolute left-4 top-4 bg-[rgba(20,22,58,0.85)] text-white text-sm font-extrabold px-3 py-1.5 rounded-full z-10">
                  Coming Soon
                </span>
              </div>
              <div className="flex-1 p-4 flex flex-col gap-2">
                <h3 className="text-lg font-black text-white leading-tight">
                  {story.title}
                </h3>
                <p className="text-sm text-text-muted leading-relaxed">
                  {story.tagline}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Step 3: Pick an enchantment */}
      <section className="bg-brand-purple px-6 md:px-20 py-28">
        <div className="max-w-[760px]">
          <span className="font-handwritten text-3xl font-bold text-accent-gold">
            Step 3 · Pick an enchantment
          </span>
          <h2 className="mt-4 text-4xl md:text-[56px] font-black tracking-tight leading-tight text-white">
            Try on a different kind of magic
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-text-muted">
            Your adventure, seven enchantments. Pick a style and watch the same
            story transform before your eyes.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
          {artStyles.map((style, i) => (
            <button
              key={style.slug}
              className={`text-left border-none bg-transparent p-0 cursor-pointer flex flex-col gap-3 ${
                i === 0 ? "opacity-100" : "opacity-70 hover:opacity-100"
              }`}
            >
              <div
                className={`h-32 rounded-2xl overflow-hidden bg-brand-dark relative ${
                  i === 0
                    ? "ring-3 ring-accent-gold"
                    : "ring-1 ring-brand-purple-muted"
                }`}
              >
                <Image
                  src={style.image}
                  alt=""
                  fill
                  quality={65}
                  sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 120px"
                  className="object-cover"
                  aria-hidden="true"
                />
              </div>
              <span
                className={`text-sm font-extrabold ${
                  i === 0 ? "text-white" : "text-white/80"
                }`}
              >
                {style.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Step 4: Choose your book (Pricing) */}
      <section className="bg-cream text-text-dark px-6 md:px-20 py-28">
        <div className="text-center mb-12">
          <span className="font-handwritten text-3xl font-bold text-accent-rust">
            Step 4 · Choose your book
          </span>
          <h2 className="mt-4 text-4xl md:text-[56px] font-black tracking-tight">
            Peek for free. Pay when you're spellbound.
          </h2>
          <p className="mt-4 text-lg text-text-dark-muted">
            See your crew on the cover before you buy. Every book includes 3
            free amendments.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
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
          ].map((plan) => (
            <div
              key={plan.name}
              className={`rounded-[28px] p-0 pt-0 flex flex-col min-h-[440px] overflow-hidden ${
                plan.featured
                  ? "bg-brand-purple text-white border-2 border-accent-gold"
                  : "bg-white border border-[#EADBBE]"
              }`}
            >
              <div
                className={`h-[180px] overflow-hidden relative ${
                  plan.featured
                    ? "bg-[#2A2470]"
                    : "bg-[#F4E4C8]"
                }`}
              >
                <Image
                  src={plan.image}
                  alt={plan.name}
                  fill
                  quality={70}
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 300px"
                  className="object-cover"
                />
              </div>
              <div className="p-6 flex flex-col gap-4 flex-1">
                <span
                  className={`font-handwritten text-lg ${
                    plan.featured ? "text-accent-gold" : "text-accent-rust"
                  }`}
                >
                  {plan.tag}
                </span>
                <h3 className="text-[30px] font-black leading-tight">
                  {plan.name}
                </h3>
                <div className="flex items-baseline gap-2">
                  <strong className="font-display text-[44px]">
                    {plan.price}
                  </strong>
                  <span
                    className={`text-sm font-bold ${
                      plan.featured ? "text-text-muted" : "text-text-dark-muted"
                    }`}
                  >
                    {plan.ship}
                  </span>
                </div>
                {plan.items.map((item, i) => (
                  <span
                    key={i}
                    className="text-base leading-snug flex gap-2 items-start"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill={plan.featured ? "#F4C95D" : "#0F8C7A"}
                      className="shrink-0 mt-1"
                    >
                      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
                    </svg>
                    {item}
                  </span>
                ))}
                <Link
                  href="/create/custom"
                  className={`mt-auto text-center no-underline font-extrabold text-base py-4 rounded-full ${
                    plan.featured
                      ? "bg-accent-gold text-brand-dark"
                      : "bg-brand-purple text-white"
                  }`}
                >
                  {plan.featured ? "Create my hardcover" : "Start free preview"}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Sample Gallery */}
      <section className="bg-brand-dark px-6 md:px-20 py-24 border-t border-brand-purple-muted">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="font-handwritten text-3xl font-bold text-accent-gold">
              See the magic
            </span>
            <h2 className="mt-4 text-4xl md:text-[56px] font-black tracking-tight text-white">
              Real books, real families
            </h2>
            <p className="mt-4 text-lg text-text-muted max-w-2xl mx-auto">
              Every book is unique, created with AI to match your family perfectly.
            </p>
          </div>

          {/* Gallery grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { src: "/images/the-dragon-of-castle-valley.jpg", alt: "Dragon adventure book cover" },
              { src: "/images/the-fairy-glade.jpg", alt: "Fairy glade book cover" },
              { src: "/images/grand-final-day.jpg", alt: "Sports day book cover" },
              { src: "/images/captain-of-the-cloud-ship.jpg", alt: "Cloud ship adventure cover" },
              { src: "/images/the-super-squad-and-the-sorceress.jpg", alt: "Superhero book cover" },
              { src: "/images/the-great-galaxy-road-trip.jpg", alt: "Space adventure cover" },
              { src: "/images/styles/enchanted-glow.jpg", alt: "Enchanted glow style" },
              { src: "/images/styles/watercolour-dream.jpg", alt: "Watercolour style" },
            ].map((img, i) => (
              <div
                key={i}
                className="aspect-[3/4] rounded-2xl overflow-hidden bg-brand-purple-light border border-brand-purple-muted hover:scale-105 transition-transform cursor-pointer relative"
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  quality={70}
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>

          <div className="text-center mt-10">
            <Link
              href="/create/custom"
              className="inline-block bg-accent-gold text-brand-dark no-underline font-extrabold text-lg px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors"
            >
              Create your own
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-brand-purple px-6 md:px-20 py-24">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <span className="font-handwritten text-3xl font-bold text-accent-gold">
              Happy families
            </span>
            <h2 className="mt-4 text-4xl md:text-[56px] font-black tracking-tight text-white">
              What parents are saying
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                quote: "My daughter asks to read 'her book' every single night. Seeing herself as the hero has boosted her confidence so much!",
                name: "Sarah M.",
                role: "Mum of 2",
                stars: 5,
              },
              {
                quote: "We made a book with Grandpa as a character for his 70th birthday. He cried happy tears. Best gift we've ever given.",
                name: "James T.",
                role: "Dad of 3",
                stars: 5,
              },
              {
                quote: "The quality is incredible - it looks like a real children's book from a bookstore. My kids can't believe they're the stars!",
                name: "Michelle K.",
                role: "Mum of twins",
                stars: 5,
              },
            ].map((testimonial, i) => (
              <div
                key={i}
                className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6 flex flex-col"
              >
                <div className="flex gap-1 mb-4">
                  {Array.from({ length: testimonial.stars }).map((_, j) => (
                    <svg key={j} width="20" height="20" viewBox="0 0 24 24" fill="#F4C95D">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  ))}
                </div>
                <p className="text-white text-lg leading-relaxed mb-6 flex-1">
                  &ldquo;{testimonial.quote}&rdquo;
                </p>
                <div>
                  <p className="font-bold text-white">{testimonial.name}</p>
                  <p className="text-text-muted text-sm">{testimonial.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust badges */}
      <section className="bg-brand-dark border-t border-brand-purple-muted px-6 md:px-20 py-12">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap justify-center items-center gap-8 md:gap-12">
            <div className="flex items-center gap-3 text-text-muted">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-teal">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span className="text-sm font-medium">Secure & Private</span>
            </div>
            <div className="flex items-center gap-3 text-text-muted">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-gold">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
              <span className="text-sm font-medium">Books in Minutes</span>
            </div>
            <div className="flex items-center gap-3 text-text-muted">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent-pink">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span className="text-sm font-medium">Made with Love</span>
            </div>
            <div className="flex items-center gap-3 text-text-muted">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-400">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
              <span className="text-sm font-medium">Satisfaction Guaranteed</span>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-brand-dark border-t border-brand-purple-muted px-6 md:px-20 py-16">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-black text-white text-center mb-12">
            Families <span className="text-accent-gold">love</span> their storybooks
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <div className="flex items-center gap-1 text-accent-gold mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg key={star} width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                ))}
              </div>
              <p className="text-white mb-4">
                &quot;My daughter&apos;s face when she saw herself as a dragon-taming princess was priceless. We read it every night now!&quot;
              </p>
              <p className="text-text-muted text-sm font-bold">— Sarah M., Melbourne</p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <div className="flex items-center gap-1 text-accent-gold mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg key={star} width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                ))}
              </div>
              <p className="text-white mb-4">
                &quot;Made a book with all three grandkids for my parents&apos; anniversary. They cried happy tears. Best gift ever.&quot;
              </p>
              <p className="text-text-muted text-sm font-bold">— David K., Sydney</p>
            </div>
            <div className="bg-brand-purple-light border border-brand-purple-muted rounded-2xl p-6">
              <div className="flex items-center gap-1 text-accent-gold mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg key={star} width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                ))}
              </div>
              <p className="text-white mb-4">
                &quot;The character transformation is incredible. It actually looks like my son! And the dog too!&quot;
              </p>
              <p className="text-text-muted text-sm font-bold">— Emma L., Brisbane</p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative bg-brand-dark px-6 md:px-20 py-32 overflow-hidden">
        <div className="relative flex flex-col items-center text-center gap-6">
          <svg width="64" height="64" viewBox="0 0 70 70">
            <path
              d="M48 8a28 28 0 1 0 14 40A24 24 0 0 1 48 8z"
              fill="#F4C95D"
            />
          </svg>
          <h2 className="text-4xl md:text-[68px] font-black tracking-tight leading-none text-white max-w-[900px]">
            Tonight's bedtime story could star{" "}
            <span className="italic text-accent-gold">them.</span>
          </h2>
          <p className="text-xl text-text-muted">
            Upload one photo. The first glimpse of magic is on us.
          </p>
          <Link
            href="/create/custom"
            className="bg-accent-gold text-brand-dark no-underline font-extrabold text-xl px-10 py-5 rounded-full shadow-[0_0_50px_rgba(244,201,93,0.4)] hover:bg-accent-gold-light transition-colors"
          >
            Turn the first page
          </Link>
        </div>
      </section>

      {/* Footer */}
      </main>
      <div className="flex-grow bg-brand-darker" />
      <Footer />
    </div>
  );
}
