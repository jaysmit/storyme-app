import { NextRequest, NextResponse } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { isEmailConfigured, sendEmail } from "@/lib/email";

interface BugReportPayload {
  bookId?: string;
  bookTitle?: string;
  pageNumber?: number;
  errorMessage?: string;
  errorType?: "generation_failed" | "page_stuck" | "other";
  description?: string;
  contactEmail?: string;
  userAgent?: string;
  url?: string;
  timestamp?: string;
}

/**
 * POST /api/bug-report
 * Submit a bug report from a user
 */
export async function POST(request: NextRequest) {
  try {
    const payload: BugReportPayload = await request.json();

    // Get user if logged in (optional)
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    // Build report object
    const report = {
      user_id: user?.id || null,
      book_id: payload.bookId || null,
      report_type: payload.errorType || "other",
      context: {
        bookTitle: payload.bookTitle,
        pageNumber: payload.pageNumber,
        errorMessage: payload.errorMessage,
        userAgent: payload.userAgent,
        url: payload.url,
      },
      description: payload.description || null,
      contact_email: payload.contactEmail || user?.email || null,
      status: "new",
      created_at: payload.timestamp || new Date().toISOString(),
    };

    // Store in database using service client
    const serviceClient = createServiceClient();
    const { error: insertError } = await serviceClient
      .from("bug_reports")
      .insert(report);

    if (insertError) {
      // If table doesn't exist, log but don't fail
      if (insertError.code === "42P01") {
        console.log("[BUG_REPORT] Table doesn't exist yet, skipping DB insert");
      } else {
        console.error("[BUG_REPORT] DB insert failed:", insertError);
      }
    }

    // Send email notification to admin
    if (isEmailConfigured()) {
      try {
        const adminEmail = process.env.ADMIN_EMAIL || "hello@fableandme.com";

        await sendEmail({
          to: adminEmail,
          subject: `[Bug Report] ${payload.errorType || "Issue"} - ${payload.bookTitle || "Unknown book"}`,
          html: `
            <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #1a1a2e; margin-bottom: 20px;">New Bug Report</h2>

              <div style="background: #f5f5f5; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
                <h3 style="margin: 0 0 12px 0; color: #333;">Context</h3>
                ${payload.bookTitle ? `<p style="margin: 4px 0;"><strong>Book:</strong> ${payload.bookTitle}</p>` : ""}
                ${payload.bookId ? `<p style="margin: 4px 0;"><strong>Book ID:</strong> <code>${payload.bookId}</code></p>` : ""}
                ${payload.pageNumber !== undefined ? `<p style="margin: 4px 0;"><strong>Page:</strong> ${payload.pageNumber === 0 ? "Cover" : payload.pageNumber}</p>` : ""}
                ${payload.errorType ? `<p style="margin: 4px 0;"><strong>Error Type:</strong> ${payload.errorType}</p>` : ""}
                ${payload.errorMessage ? `<p style="margin: 4px 0; color: #dc2626;"><strong>Error:</strong> ${payload.errorMessage}</p>` : ""}
              </div>

              ${payload.description ? `
              <div style="background: #fff; border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
                <h3 style="margin: 0 0 12px 0; color: #333;">User Description</h3>
                <p style="margin: 0; white-space: pre-wrap;">${payload.description}</p>
              </div>
              ` : ""}

              <div style="background: #f5f5f5; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
                <h3 style="margin: 0 0 12px 0; color: #333;">User Info</h3>
                ${user?.email ? `<p style="margin: 4px 0;"><strong>Logged in as:</strong> ${user.email}</p>` : "<p style=\"margin: 4px 0;\"><em>Not logged in</em></p>"}
                ${payload.contactEmail ? `<p style="margin: 4px 0;"><strong>Contact email:</strong> ${payload.contactEmail}</p>` : ""}
                ${payload.url ? `<p style="margin: 4px 0;"><strong>URL:</strong> ${payload.url}</p>` : ""}
              </div>

              <div style="font-size: 12px; color: #666;">
                <p><strong>Timestamp:</strong> ${payload.timestamp || new Date().toISOString()}</p>
                ${payload.userAgent ? `<p><strong>User Agent:</strong> ${payload.userAgent}</p>` : ""}
              </div>
            </div>
          `,
        });
        console.log("[BUG_REPORT] Email sent to admin");
      } catch (emailError) {
        console.error("[BUG_REPORT] Failed to send email:", emailError);
      }
    }

    console.log("[BUG_REPORT] Report submitted:", {
      userId: user?.id,
      bookId: payload.bookId,
      errorType: payload.errorType,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[BUG_REPORT] Error:", error);
    return NextResponse.json({ error: "Failed to submit report" }, { status: 500 });
  }
}
