import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";

/**
 * DELETE /api/account/delete
 * Delete user account and all associated data
 */
export async function DELETE() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Use service role client for deletion (bypasses RLS)
  const serviceClient = createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  try {
    console.log(`[ACCOUNT] Starting deletion for user ${user.id}`);

    // Delete in order to respect foreign key constraints
    // 1. Delete book pages and related data
    const { data: userBooks } = await serviceClient
      .from("books")
      .select("id")
      .eq("user_id", user.id);

    if (userBooks && userBooks.length > 0) {
      const bookIds = userBooks.map(b => b.id);

      // Delete generation logs for user's books
      await serviceClient
        .from("generation_logs")
        .delete()
        .in("book_id", bookIds);
    }

    // 2. Delete generation logs for user (character generations, etc.)
    await serviceClient
      .from("generation_logs")
      .delete()
      .eq("user_id", user.id);

    // 3. Delete books (cascade should handle pages)
    await serviceClient
      .from("books")
      .delete()
      .eq("user_id", user.id);

    // 4. Delete characters
    await serviceClient
      .from("characters")
      .delete()
      .eq("user_id", user.id);

    // 5. Delete story favorites
    await serviceClient
      .from("story_favorites")
      .delete()
      .eq("user_id", user.id);

    // 6. Delete token transactions
    await serviceClient
      .from("token_transactions")
      .delete()
      .eq("user_id", user.id);

    // 7. Delete profile
    await serviceClient
      .from("profiles")
      .delete()
      .eq("id", user.id);

    // 8. Delete storage files
    // Characters bucket
    const { data: charFiles } = await serviceClient.storage
      .from("characters")
      .list(user.id);
    if (charFiles && charFiles.length > 0) {
      const charPaths = charFiles.map(f => `${user.id}/${f.name}`);
      await serviceClient.storage.from("characters").remove(charPaths);
    }

    // Books bucket
    const { data: bookFiles } = await serviceClient.storage
      .from("books")
      .list(user.id);
    if (bookFiles && bookFiles.length > 0) {
      const bookPaths = bookFiles.map(f => `${user.id}/${f.name}`);
      await serviceClient.storage.from("books").remove(bookPaths);
    }

    // Previews bucket
    const { data: previewFiles } = await serviceClient.storage
      .from("previews")
      .list(user.id);
    if (previewFiles && previewFiles.length > 0) {
      const previewPaths = previewFiles.map(f => `${user.id}/${f.name}`);
      await serviceClient.storage.from("previews").remove(previewPaths);
    }

    // 9. Delete auth user (this logs them out)
    const { error: authError } = await serviceClient.auth.admin.deleteUser(user.id);
    if (authError) {
      console.error("[ACCOUNT] Failed to delete auth user:", authError);
      // Continue anyway - data is deleted
    }

    console.log(`[ACCOUNT] Successfully deleted user ${user.id}`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ACCOUNT] Error deleting account:", error);
    return NextResponse.json(
      { error: "Failed to delete account" },
      { status: 500 }
    );
  }
}
