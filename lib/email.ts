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
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://storyme-app-roan.vercel.app";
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
