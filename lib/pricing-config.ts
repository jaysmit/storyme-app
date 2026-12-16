/**
 * Centralized Pricing Configuration
 *
 * All prices and format definitions in one place.
 * Update this file to change pricing across the app.
 *
 * Currency: AUD (Australian Dollars)
 */

// =============================================================================
// BOOK FORMATS
// =============================================================================

export type BookFormat = 'digital' | 'pdf' | 'softcover' | 'hardcover';

export interface FormatConfig {
  id: BookFormat;
  name: string;
  description: string;
  price: number;           // AUD cents (e.g., 1000 = $10.00)
  shippingPrice: number;   // AUD cents, 0 for digital
  available: boolean;      // false = "Coming Soon"
  estimatedDays?: number;  // Delivery estimate (null for instant)
}

export const BOOK_FORMATS: Record<BookFormat, FormatConfig> = {
  digital: {
    id: 'digital',
    name: 'Digital Book',
    description: 'Read instantly on any device. Included free with your tokens.',
    price: 0,              // Free - cost is in tokens
    shippingPrice: 0,
    available: true,
    estimatedDays: 0,      // Instant
  },
  pdf: {
    id: 'pdf',
    name: 'Print-at-Home PDF',
    description: 'High-quality PDF optimized for home printing on A4 or Letter paper.',
    price: 1000,           // $10.00 AUD
    shippingPrice: 0,
    available: false,      // Coming soon for alpha
    estimatedDays: 0,      // Instant download
  },
  softcover: {
    id: 'softcover',
    name: 'Softcover Book',
    description: 'Professional matte paperback, perfect for everyday reading.',
    price: 2300,           // $23.00 AUD
    shippingPrice: 799,    // $7.99 AUD
    available: false,      // Coming soon
    estimatedDays: 7,
  },
  hardcover: {
    id: 'hardcover',
    name: 'Hardcover Book',
    description: 'Premium hardcover with dust jacket. A keepsake for years to come.',
    price: 3400,           // $34.00 AUD
    shippingPrice: 999,    // $9.99 AUD
    available: false,      // Coming soon
    estimatedDays: 10,
  },
};

// =============================================================================
// BOOK SIZES (for print formats)
// =============================================================================

export type BookSize = 'standard' | 'large';

export interface SizeConfig {
  id: BookSize;
  name: string;
  dimensions: string;
  priceMultiplier: number;  // 1.0 = base price, 1.25 = 25% more
}

export const BOOK_SIZES: Record<BookSize, SizeConfig> = {
  standard: {
    id: 'standard',
    name: 'Standard',
    dimensions: '8" × 10" (20cm × 25cm)',
    priceMultiplier: 1.0,
  },
  large: {
    id: 'large',
    name: 'Large',
    dimensions: '10" × 12" (25cm × 30cm)',
    priceMultiplier: 1.25,
  },
};

// =============================================================================
// TOKEN PACKS
// =============================================================================

export interface TokenPack {
  id: string;
  name: string;
  tokens: number;
  price: number;           // AUD cents
  regularPrice: number;    // AUD cents (pre-discount)
  description: string;
  popular: boolean;
  discount: number;        // Percentage off
}

export const TOKEN_PACKS: TokenPack[] = [
  {
    id: 'pack_60',
    name: 'Starter',
    tokens: 60,
    price: 999,            // $9.99
    regularPrice: 1499,    // $14.99
    description: '~2 full books',
    popular: false,
    discount: 35,
  },
  {
    id: 'pack_120',
    name: 'Family',
    tokens: 120,
    price: 1699,           // $16.99
    regularPrice: 2499,    // $24.99
    description: '~4 full books',
    popular: true,
    discount: 32,
  },
  {
    id: 'pack_220',
    name: 'Value',
    tokens: 220,
    price: 2699,           // $26.99
    regularPrice: 3999,    // $39.99
    description: '~7 full books',
    popular: false,
    discount: 33,
  },
];

// =============================================================================
// COLLECTIONS (BETA - spec only, not built yet)
// =============================================================================

export const COLLECTION_PRICING = {
  // Base price for a collection (on top of format price)
  basePrice: 500,          // $5.00 AUD
  // Additional cost per story beyond the first
  perExtraStory: 300,      // $3.00 AUD per additional story
  // Maximum stories in one collection
  maxStories: 10,
  // Minimum discount vs buying separately
  minDiscountPercent: 15,
};

// =============================================================================
// ALPHA TESTER CONFIG
// =============================================================================

export const ALPHA_CONFIG = {
  // Tokens given to alpha testers (vs 15 for regular users)
  starterTokens: 100,
  // Invite codes for alpha access
  inviteCodes: [
    'JAKESFRIEND',
    'ALPHATESTER',
    'FAMILYFABLE',
  ],
  // Max testers (soft limit for tracking)
  maxTesters: 30,
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Format price in AUD for display
 */
export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * Calculate total price for a format + size combination
 */
export function calculateFormatPrice(format: BookFormat, size: BookSize = 'standard'): number {
  const formatConfig = BOOK_FORMATS[format];
  const sizeConfig = BOOK_SIZES[size];
  return Math.round(formatConfig.price * sizeConfig.priceMultiplier);
}

/**
 * Calculate shipping for a format
 */
export function calculateShipping(format: BookFormat): number {
  return BOOK_FORMATS[format].shippingPrice;
}

/**
 * Check if an invite code is valid
 */
export function isValidInviteCode(code: string): boolean {
  return ALPHA_CONFIG.inviteCodes.includes(code.toUpperCase().trim());
}

/**
 * Get all available formats (not "Coming Soon")
 */
export function getAvailableFormats(): FormatConfig[] {
  return Object.values(BOOK_FORMATS).filter(f => f.available);
}
