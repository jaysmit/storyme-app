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
    // TODO: Add icon-192.png and icon-512.png to public folder
  };
}
