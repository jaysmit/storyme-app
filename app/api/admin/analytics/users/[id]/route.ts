import { NextRequest, NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/admin/auth";
import { createClient } from "@/lib/supabase/server";

interface TimelineEvent {
  id: string;
  type: "generation" | "book_created" | "book_completed" | "character_created" | "token_purchase";
  timestamp: string;
  title: string;
  description: string;
  status: "completed" | "failed" | "pending";
  cost?: number;
  metadata?: Record<string, unknown>;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminCheck = await requireAdminAuth();
  if (adminCheck.error) return adminCheck.error;

  const { id: userId } = await params;

  if (!userId) {
    return NextResponse.json({ error: "User ID required" }, { status: 400 });
  }

  const supabase = await createClient();

  try {
    // Get user profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (!profile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Get user's generation logs
    const { data: generationLogs } = await supabase
      .from("generation_logs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(100);

    // Get user's books
    const { data: books } = await supabase
      .from("books")
      .select("id, title, status, created_at, updated_at, expected_page_count")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    // Get user's characters
    const { data: characters } = await supabase
      .from("characters")
      .select("id, name, created_at, generated_image_url")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    // Build timeline from all events
    const timeline: TimelineEvent[] = [];

    // Add generation events
    if (generationLogs) {
      for (const log of generationLogs) {
        const eventType = log.event_type as string;
        let title = "Generation";
        let description = "";

        if (eventType.includes("cover")) {
          title = "Cover Generation";
          description = log.is_regenerate ? "Regenerated cover" : "Generated cover";
        } else if (eventType.includes("page")) {
          title = `Page ${log.page_number || "?"} Generation`;
          description = log.is_regenerate ? "Regenerated page" : "Generated page";
        } else if (eventType.includes("caricature")) {
          title = "Character Illustration";
          description = "Generated character caricature";
        }

        if (log.error_message) {
          description += ` - Error: ${log.error_message}`;
        }

        timeline.push({
          id: log.id,
          type: "generation",
          timestamp: log.created_at,
          title,
          description,
          status: log.status === "completed" ? "completed" : log.status === "failed" ? "failed" : "pending",
          cost: log.estimated_cost_usd,
          metadata: {
            eventType: log.event_type,
            bookId: log.book_id,
            durationMs: log.duration_ms,
            modelUsed: log.model_used,
          },
        });
      }
    }

    // Add book creation events
    if (books) {
      for (const book of books) {
        timeline.push({
          id: `book-created-${book.id}`,
          type: "book_created",
          timestamp: book.created_at,
          title: "Book Created",
          description: book.title || "Untitled Book",
          status: "completed",
          metadata: {
            bookId: book.id,
            pageCount: book.expected_page_count,
          },
        });

        // If completed, add completion event
        if (book.status === "completed") {
          timeline.push({
            id: `book-completed-${book.id}`,
            type: "book_completed",
            timestamp: book.updated_at || book.created_at,
            title: "Book Completed",
            description: `${book.title || "Untitled"} finished generating`,
            status: "completed",
            metadata: { bookId: book.id },
          });
        }
      }
    }

    // Add character creation events
    if (characters) {
      for (const char of characters) {
        timeline.push({
          id: `char-${char.id}`,
          type: "character_created",
          timestamp: char.created_at,
          title: "Character Created",
          description: char.name,
          status: char.generated_image_url ? "completed" : "pending",
          metadata: { characterId: char.id },
        });
      }
    }

    // Sort timeline by timestamp descending
    timeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Calculate summary stats
    const totalGenerations = generationLogs?.length || 0;
    const successfulGenerations = generationLogs?.filter(l => l.status === "completed").length || 0;
    const failedGenerations = generationLogs?.filter(l => l.status === "failed").length || 0;
    const totalCost = generationLogs?.reduce((sum, l) => sum + (l.estimated_cost_usd || 0), 0) || 0;
    const totalBooks = books?.length || 0;
    const completedBooks = books?.filter(b => b.status === "completed").length || 0;
    const totalCharacters = characters?.length || 0;

    return NextResponse.json({
      user: {
        id: profile.id,
        email: profile.email,
        name: profile.full_name,
        createdAt: profile.created_at,
        tokensRemaining: profile.tokens || 0,
        isAdmin: profile.is_admin || false,
      },
      stats: {
        totalGenerations,
        successfulGenerations,
        failedGenerations,
        successRate: totalGenerations > 0 ? Math.round((successfulGenerations / totalGenerations) * 100) : 0,
        totalCost,
        totalBooks,
        completedBooks,
        totalCharacters,
      },
      timeline,
      books: books || [],
      characters: characters || [],
    });
  } catch (error) {
    console.error("[admin/users/[id]] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch user data" },
      { status: 500 }
    );
  }
}
