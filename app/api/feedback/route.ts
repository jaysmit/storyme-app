import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email";

interface FeedbackContext {
  page: string;
  url: string;
  userAgent: string;
  screenSize: string;
  timestamp: string;
}

interface FeedbackRequest {
  type: "bug" | "idea" | "praise" | "question";
  message: string;
  rating?: number | null;
  email?: string | null;
  context: FeedbackContext;
}

export async function POST(request: NextRequest) {
  try {
    const body: FeedbackRequest = await request.json();
    const { type, message, rating, email, context } = body;

    if (!message || !type) {
      return NextResponse.json(
        { error: "Message and type are required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // Get current user if logged in
    const { data: { user } } = await supabase.auth.getUser();

    // Store in database
    const { error: dbError } = await supabase
      .from("feedback")
      .insert({
        user_id: user?.id || null,
        email: email || user?.email || null,
        type,
        message,
        rating,
        page: context.page,
        url: context.url,
        user_agent: context.userAgent,
        screen_size: context.screenSize,
        metadata: context,
      });

    if (dbError) {
      console.error("Failed to store feedback:", dbError);
      // Continue anyway - email is backup
    }

    // Send email notification to admin
    const typeEmoji = {
      bug: "🐛 Bug Report",
      idea: "💡 Idea",
      praise: "❤️ Praise",
      question: "❓ Question",
    };

    const adminEmail = process.env.ADMIN_EMAIL || "hello@fableandme.com";

    await sendEmail({
      to: adminEmail,
      subject: `[Fable & Me] ${typeEmoji[type]} from ${email || user?.email || "Anonymous"}`,
      html: `
        <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #14163A;">New Feedback Received</h2>

          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Type</td>
              <td style="padding: 8px; border-bottom: 1px solid #eee;">${typeEmoji[type]}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">From</td>
              <td style="padding: 8px; border-bottom: 1px solid #eee;">${email || user?.email || "Anonymous"}</td>
            </tr>
            ${rating ? `
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Rating</td>
              <td style="padding: 8px; border-bottom: 1px solid #eee;">${rating}/5</td>
            </tr>
            ` : ""}
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Page</td>
              <td style="padding: 8px; border-bottom: 1px solid #eee;">${context.page}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Screen</td>
              <td style="padding: 8px; border-bottom: 1px solid #eee;">${context.screenSize}</td>
            </tr>
            <tr>
              <td style="padding: 8px; border-bottom: 1px solid #eee; font-weight: bold;">Time</td>
              <td style="padding: 8px; border-bottom: 1px solid #eee;">${new Date(context.timestamp).toLocaleString("en-AU", { timeZone: "Australia/Sydney" })}</td>
            </tr>
          </table>

          <div style="background: #f5f5f5; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="margin: 0 0 8px 0; color: #14163A;">Message</h3>
            <p style="margin: 0; white-space: pre-wrap;">${message}</p>
          </div>

          <details style="margin-bottom: 20px;">
            <summary style="cursor: pointer; color: #666;">Technical Details</summary>
            <pre style="background: #f5f5f5; padding: 12px; border-radius: 4px; overflow-x: auto; font-size: 12px;">
User Agent: ${context.userAgent}
Full URL: ${context.url}
User ID: ${user?.id || "Not logged in"}
            </pre>
          </details>

          ${email || user?.email ? `
          <p>
            <a href="mailto:${email || user?.email}" style="color: #B8431F;">Reply to ${email || user?.email}</a>
          </p>
          ` : ""}
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Feedback error:", error);
    return NextResponse.json(
      { error: "Failed to submit feedback" },
      { status: 500 }
    );
  }
}
