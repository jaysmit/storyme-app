/**
 * Share card generation for viral growth
 *
 * Generates Instagram-ready 1080x1080 images featuring individual characters
 * from a storybook with branding and QR codes for easy sharing.
 */

import sharp from "sharp";
import QRCode from "qrcode";

const CARD_SIZE = 1080;
const BRAND_PURPLE = "#14163A";
const BRAND_GOLD = "#F4C95D";

interface ShareCardOptions {
  characterImageUrl: string;
  characterName: string;
  bookTitle: string;
  shareUrl: string;
  tagline?: string;
}

interface ShareCardResult {
  buffer: Buffer;
  contentType: string;
}

/**
 * Generate a QR code as a PNG buffer
 */
async function generateQRCode(url: string, size: number): Promise<Buffer> {
  const qrDataUrl = await QRCode.toDataURL(url, {
    width: size,
    margin: 1,
    color: {
      dark: BRAND_PURPLE,
      light: "#FFFFFF",
    },
    errorCorrectionLevel: "M",
  });

  // Convert data URL to buffer
  const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, "");
  return Buffer.from(base64Data, "base64");
}

/**
 * Create SVG text element for overlay
 */
function createTextSvg(
  text: string,
  x: number,
  y: number,
  options: {
    fontSize: number;
    fontWeight?: string;
    fill?: string;
    textAnchor?: string;
    maxWidth?: number;
  }
): string {
  const {
    fontSize,
    fontWeight = "normal",
    fill = "#FFFFFF",
    textAnchor = "middle",
    maxWidth,
  } = options;

  // Truncate text if too long (approximate)
  let displayText = text;
  if (maxWidth) {
    const approxCharWidth = fontSize * 0.6;
    const maxChars = Math.floor(maxWidth / approxCharWidth);
    if (text.length > maxChars) {
      displayText = text.substring(0, maxChars - 3) + "...";
    }
  }

  // Escape special characters for SVG
  displayText = displayText
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

  return `<text
    x="${x}"
    y="${y}"
    font-family="system-ui, -apple-system, sans-serif"
    font-size="${fontSize}"
    font-weight="${fontWeight}"
    fill="${fill}"
    text-anchor="${textAnchor}"
  >${displayText}</text>`;
}

/**
 * Generate an Instagram-ready share card for a character
 */
export async function generateShareCard(
  options: ShareCardOptions
): Promise<ShareCardResult> {
  const {
    characterImageUrl,
    characterName,
    bookTitle,
    shareUrl,
    tagline = "I'm in a storybook!",
  } = options;

  // Fetch the character image
  const response = await fetch(characterImageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch character image: ${response.status}`);
  }
  const imageBuffer = Buffer.from(await response.arrayBuffer());

  // Generate QR code
  const qrSize = 160;
  const qrBuffer = await generateQRCode(shareUrl, qrSize);

  // Create the character image - circular crop, centered
  const characterSize = 600;
  const characterImage = await sharp(imageBuffer)
    .resize(characterSize, characterSize, { fit: "cover" })
    .composite([
      {
        input: Buffer.from(
          `<svg width="${characterSize}" height="${characterSize}">
            <defs>
              <clipPath id="circle">
                <circle cx="${characterSize / 2}" cy="${characterSize / 2}" r="${characterSize / 2}" />
              </clipPath>
            </defs>
            <rect width="${characterSize}" height="${characterSize}" fill="none" clip-path="url(#circle)" />
          </svg>`
        ),
        blend: "dest-in",
      },
    ])
    .png()
    .toBuffer();

  // Create circular mask for character
  const circleMask = Buffer.from(
    `<svg width="${characterSize}" height="${characterSize}">
      <circle cx="${characterSize / 2}" cy="${characterSize / 2}" r="${characterSize / 2}" fill="white" />
    </svg>`
  );

  const maskedCharacter = await sharp(imageBuffer)
    .resize(characterSize, characterSize, { fit: "cover" })
    .composite([
      {
        input: circleMask,
        blend: "dest-in",
      },
    ])
    .png()
    .toBuffer();

  // Create text overlay SVG
  const textOverlay = Buffer.from(
    `<svg width="${CARD_SIZE}" height="${CARD_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <!-- Tagline at top -->
      ${createTextSvg(tagline, CARD_SIZE / 2, 100, {
        fontSize: 48,
        fontWeight: "bold",
        fill: BRAND_GOLD,
      })}

      <!-- Character name -->
      ${createTextSvg(characterName, CARD_SIZE / 2, 800, {
        fontSize: 64,
        fontWeight: "bold",
        fill: "#FFFFFF",
        maxWidth: 900,
      })}

      <!-- Book title -->
      ${createTextSvg(`from "${bookTitle}"`, CARD_SIZE / 2, 865, {
        fontSize: 32,
        fill: "#B8B5D1",
        maxWidth: 800,
      })}

      <!-- Brand name -->
      ${createTextSvg("Fable & Me", CARD_SIZE / 2, 1000, {
        fontSize: 36,
        fontWeight: "bold",
        fill: BRAND_GOLD,
      })}

      <!-- Scan text near QR -->
      ${createTextSvg("Scan to view", 160, 1060, {
        fontSize: 18,
        fill: "#B8B5D1",
      })}
    </svg>`
  );

  // Create gold ring around character
  const ringSize = characterSize + 20;
  const goldRing = Buffer.from(
    `<svg width="${ringSize}" height="${ringSize}" xmlns="http://www.w3.org/2000/svg">
      <circle
        cx="${ringSize / 2}"
        cy="${ringSize / 2}"
        r="${ringSize / 2 - 5}"
        fill="none"
        stroke="${BRAND_GOLD}"
        stroke-width="8"
      />
    </svg>`
  );

  // Create the final composite image
  const characterX = (CARD_SIZE - characterSize) / 2;
  const characterY = 150;
  const ringX = characterX - 10;
  const ringY = characterY - 10;

  const result = await sharp({
    create: {
      width: CARD_SIZE,
      height: CARD_SIZE,
      channels: 4,
      background: BRAND_PURPLE,
    },
  })
    .composite([
      // Gold ring behind character
      {
        input: goldRing,
        left: ringX,
        top: ringY,
      },
      // Character image (circular)
      {
        input: maskedCharacter,
        left: characterX,
        top: characterY,
      },
      // Text overlay
      {
        input: textOverlay,
        left: 0,
        top: 0,
      },
      // QR code (bottom left)
      {
        input: qrBuffer,
        left: 80,
        top: 880,
      },
    ])
    .png()
    .toBuffer();

  return {
    buffer: result,
    contentType: "image/png",
  };
}

/**
 * Generate a simpler share card using just URL-based composition
 * This is a fallback if the full Sharp pipeline fails
 */
export async function generateSimpleShareCard(
  options: ShareCardOptions
): Promise<ShareCardResult> {
  const {
    characterImageUrl,
    characterName,
    shareUrl,
    tagline = "I'm in a storybook!",
  } = options;

  // Fetch and resize character image
  const response = await fetch(characterImageUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch character image: ${response.status}`);
  }
  const imageBuffer = Buffer.from(await response.arrayBuffer());

  // Create a simpler card - just the character image with text overlay
  const textOverlay = Buffer.from(
    `<svg width="${CARD_SIZE}" height="${CARD_SIZE}" xmlns="http://www.w3.org/2000/svg">
      <!-- Gradient overlay at bottom -->
      <defs>
        <linearGradient id="bottomGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="50%" stop-color="transparent" />
          <stop offset="100%" stop-color="${BRAND_PURPLE}" stop-opacity="0.95" />
        </linearGradient>
      </defs>
      <rect width="${CARD_SIZE}" height="${CARD_SIZE}" fill="url(#bottomGradient)" />

      <!-- Tagline banner at top -->
      <rect x="0" y="0" width="${CARD_SIZE}" height="120" fill="${BRAND_PURPLE}" opacity="0.9" />
      ${createTextSvg(tagline, CARD_SIZE / 2, 75, {
        fontSize: 42,
        fontWeight: "bold",
        fill: BRAND_GOLD,
      })}

      <!-- Character name -->
      ${createTextSvg(characterName, CARD_SIZE / 2, 950, {
        fontSize: 56,
        fontWeight: "bold",
        fill: "#FFFFFF",
        maxWidth: 900,
      })}

      <!-- Brand -->
      ${createTextSvg("Fable & Me", CARD_SIZE / 2, 1020, {
        fontSize: 32,
        fontWeight: "bold",
        fill: BRAND_GOLD,
      })}
    </svg>`
  );

  // Generate QR code
  const qrSize = 120;
  const qrBuffer = await generateQRCode(shareUrl, qrSize);

  const result = await sharp(imageBuffer)
    .resize(CARD_SIZE, CARD_SIZE, { fit: "cover" })
    .composite([
      {
        input: textOverlay,
        left: 0,
        top: 0,
      },
      {
        input: qrBuffer,
        left: 40,
        top: CARD_SIZE - qrSize - 160,
      },
    ])
    .png()
    .toBuffer();

  return {
    buffer: result,
    contentType: "image/png",
  };
}
