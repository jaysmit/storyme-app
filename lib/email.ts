/**
 * Email service using Resend
 *
 * Sends transactional emails for:
 * - Book completion notifications
 * - Welcome emails (future)
 * - Purchase confirmations (future)
 */

import { Resend } from "resend";

// Lazy-load Resend client to avoid issues when API key not set
let resendClient: Resend | null = null;

function getResend(): Resend {
  if (!resendClient) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("RESEND_API_KEY environment variable not set");
    }
    resendClient = new Resend(apiKey);
  }
  return resendClient;
}

// Email from address - must be verified in Resend
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || "Fable & Me <noreply@fableandme.com>";

interface BookCompletionEmailData {
  to: string;
  userName: string;
  bookTitle: string;
  bookId: string;
  pageCount: number;
  coverImageUrl?: string;
}

/**
 * Send book completion notification email
 */
export async function sendBookCompletionEmail(data: BookCompletionEmailData): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";
    const bookUrl = `${appUrl}/book/${data.bookId}`;

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `Your book "${data.bookTitle}" is ready!`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Fable & Me Book is Ready!</title>
</head>
<body style="margin: 0; padding: 0; background-color: #14163A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <!-- Header -->
    <div style="text-align: center; margin-bottom: 32px;">
      <h1 style="color: #F4C95D; font-size: 28px; margin: 0;">Fable & Me</h1>
    </div>

    <!-- Main Card -->
    <div style="background-color: #1E2050; border-radius: 16px; padding: 32px; border: 1px solid #3D3A6E;">
      <h2 style="color: #FFFFFF; font-size: 24px; margin: 0 0 16px 0; text-align: center;">
        Your book is ready! 🎉
      </h2>

      <p style="color: #B8B5D1; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0; text-align: center;">
        Hi ${data.userName || "there"},<br><br>
        Great news! Your personalized storybook <strong style="color: #F4C95D;">"${data.bookTitle}"</strong> has finished generating.
      </p>

      ${data.coverImageUrl ? `
      <div style="text-align: center; margin-bottom: 24px;">
        <img src="${data.coverImageUrl}" alt="Book Cover" style="max-width: 300px; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.3);">
      </div>
      ` : ""}

      <p style="color: #B8B5D1; font-size: 14px; text-align: center; margin: 0 0 24px 0;">
        ${data.pageCount} pages of magical illustrations featuring your family
      </p>

      <!-- CTA Button -->
      <div style="text-align: center;">
        <a href="${bookUrl}" style="display: inline-block; background-color: #F4C95D; color: #14163A; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
          View Your Book
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="text-align: center; margin-top: 32px;">
      <p style="color: #6B6999; font-size: 12px; margin: 0;">
        You received this email because you created a book on Fable & Me.<br>
        <a href="${appUrl}" style="color: #F4C95D;">fableandme.com</a>
      </p>
    </div>
  </div>
</body>
</html>
      `,
      text: `
Hi ${data.userName || "there"},

Great news! Your personalized storybook "${data.bookTitle}" has finished generating.

${data.pageCount} pages of magical illustrations featuring your family are ready for you to view.

View your book: ${bookUrl}

---
Fable & Me - Picture books starring your family
      `.trim(),
    });

    if (error) {
      console.error("[EMAIL] Failed to send book completion email:", error);
      return { success: false, error: error.message };
    }

    console.log(`[EMAIL] Book completion email sent to ${data.to} for book ${data.bookId}`);
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[EMAIL] Error sending book completion email:", message);
    return { success: false, error: message };
  }
}

/**
 * Check if email is configured
 */
export function isEmailConfigured(): boolean {
  return !!process.env.RESEND_API_KEY;
}

/**
 * Generic email sending function
 */
interface GenericEmailData {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

export async function sendEmail(data: GenericEmailData): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();

    const { error } = await resend.emails.send({
      from: data.from || FROM_EMAIL,
      to: data.to,
      subject: data.subject,
      html: data.html,
    });

    if (error) {
      console.error("[EMAIL] Error sending email:", error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[EMAIL] Error:", message);
    return { success: false, error: message };
  }
}

interface WelcomeEmailData {
  to: string;
  userName?: string;
}

/**
 * Send welcome email after email verification
 */
export async function sendWelcomeEmail(data: WelcomeEmailData): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: "Welcome to Fable & Me! 🎉",
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Fable & Me</title>
</head>
<body style="margin: 0; padding: 0; background-color: #14163A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <!-- Header -->
    <div style="text-align: center; margin-bottom: 32px;">
      <h1 style="color: #F4C95D; font-size: 28px; margin: 0;">Fable & Me</h1>
    </div>

    <!-- Main Card -->
    <div style="background-color: #1E2050; border-radius: 16px; padding: 32px; border: 1px solid #3D3A6E;">
      <h2 style="color: #FFFFFF; font-size: 24px; margin: 0 0 16px 0; text-align: center;">
        Welcome to the family! 🌟
      </h2>

      <p style="color: #B8B5D1; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0; text-align: center;">
        Hi ${data.userName || "there"},<br><br>
        Your email is verified and your account is ready! You now have <strong style="color: #F4C95D;">5 free tokens</strong> to start creating magical storybooks starring your family.
      </p>

      <div style="background-color: #14163A; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
        <h3 style="color: #F4C95D; font-size: 16px; margin: 0 0 12px 0;">Here's how to get started:</h3>
        <ol style="color: #B8B5D1; font-size: 14px; line-height: 1.8; margin: 0; padding-left: 20px;">
          <li>Upload photos of your family members</li>
          <li>Choose a story template or create your own</li>
          <li>Watch the magic happen as AI creates your book!</li>
        </ol>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center;">
        <a href="${appUrl}/create" style="display: inline-block; background-color: #F4C95D; color: #14163A; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
          Create Your First Book
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="text-align: center; margin-top: 32px;">
      <p style="color: #6B6999; font-size: 12px; margin: 0;">
        Questions? Reply to this email or visit our <a href="${appUrl}/faq" style="color: #F4C95D;">FAQ</a>.<br><br>
        <a href="${appUrl}" style="color: #F4C95D;">fableandme.com</a>
      </p>
    </div>
  </div>
</body>
</html>
      `,
      text: `
Welcome to Fable & Me! 🌟

Hi ${data.userName || "there"},

Your email is verified and your account is ready! You now have 5 free tokens to start creating magical storybooks starring your family.

Here's how to get started:
1. Upload photos of your family members
2. Choose a story template or create your own
3. Watch the magic happen as AI creates your book!

Create your first book: ${appUrl}/create

Questions? Reply to this email or visit our FAQ at ${appUrl}/faq

---
Fable & Me - Picture books starring your family
      `.trim(),
    });

    if (error) {
      console.error("[EMAIL] Failed to send welcome email:", error);
      return { success: false, error: error.message };
    }

    console.log(`[EMAIL] Welcome email sent to ${data.to}`);
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[EMAIL] Error sending welcome email:", message);
    return { success: false, error: message };
  }
}

interface PurchaseConfirmationEmailData {
  to: string;
  userName?: string;
  packName: string;
  tokensAdded: number;
  bonusTokens?: number;
  amountPaid: string; // e.g., "$9.99 AUD"
  newBalance: number;
}

/**
 * Send purchase confirmation email after Stripe payment
 */
export async function sendPurchaseConfirmationEmail(data: PurchaseConfirmationEmailData): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";

    const totalTokens = data.tokensAdded + (data.bonusTokens || 0);
    const bonusSection = data.bonusTokens ? `
      <tr>
        <td style="color: #B8B5D1; padding: 8px 0;">Loyalty Bonus (15%)</td>
        <td style="color: #2DD4BF; text-align: right; padding: 8px 0;">+${data.bonusTokens} tokens</td>
      </tr>
    ` : "";

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: `Receipt: ${data.packName} - ${totalTokens} tokens`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Purchase Confirmation - Fable & Me</title>
</head>
<body style="margin: 0; padding: 0; background-color: #14163A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <!-- Header -->
    <div style="text-align: center; margin-bottom: 32px;">
      <h1 style="color: #F4C95D; font-size: 28px; margin: 0;">Fable & Me</h1>
    </div>

    <!-- Main Card -->
    <div style="background-color: #1E2050; border-radius: 16px; padding: 32px; border: 1px solid #3D3A6E;">
      <h2 style="color: #FFFFFF; font-size: 24px; margin: 0 0 8px 0; text-align: center;">
        Thank you for your purchase! 💫
      </h2>
      <p style="color: #B8B5D1; font-size: 14px; text-align: center; margin: 0 0 24px 0;">
        Your tokens have been added to your account
      </p>

      <!-- Receipt -->
      <div style="background-color: #14163A; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="color: #B8B5D1; padding: 8px 0;">Package</td>
            <td style="color: #FFFFFF; text-align: right; padding: 8px 0; font-weight: bold;">${data.packName}</td>
          </tr>
          <tr>
            <td style="color: #B8B5D1; padding: 8px 0;">Tokens</td>
            <td style="color: #F4C95D; text-align: right; padding: 8px 0;">+${data.tokensAdded} tokens</td>
          </tr>
          ${bonusSection}
          <tr style="border-top: 1px solid #3D3A6E;">
            <td style="color: #B8B5D1; padding: 12px 0 8px 0;">Amount Paid</td>
            <td style="color: #FFFFFF; text-align: right; padding: 12px 0 8px 0; font-weight: bold;">${data.amountPaid}</td>
          </tr>
        </table>
      </div>

      <!-- New Balance -->
      <div style="text-align: center; margin-bottom: 24px;">
        <p style="color: #B8B5D1; font-size: 14px; margin: 0 0 4px 0;">Your new balance</p>
        <p style="color: #F4C95D; font-size: 32px; font-weight: bold; margin: 0;">${data.newBalance} tokens</p>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center;">
        <a href="${appUrl}/create" style="display: inline-block; background-color: #F4C95D; color: #14163A; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
          Start Creating
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="text-align: center; margin-top: 32px;">
      <p style="color: #6B6999; font-size: 12px; margin: 0;">
        Questions about your purchase? Reply to this email.<br><br>
        <a href="${appUrl}" style="color: #F4C95D;">fableandme.com</a>
      </p>
    </div>
  </div>
</body>
</html>
      `,
      text: `
Thank you for your purchase! 💫

Hi ${data.userName || "there"},

Your tokens have been added to your account.

RECEIPT
-------
Package: ${data.packName}
Tokens: +${data.tokensAdded}${data.bonusTokens ? `\nLoyalty Bonus: +${data.bonusTokens}` : ""}
Amount Paid: ${data.amountPaid}

Your new balance: ${data.newBalance} tokens

Start creating: ${appUrl}/create

Questions about your purchase? Reply to this email.

---
Fable & Me - Picture books starring your family
      `.trim(),
    });

    if (error) {
      console.error("[EMAIL] Failed to send purchase confirmation email:", error);
      return { success: false, error: error.message };
    }

    console.log(`[EMAIL] Purchase confirmation email sent to ${data.to} for ${data.packName}`);
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[EMAIL] Error sending purchase confirmation email:", message);
    return { success: false, error: message };
  }
}

interface SpendingAlertEmailData {
  todaySpend: number;
  dailyCap: number;
  percentUsed: number;
}

/**
 * Send spending alert email to admin when daily spend reaches threshold
 */
export async function sendSpendingAlertEmail(data: SpendingAlertEmailData): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();
    const adminEmail = process.env.ADMIN_EMAIL || process.env.SUPPORT_EMAIL || "hello@fableandme.com";
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: adminEmail,
      subject: `⚠️ Spending Alert: ${data.percentUsed.toFixed(0)}% of daily cap used`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
</head>
<body style="font-family: sans-serif; padding: 20px; background-color: #14163A; color: #FFFFFF;">
  <div style="max-width: 500px; margin: 0 auto; background-color: #1E2050; padding: 24px; border-radius: 12px;">
    <h2 style="color: #F4C95D; margin-top: 0;">⚠️ Daily Spending Alert</h2>

    <p style="color: #B8B5D1;">Your Fable & Me generation costs have reached <strong style="color: #F4C95D;">${data.percentUsed.toFixed(0)}%</strong> of the daily cap.</p>

    <div style="background-color: #14163A; padding: 16px; border-radius: 8px; margin: 20px 0;">
      <p style="margin: 0 0 8px 0; color: #B8B5D1;">Today's Spend: <strong style="color: #FFFFFF;">$${data.todaySpend.toFixed(2)}</strong></p>
      <p style="margin: 0; color: #B8B5D1;">Daily Cap: <strong style="color: #FFFFFF;">$${data.dailyCap.toFixed(2)}</strong></p>
    </div>

    <p style="color: #B8B5D1; font-size: 14px;">
      If spending continues at this rate, generation may be paused when the cap is reached.
    </p>

    <a href="${appUrl}/admin/spending" style="display: inline-block; background-color: #F4C95D; color: #14163A; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: bold; margin-top: 16px;">
      View Spending Controls
    </a>
  </div>
</body>
</html>
      `,
      text: `
⚠️ Daily Spending Alert

Your Fable & Me generation costs have reached ${data.percentUsed.toFixed(0)}% of the daily cap.

Today's Spend: $${data.todaySpend.toFixed(2)}
Daily Cap: $${data.dailyCap.toFixed(2)}

If spending continues at this rate, generation may be paused when the cap is reached.

View spending controls: ${appUrl}/admin/spending
      `.trim(),
    });

    if (error) {
      console.error("[EMAIL] Failed to send spending alert email:", error);
      return { success: false, error: error.message };
    }

    console.log(`[EMAIL] Spending alert sent - ${data.percentUsed.toFixed(0)}% of daily cap used`);
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[EMAIL] Error sending spending alert email:", message);
    return { success: false, error: message };
  }
}

interface NewsletterConfirmationEmailData {
  to: string;
}

/**
 * Send newsletter subscription confirmation email
 */
export async function sendNewsletterConfirmationEmail(data: NewsletterConfirmationEmailData): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: data.to,
      subject: "Welcome to the Fable & Me newsletter!",
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to the Newsletter</title>
</head>
<body style="margin: 0; padding: 0; background-color: #14163A; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <!-- Header -->
    <div style="text-align: center; margin-bottom: 32px;">
      <h1 style="color: #F4C95D; font-size: 28px; margin: 0;">Fable & Me</h1>
    </div>

    <!-- Main Card -->
    <div style="background-color: #1E2050; border-radius: 16px; padding: 32px; border: 1px solid #3D3A6E;">
      <h2 style="color: #FFFFFF; font-size: 24px; margin: 0 0 16px 0; text-align: center;">
        You are on the list! 📬
      </h2>

      <p style="color: #B8B5D1; font-size: 16px; line-height: 1.6; margin: 0 0 24px 0; text-align: center;">
        Thank you for subscribing to our newsletter! You will be the first to know about:
      </p>

      <div style="background-color: #14163A; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
        <ul style="color: #B8B5D1; font-size: 14px; line-height: 1.8; margin: 0; padding-left: 20px;">
          <li>New story templates and adventures</li>
          <li>Feature updates and improvements</li>
          <li>Exclusive offers and early access</li>
          <li>When printed books become available!</li>
        </ul>
      </div>

      <!-- CTA Button -->
      <div style="text-align: center;">
        <a href="${appUrl}/create" style="display: inline-block; background-color: #F4C95D; color: #14163A; text-decoration: none; padding: 14px 32px; border-radius: 8px; font-weight: bold; font-size: 16px;">
          Create a Book Now
        </a>
      </div>
    </div>

    <!-- Footer -->
    <div style="text-align: center; margin-top: 32px;">
      <p style="color: #6B6999; font-size: 12px; margin: 0;">
        You can unsubscribe at any time by clicking the link in future emails.<br><br>
        <a href="${appUrl}" style="color: #F4C95D;">fableandme.com</a>
      </p>
    </div>
  </div>
</body>
</html>
      `,
      text: `
You're on the list! 📬

Thank you for subscribing to the Fable & Me newsletter!

You'll be the first to know about:
- New story templates and adventures
- Feature updates and improvements
- Exclusive offers and early access
- When printed books become available!

Create a book now: ${appUrl}/create

You can unsubscribe at any time by clicking the link in future emails.

---
Fable & Me - Picture books starring your family
      `.trim(),
    });

    if (error) {
      console.error("[EMAIL] Failed to send newsletter confirmation email:", error);
      return { success: false, error: error.message };
    }

    console.log(`[EMAIL] Newsletter confirmation email sent to ${data.to}`);
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[EMAIL] Error sending newsletter confirmation email:", message);
    return { success: false, error: message };
  }
}

interface ContactFormEmailData {
  name: string;
  email: string;
  message: string;
}

/**
 * Send contact form email to support
 */
export async function sendContactFormEmail(data: ContactFormEmailData): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();
    const supportEmail = process.env.SUPPORT_EMAIL || "hello@fableandme.com";

    const { error } = await resend.emails.send({
      from: FROM_EMAIL,
      to: supportEmail,
      replyTo: data.email,
      subject: `Contact Form: ${data.name}`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
</head>
<body style="font-family: sans-serif; padding: 20px;">
  <h2>New Contact Form Submission</h2>
  <p><strong>Name:</strong> ${data.name}</p>
  <p><strong>Email:</strong> <a href="mailto:${data.email}">${data.email}</a></p>
  <hr>
  <p><strong>Message:</strong></p>
  <p style="white-space: pre-wrap;">${data.message}</p>
</body>
</html>
      `,
      text: `
New Contact Form Submission

Name: ${data.name}
Email: ${data.email}

Message:
${data.message}
      `.trim(),
    });

    if (error) {
      console.error("[EMAIL] Failed to send contact form email:", error);
      return { success: false, error: error.message };
    }

    console.log(`[EMAIL] Contact form email sent from ${data.email}`);
    return { success: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("[EMAIL] Error sending contact form email:", message);
    return { success: false, error: message };
  }
}
