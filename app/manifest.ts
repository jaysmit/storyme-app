import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fable & Me",
    short_name: "Fable & Me",
    description: "Turn your family into the heroes of their own illustrated storybook",
    start_url: "/",
    display: "standalone",
    background_color: "#1a1625",
    theme_color: "#F4C95D",
    orientation: "portrait-primary",
    categories: ["books", "entertainment", "kids"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
