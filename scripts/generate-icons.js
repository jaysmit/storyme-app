// Generate PWA icons from SVG
// Run with: node scripts/generate-icons.js

const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="128" fill="#14163A"/>
  <path
    d="M89.6 153.6c51.2-25.6 115.2-25.6 166.4 25.6v217.6c-51.2-38.4-115.2-38.4-166.4-12.8z M422.4 153.6c-51.2-25.6-115.2-25.6-166.4 25.6v217.6c51.2-38.4 115.2-38.4 166.4-12.8z"
    fill="none"
    stroke="#F4C95D"
    stroke-width="28"
    stroke-linejoin="round"
  />
</svg>`;

async function generateIcons() {
  const publicDir = path.join(__dirname, "..", "public");

  // Generate 192x192 icon
  await sharp(Buffer.from(SVG))
    .resize(192, 192)
    .png()
    .toFile(path.join(publicDir, "icon-192.png"));
  console.log("Created icon-192.png");

  // Generate 512x512 icon
  await sharp(Buffer.from(SVG))
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, "icon-512.png"));
  console.log("Created icon-512.png");

  // Generate apple-touch-icon (180x180)
  await sharp(Buffer.from(SVG))
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, "apple-touch-icon.png"));
  console.log("Created apple-touch-icon.png");

  console.log("Done! Icons generated in public/");
}

generateIcons().catch(console.error);
