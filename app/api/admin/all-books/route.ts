import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin/auth";
import { createServiceClient } from "@/lib/supabase/server";

export async function GET() {
  // Check admin access
  const { error: authError } = await requireAdminAuth();
  if (authError) return authError;

  try {
    const supabase = createServiceClient();

    // Get all books with user info
    const { data: books, error } = await supabase
      .from("books")
      .select(`
        id,
        status,
        created_at,
        user_id,
        preview_pages,
        personalized_pages,
        text_overlays,
        characters_snapshot,
        metadata
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching books:", error);
      return NextResponse.json(
        { error: "Failed to fetch books" },
        { status: 500 }
      );
    }

    // Get all unique user IDs
    const userIds = [...new Set(books?.map((b) => b.user_id).filter(Boolean))];

    // Fetch user emails from auth.users via admin API
    const { data: authData } = await supabase.auth.admin.listUsers();
    const userEmails: Record<string, string> = {};

    if (authData?.users) {
      for (const user of authData.users) {
        if (userIds.includes(user.id)) {
          userEmails[user.id] = user.email || "Unknown";
        }
      }
    }

    // Add user email to each book
    const booksWithEmail = books?.map((book) => ({
      ...book,
      user_email: userEmails[book.user_id] || "Unknown",
    }));

    return NextResponse.json({ books: booksWithEmail || [] });
  } catch (err) {
    console.error("All books API error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
