import { NextRequest, NextResponse } from "next/server";
import { sendContactFormEmail, isEmailConfigured } from "@/lib/email";

/**
 * POST /api/contact
 * Handle contact form submissions
 */
export async function POST(request: NextRequest) {
  if (!isEmailConfigured()) {
    // Log the message even if email isn't configured
    const body = await request.json();
    console.log("[CONTACT] Form submission (email not configured):", body);
    return NextResponse.json({ success: true, message: "Message received" });
  }

  try {
    const body = await request.json();
    const { name, email, message } = body;

    // Validate required fields
    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Name, email, and message are required" },
        { status: 400 }
      );
    }

    // Basic email validation
    if (!email.includes("@")) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 }
      );
    }

    // Send the email
    const result = await sendContactFormEmail({ name, email, message });

    if (!result.success) {
      return NextResponse.json(
        { error: "Failed to send message. Please try again later." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, message: "Message sent successfully" });
  } catch (error) {
    console.error("[CONTACT] Error processing contact form:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}
