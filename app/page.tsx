import Link from "next/link";
import Header from "@/components/ui/Header";
import Footer from "@/components/ui/Footer";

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
      {/* Hero Section */}
      <div className="relative bg-cream-light overflow-hidden">
        <Header theme="light" />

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
              <img
                src="/images/hero.jpg"
                alt="Personalized storybook preview"
                className="w-full h-full object-cover"
              />
              {/* Sparkle decoration */}
              <div className="absolute -top-2 -right-2 w-10 h-10">
                <svg viewBox="0 0 64 64" fill="none">
                  <path d="M32 0l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" fill="#F4C95D" />
                </svg>
              </div>
            </div>

            {/* Description */}
            <p className="text-base lg:text-lg leading-relaxed text-text-dark-muted max-w-[440px]">
              Gather your crew, choose an adventure, pick the art style and
              choose your book. Every step is free to explore until you're
              spellbound.
            </p>

            <div className="flex gap-3 items-center flex-wrap">
              <Link
                href="/create"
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
              <Link
                href="/worlds"
                className="text-text-dark no-underline font-extrabold text-base lg:text-lg px-4 lg:px-5 py-3 lg:py-4 rounded-full border-2 border-text-dark hover:bg-text-dark hover:text-white transition-colors"
              >
                Explore worlds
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
          </div>

          {/* Hero Image - Desktop only */}
          <div className="hidden lg:flex flex-1 items-center justify-center">
            <div className="relative w-full max-w-[580px]">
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
              <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-2xl border-4 border-white/50">
                <img
                  src="/images/hero.jpg"
                  alt="Personalized storybook preview"
                  className="w-full h-full object-cover"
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
            { name: "Mia", photo: "/images/mia-photo.jpg", character: "/images/mia-storybook.png", role: "Hero" },
            { name: "Leo", photo: "/images/leo-photo.jpg", character: "/images/leo-storybook.png", role: "Hero" },
            { name: "Nan", photo: "/images/nan-photo.jpg", character: "/images/nan-storybook.png", role: "Hero" },
            { name: "Pip", photo: "/images/pip-photo.jpg", character: "/images/pip-storybook.png", role: "The family dog" },
          ].map((char) => (
            <div
              key={char.name}
              className="bg-cream rounded-[28px] p-4 flex flex-col gap-4 shadow-xl"
            >
              <div className="relative grid grid-cols-2 gap-2">
                {/* Photo */}
                <div className="h-48 rounded-2xl overflow-hidden bg-[#EFE3C8] border-2 border-[#B9A67E]">
                  <img
                    src={char.photo}
                    alt={`${char.name} photo`}
                    width={150}
                    height={192}
                    className="w-full h-full object-cover"
                  />
                </div>
                {/* Storybook character */}
                <div className="h-48 rounded-2xl overflow-hidden bg-gradient-to-b from-[#6B5BB0] via-[#2A2470] to-[#1E1B4B] border-2 border-[#6E67B8]">
                  <img
                    src={char.character}
                    alt={`${char.name} character`}
                    width={150}
                    height={192}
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
            href="/create"
            className="bg-accent-gold text-brand-dark no-underline font-extrabold text-lg px-9 py-5 rounded-full shadow-xl hover:bg-accent-gold-light transition-colors"
          >
            Get started
          </Link>
          <span className="text-sm text-accent-teal-light">
            One photo per person · up to 5 in a book
          </span>
        </div>
      </section>

      {/* Create Your Own Story - Featured Section */}
      <section className="relative bg-brand-purple overflow-hidden">
        {/* Background image with overlay */}
        <div className="absolute inset-0">
          <img
            src="/images/create-own-story.png"
            alt=""
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-brand-purple via-brand-purple/90 to-brand-purple/70" />
        </div>

        <div className="relative px-6 md:px-20 py-24 md:py-32">
          <div className="flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
            {/* Content */}
            <div className="flex-1 max-w-[640px]">
              <span className="inline-block bg-accent-gold/20 text-accent-gold font-extrabold text-sm px-4 py-2 rounded-full mb-6">
                NEW
              </span>
              <h2 className="text-4xl md:text-[56px] font-black tracking-tight leading-tight text-white">
                Create your own{" "}
                <span className="italic text-accent-gold">story</span>
              </h2>
              <p className="mt-6 text-lg md:text-xl leading-relaxed text-[#C5C0E8]">
                Got an idea that's uniquely yours? Describe your story — the
                adventures, the setting, the magic moments — and watch it come
                to life with your crew as the stars.
              </p>
              <ul className="mt-8 space-y-4">
                {[
                  "Write any story you can imagine",
                  "Choose from 11 stunning art styles",
                  "Your crew illustrated exactly as you describe",
                  "AI brings your vision to life page by page",
                ].map((item, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-3 text-white text-base md:text-lg"
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="#F4C95D"
                      className="shrink-0"
                    >
                      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />
                    </svg>
                    {item}
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-col sm:flex-row gap-4">
                <Link
                  href="/create/custom"
                  className="bg-accent-gold text-brand-dark no-underline font-extrabold text-lg px-8 py-4 rounded-full shadow-xl hover:bg-accent-gold-light transition-colors text-center"
                >
                  Start creating
                </Link>
                <Link
                  href="/create"
                  className="text-white no-underline font-extrabold text-lg px-8 py-4 rounded-full border-2 border-white/30 hover:bg-white/10 transition-colors text-center"
                >
                  Or choose a template
                </Link>
              </div>
            </div>

            {/* Decorative illustration preview */}
            <div className="hidden lg:block flex-1 max-w-[480px]">
              <div className="relative">
                {/* Sparkle decorations */}
                <div className="absolute -top-6 -left-6 w-16 h-16 z-10">
                  <svg viewBox="0 0 64 64" fill="none">
                    <path
                      d="M32 0l4 14 14 4-14 4-4 14-4-14-14-4 14-4z"
                      fill="#F4C95D"
                    />
                  </svg>
                </div>
                <div className="absolute -bottom-4 -right-4 w-10 h-10 z-10">
                  <svg viewBox="0 0 64 64" fill="none">
                    <path
                      d="M32 0l4 14 14 4-14 4-4 14-4-14-14-4 14-4z"
                      fill="#F4C95D"
                      opacity="0.6"
                    />
                  </svg>
                </div>

                {/* Main preview card */}
                <div className="bg-gradient-to-br from-[#2A2470] to-[#1E1B4B] rounded-3xl p-6 border border-[#4A449A]/50 shadow-2xl">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden mb-4 bg-brand-dark">
                    <img
                      src="/images/create-own-story.png"
                      alt="Create your own story"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      <div className="w-8 h-8 rounded-full bg-accent-gold border-2 border-[#2A2470]" />
                      <div className="w-8 h-8 rounded-full bg-brand-teal border-2 border-[#2A2470]" />
                      <div className="w-8 h-8 rounded-full bg-accent-rust border-2 border-[#2A2470]" />
                    </div>
                    <span className="text-white text-sm font-bold">
                      Your crew, your story
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Step 2: Choose an adventure */}
      <section className="bg-brand-dark px-6 md:px-20 py-28">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
          <div className="max-w-[760px]">
            <span className="font-handwritten text-3xl font-bold text-accent-gold">
              Step 2 · Choose an adventure
            </span>
            <h2 className="mt-4 text-4xl md:text-[56px] font-black tracking-tight leading-tight text-white">
              Choose a world to explore
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-text-muted">
              Every story has its own parts to play. Pick one, then choose who
              plays the captain, the wizard or the star player.
            </p>
          </div>
          <Link
            href="/worlds"
            className="shrink-0 no-underline font-extrabold text-base px-6 py-4 rounded-full border-2 border-accent-gold text-white hover:bg-accent-gold hover:text-brand-dark transition-colors"
          >
            Discover adventures
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {stories.map((story) => (
            <div
              key={story.slug}
              className="bg-brand-purple-light border border-brand-purple-muted rounded-3xl overflow-hidden flex flex-col"
            >
              <div className="h-[272px] bg-gradient-to-br from-[#2C4F3E] to-[#1B1446] relative overflow-hidden">
                <img
                  src={story.image}
                  alt={story.title}
                  width={400}
                  height={272}
                  className="w-full h-full object-cover"
                />
                <span className="absolute left-4 top-4 bg-[rgba(20,22,58,0.85)] text-white text-sm font-extrabold px-3 py-1.5 rounded-full">
                  {story.cast}
                </span>
              </div>
              <div className="flex-1 p-6 flex flex-col gap-3">
                <h3 className="text-2xl font-black text-white leading-tight">
                  {story.title}
                </h3>
                <p className="text-base text-text-muted leading-relaxed">
                  {story.tagline}
                </p>
                <div className="mt-auto pt-2 flex justify-between items-center">
                  <span className="text-sm font-bold text-[#A9A4D8]">
                    24 pages
                  </span>
                  <Link
                    href={`/worlds/${story.slug}`}
                    className="text-accent-gold font-extrabold text-sm hover:text-accent-gold-light"
                  >
                    Preview the book
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/worlds"
            className="inline-block bg-accent-gold text-brand-dark no-underline font-extrabold text-lg px-8 py-4 rounded-full hover:bg-accent-gold-light transition-colors"
          >
            Discover all adventures
          </Link>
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
                className={`h-32 rounded-2xl overflow-hidden bg-brand-dark ${
                  i === 0
                    ? "ring-3 ring-accent-gold"
                    : "ring-1 ring-brand-purple-muted"
                }`}
              >
                <img
                  src={style.image}
                  alt={style.name}
                  width={120}
                  height={128}
                  className="w-full h-full object-cover"
                />
              </div>
              <span
                className={`text-sm font-extrabold ${
                  i === 0 ? "text-white" : "text-[#A9A4D8]"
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
                className={`h-[180px] overflow-hidden ${
                  plan.featured
                    ? "bg-[#2A2470]"
                    : "bg-[#F4E4C8]"
                }`}
              >
                <img
                  src={plan.image}
                  alt={plan.name}
                  width={300}
                  height={180}
                  className="w-full h-full object-cover"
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
                  href="/create"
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
            href="/create"
            className="bg-accent-gold text-brand-dark no-underline font-extrabold text-xl px-10 py-5 rounded-full shadow-[0_0_50px_rgba(244,201,93,0.4)] hover:bg-accent-gold-light transition-colors"
          >
            Turn the first page
          </Link>
        </div>
      </section>

      {/* Footer */}
      <div className="flex-grow bg-brand-darker" />
      <Footer />
    </div>
  );
}
