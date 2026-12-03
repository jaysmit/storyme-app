import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Collect all user data
    const exportData: Record<string, unknown> = {
      exportDate: new Date().toISOString(),
      userId: user.id,
      email: user.email,
    };

    // Profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    exportData.profile = profile;

    // Characters (excluding actual image URLs for privacy - just metadata)
    const { data: characters } = await supabase
      .from("characters")
      .select("id, name, character_type, age, sex, height_cm, generation_status, created_at")
      .eq("user_id", user.id);
    exportData.characters = characters || [];

    // Crews
    const { data: crews } = await supabase
      .from("crews")
      .select("id, name, created_at")
      .eq("user_id", user.id);
    exportData.crews = crews || [];

    // Crew members
    if (crews && crews.length > 0) {
      const crewIds = crews.map((c) => c.id);
      const { data: crewMembers } = await supabase
        .from("crew_members")
        .select("id, crew_id, character_id, role")
        .in("crew_id", crewIds);
      exportData.crewMembers = crewMembers || [];
    } else {
      exportData.crewMembers = [];
    }

    // Books (metadata only, not generated images)
    const { data: books } = await supabase
      .from("books")
      .select("id, story_id, art_style_id, status, blueprint_id, blueprint_format, created_at, updated_at, purchased")
      .eq("user_id", user.id);
    exportData.books = books || [];

    // Book favorites
    const { data: favorites } = await supabase
      .from("favorites")
      .select("id, book_id, created_at")
      .eq("user_id", user.id);
    exportData.bookFavorites = favorites || [];

    // Story favorites
    const { data: storyFavorites } = await supabase
      .from("story_favorites")
      .select("id, story_slug, created_at")
      .eq("user_id", user.id);
    exportData.storyFavorites = storyFavorites || [];

    // Token transactions
    const { data: tokenTransactions } = await supabase
      .from("token_transactions")
      .select("id, amount, action, description, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    exportData.tokenTransactions = tokenTransactions || [];

    // Current token balance
    exportData.tokenBalance = profile?.tokens || 0;

    // Generation logs (metadata only)
    const { data: generationLogs } = await supabase
      .from("generation_logs")
      .select("id, event_type, status, duration_ms, tokens_used, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100); // Limit to last 100 for performance
    exportData.generationLogs = generationLogs || [];

    // Return as downloadable JSON
    return new NextResponse(JSON.stringify(exportData, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="fableandme-data-export-${new Date().toISOString().split("T")[0]}.json"`,
      },
    });
  } catch (error) {
    console.error("Data export error:", error);
    return NextResponse.json(
      { error: "Failed to export data" },
      { status: 500 }
    );
  }
}
