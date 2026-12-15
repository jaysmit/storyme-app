import { NextRequest, NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { createClient } from "@/lib/supabase/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { generateSinglePage, type CharacterInput } from "@/lib/page-generation";
import { type PageStatus, type PageVersion, GENERATION_CONFIG } from "@/lib/types";
import {
  startGenerationLog,
  completeGenerationLog,
  failGenerationLog,
} from "@/lib/generation-logs";
import {
  validateBookCompletion,
  logValidationResult,
} from "@/lib/book-validation";
import {
  claimPageForGeneration,
  isPageStalled,
  isClaimExpired,
  generateWorkerId,
  calculatePagesToTrigger,
  logGenerationStatus,
} from "@/lib/generation-manager";
import { checkSpendingAllowed, checkAndSendSpendingAlert } from "@/lib/spending-check";
import { sendBookCompletionEmail, isEmailConfigured } from "@/lib/email";
import { getPageImageSize, getGenerationModel } from "@/lib/generation-config";

/**
 * Reorder characters to match the specified order of IDs.
 * This is necessary because Supabase .in() doesn't preserve order.
 */
function reorderCharacters(
  characters: CharacterInput[],
  orderedIds: string[]
): CharacterInput[] {
  const charMap = new Map(characters.map((c) => [c.id, c]));
  const ordered: CharacterInput[] = [];

  for (const id of orderedIds) {
    const char = charMap.get(id);
    if (char) {
      ordered.push(char);
    }
  }

  return ordered;
}

// POST /api/books/[id]/generate-page - Generate a single interior page
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Parse body first to check for internal call
  let body: {
    pageId?: string;
    pageNumber?: number;
    fromCron?: boolean;
    workerId?: string;
    internalSecret?: string;
    editInstructions?: string;
  } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Allow internal server-to-server calls with secret (for cron/triggers)
  const isInternalCall = body.internalSecret === process.env.CRON_SECRET && process.env.CRON_SECRET;

  let supabase;
  let userId: string;

  if (isInternalCall) {
    // Internal call - use service role client (no cookies needed)
    supabase = createServiceClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // Get user_id from the book itself
    const { data: bookCheck } = await supabase
      .from("books")
      .select("user_id")
      .eq("id", id)
      .single();

    if (!bookCheck) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }
    userId = bookCheck.user_id;
    console.log(`[INTERNAL] Processing page for book ${id.slice(0, 8)} (user: ${userId.slice(0, 8)})`);
  } else {
    // Normal user call - use cookie-based client
    supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    userId = user.id;
  }

  try {
    // Body already parsed above for internal call check
    // Extract fields from body
    let { pageId, pageNumber, workerId: providedWorkerId } = body;

    if (!pageId && pageNumber === undefined) {
      return NextResponse.json(
        { error: "Missing pageId or pageNumber in request body" },
        { status: 400 }
      );
    }

    // Generate or use provided worker ID for job claiming
    const workerId = providedWorkerId || generateWorkerId();

    // Get the book (ownership already verified for internal calls, or filter by user_id)
    let bookQuery = supabase.from("books").select("*").eq("id", id);
    if (!isInternalCall) {
      bookQuery = bookQuery.eq("user_id", userId);
    }
    const { data: book, error: fetchError } = await bookQuery.single();

    if (fetchError || !book) {
      return NextResponse.json({ error: "Book not found" }, { status: 404 });
    }

    // Allow generation for books in generating_full, completed, or preview_ready status
    // This enables regeneration of failed/missing pages after initial generation
    const allowedStatuses = ["generating_full", "completed", "preview_ready", "cover_approved", "incomplete"];
    if (!allowedStatuses.includes(book.status)) {
      return NextResponse.json(
        { error: `Cannot generate page - book status is "${book.status}", expected one of: ${allowedStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    // Check spending controls (kill switch + daily cap)
    const spendingCheck = await checkSpendingAllowed();
    if (!spendingCheck.allowed) {
      console.log(`[SPENDING] Generation blocked: ${spendingCheck.reason}`);
      return NextResponse.json(
        { error: spendingCheck.reason, spendingBlocked: true },
        { status: 503 }
      );
    }

    // Check if page exists in page_statuses
    let pageStatuses: PageStatus[] = book.page_statuses || [];

    // Find by pageId or pageNumber
    let pageIndex: number;
    if (pageId) {
      pageIndex = pageStatuses.findIndex((p) => p.pageId === pageId);
    } else {
      pageIndex = pageStatuses.findIndex((p) => p.pageNumber === pageNumber);
    }

    if (pageIndex === -1) {
      return NextResponse.json(
        { error: `Page "${pageId || `number ${pageNumber}`}" not found in book page_statuses` },
        { status: 400 }
      );
    }

    let pageStatus = pageStatuses[pageIndex];
    // Ensure we have pageId for consistency
    pageId = pageStatus.pageId;

    // Check if page is already completed
    if (pageStatus.status === "completed") {
      return NextResponse.json({
        pageId,
        status: "completed",
        url: pageStatus.url,
        message: "Page already generated",
      });
    }

    // DUPLICATE PREVENTION: Check if page is claimed by another worker
    if (pageStatus.status === "generating") {
      const isStalled = isPageStalled(pageStatus);
      const isExpired = isClaimExpired(pageStatus);

      // If claimed by another worker and not stalled/expired, skip
      if (pageStatus.claimedBy && pageStatus.claimedBy !== workerId && !isStalled && !isExpired) {
        console.log(`[SKIP] Page ${pageId} already claimed by ${pageStatus.claimedBy} (worker: ${workerId})`);
        return NextResponse.json({
          pageId,
          status: "generating",
          message: "Page already being generated by another worker",
          claimedBy: pageStatus.claimedBy,
        });
      }

      // If stalled or expired, we can take over
      if (isStalled || isExpired) {
        console.log(`[TAKEOVER] Page ${pageId} was ${isStalled ? 'stalled' : 'expired'}, taking over (old: ${pageStatus.claimedBy}, new: ${workerId})`);
      }
    }

    // Get generation config
    const config = book.generation_config;
    if (!config?.bookId || !config?.characterIds) {
      return NextResponse.json(
        { error: "Book missing generation config" },
        { status: 400 }
      );
    }

    // Note: Tokens are checked and deducted upfront in start-full-generation
    // This endpoint assumes tokens were already reserved

    // CLAIM THE PAGE: Atomic update with job claiming fields
    const generationId = `gen-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    pageStatuses[pageIndex] = {
      ...pageStatus,
      status: "generating",
      startedAt: now,
      error: undefined,
      claimedBy: workerId,
      claimedAt: now,
      generationId,
    };

    const { error: claimError } = await supabase
      .from("books")
      .update({
        page_statuses: pageStatuses,
        updated_at: now,
      })
      .eq("id", id);

    if (claimError) {
      console.error(`[CLAIM FAIL] Could not claim page ${pageId}:`, claimError);
      return NextResponse.json(
        { error: "Failed to claim page for generation" },
        { status: 500 }
      );
    }

    console.log(`[CLAIMED] Page ${pageId} claimed by ${workerId} (gen: ${generationId})`);

    // Update pageStatus reference after claim
    pageStatus = pageStatuses[pageIndex];

    // Determine image size for this page
    const isCover = pageStatus.pageNumber === 0 || pageId === "cover";
    const logImageSize = isCover ? getPageImageSize("cover") : getPageImageSize("page");

    // Start generation log for interior page with correct image_size for cost calculation
    const generationLog = await startGenerationLog({
      user_id: userId,
      book_id: id,
      event_type: pageStatus.retryCount > 0 ? "page_regenerate" : "page_generate",
      page_number: pageStatus.pageNumber,
      character_count: config.characterIds.length,
      blueprint_id: config.bookId,
      blueprint_format: book.blueprint_format || "v1",
      is_regenerate: pageStatus.retryCount > 0,
      image_size: logImageSize, // For accurate cost tracking
      model_used: getGenerationModel(isCover ? "cover" : "page"),
    });

    // Use characters snapshot if available (resilient to deleted characters)
    // Otherwise fall back to fetching from database
    let characters: CharacterInput[] = [];

    if (book.characters_snapshot && Array.isArray(book.characters_snapshot) && book.characters_snapshot.length > 0) {
      // Use the stored snapshot - characters are preserved even if deleted
      // Reorder to match characterIds order (snapshot may not be in order)
      console.log(`Using characters snapshot (${book.characters_snapshot.length} characters)`);
      const rawSnapshot = book.characters_snapshot as CharacterInput[];
      characters = reorderCharacters(rawSnapshot, config.characterIds);
      console.log("Snapshot order:", characters.map((c, i) => `${i + 1}. ${c.name}`).join(", "));
    } else {
      // Fall back to fetching from database
      console.log("No characters snapshot, fetching from database");
      let charData: CharacterInput[] | null = null;
      const { data: data1, error: error1 } = await supabase
        .from("characters")
        .select("id, name, character_type, pet_type, age, height_cm, generated_image_url, identity_profile, identity_confirmed")
        .in("id", config.characterIds);

      if (error1?.message?.includes("age") || error1?.message?.includes("identity")) {
        // Some columns don't exist, try minimal query
        const { data: data2 } = await supabase
          .from("characters")
          .select("id, name, character_type, pet_type, generated_image_url")
          .in("id", config.characterIds);
        charData = data2;
      } else {
        charData = data1;
      }

      // Reorder to match characterIds order (important for priority)
      const rawCharacters = charData || [];
      characters = reorderCharacters(rawCharacters, config.characterIds);
      console.log("Fetched order:", characters.map((c, i) => `${i + 1}. ${c.name}`).join(", "));
    }

    // Validate all characters have generated images
    const missingImages = characters.filter((c) => !c.generated_image_url);
    if (missingImages.length > 0) {
      const names = missingImages.map((c) => c.name).join(", ");

      // Update page status to failed
      pageStatuses[pageIndex] = {
        ...pageStatus,
        status: "failed",
        error: `Character illustrations required: ${names}`,
        retryCount: pageStatus.retryCount + 1,
      };
      await supabase
        .from("books")
        .update({ page_statuses: pageStatuses })
        .eq("id", id);

      return NextResponse.json(
        { error: `Character illustrations required: ${names}` },
        { status: 400 }
      );
    }

    // Generate the page
    const result = await generateSinglePage(
      id,
      userId,
      pageId,
      config.bookId,
      characters,
      undefined,  // existingNameMapping
      body.editInstructions  // editInstructions
    );

    if (result.success && result.url) {
      // Save previous version if there was an existing URL (regeneration)
      let versions: PageVersion[] = pageStatus.versions || [];
      if (pageStatus.url) {
        // Add current URL to versions history (most recent first)
        versions = [
          { url: pageStatus.url, createdAt: pageStatus.completedAt || new Date().toISOString() },
          ...versions,
        ].slice(0, 5); // Keep max 5 versions
        console.log(`Saved previous version for page ${pageId}, now have ${versions.length} versions`);
      }

      const completedAt = new Date().toISOString();

      // Update page status to completed and CLEAR CLAIM
      pageStatuses[pageIndex] = {
        ...pageStatus,
        status: "completed",
        url: result.url,
        completedAt,
        error: undefined,
        versions,
        // Clear job claiming fields
        claimedBy: undefined,
        claimedAt: undefined,
        generationId: undefined,
      };

      console.log(`[COMPLETE] Page ${pageId} generated successfully by ${workerId}`);

      // Update preview_pages array with this page
      const previewPages = [...(book.preview_pages || [])];
      const existingPageIndex = previewPages.findIndex(
        (p) => p.page_number === result.pageNumber
      );
      if (existingPageIndex >= 0) {
        previewPages[existingPageIndex] = {
          page_number: result.pageNumber,
          url: result.url,
        };
      } else {
        previewPages.push({
          page_number: result.pageNumber,
          url: result.url,
        });
      }

      // Sort by page number
      previewPages.sort((a, b) => a.page_number - b.page_number);

      // CRITICAL: Validate book completion against blueprint expectations
      // This ensures we don't mark books complete with missing pages
      const validation = await validateBookCompletion(
        pageStatuses,
        config,
        config.bookId
      );
      logValidationResult(validation);

      // Determine new status based on validation
      let newStatus: string;
      if (validation.isComplete && validation.recommendedStatus === "completed") {
        newStatus = "completed";
        console.log(`Book ${id} VALIDATED as complete - all ${validation.expectedPageCount} pages generated`);
      } else if (validation.failedCount > 0 || validation.missingCount > 0) {
        // Has failures but no active generation - mark as incomplete
        const hasActiveGeneration = validation.generatingCount > 0 || validation.pendingCount > 0;
        if (!hasActiveGeneration) {
          newStatus = "incomplete";
          console.log(`Book ${id} marked INCOMPLETE - ${validation.failedCount} failed, ${validation.missingCount} missing`);
        } else {
          newStatus = "generating_full";
        }
      } else {
        newStatus = "generating_full";
      }

      await supabase
        .from("books")
        .update({
          page_statuses: pageStatuses,
          preview_pages: previewPages,
          status: newStatus,
          validation_result: validation,
          validated_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      // Send completion email if book just finished
      if (newStatus === "completed" && isEmailConfigured()) {
        try {
          // Get user email
          const { data: profile } = await supabase
            .from("profiles")
            .select("email, name")
            .eq("id", userId)
            .single();

          if (profile?.email) {
            const coverPage = previewPages.find(p => p.page_number === 0);
            await sendBookCompletionEmail({
              to: profile.email,
              userName: profile.name || undefined,
              bookTitle: config.bookId || "Your Story",
              bookId: id,
              pageCount: validation.expectedPageCount || previewPages.length,
              coverImageUrl: coverPage?.url,
            });
          }
        } catch (emailError) {
          // Log but don't fail the request
          console.error("[EMAIL] Error sending completion email:", emailError);
        }
      }

      // Note: Tokens were already deducted upfront in start-full-generation

      // Complete generation log
      if (generationLog) {
        await completeGenerationLog(generationLog.id, {
          tokens_used: 1, // 1 token per page
          output_url: result.url,
          metadata: {
            page_id: pageId,
            page_number: result.pageNumber,
          },
        });
      }

      // Check if spending alert should be sent (non-blocking)
      waitUntil(checkAndSendSpendingAlert());

      // Chain trigger: Spawn multiple pending pages to maintain parallelism
      // Uses configurable concurrency from GENERATION_CONFIG
      if (!validation.isComplete && validation.pendingCount > 0) {
        // Re-fetch latest page statuses for accurate calculation
        const { data: freshBook } = await supabase
          .from("books")
          .select("page_statuses")
          .eq("id", id)
          .single();

        const freshStatuses: PageStatus[] = freshBook?.page_statuses || pageStatuses;
        const { pagesToTrigger, activeCount, slotsAvailable } = calculatePagesToTrigger(
          freshStatuses,
          GENERATION_CONFIG.DEFAULT_CONCURRENCY
        );

        if (pagesToTrigger.length > 0) {
          // Filter out cover page
          const nonCoverPages = pagesToTrigger.filter(p => p.pageId !== "cover" && p.pageNumber !== 0);

          if (nonCoverPages.length > 0) {
            console.log(`[CHAIN] Triggering ${nonCoverPages.length} pages (${activeCount} active, ${slotsAvailable} slots, concurrency: ${GENERATION_CONFIG.DEFAULT_CONCURRENCY})`);
            const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";

            // Use waitUntil to ensure chain triggers complete
            const chainPromises = nonCoverPages.map((page) =>
              fetch(`${baseUrl}/api/books/${id}/generate-page`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  pageId: page.pageId,
                  fromCron: true, // Treat as background job
                  internalSecret: process.env.CRON_SECRET,
                }),
              })
                .then((res) => {
                  console.log(`[CHAIN] Triggered page ${page.pageId}: status=${res.status}`);
                })
                .catch((err) => {
                  console.error(`[CHAIN] Failed to trigger page ${page.pageId}:`, err);
                })
            );

            waitUntil(Promise.all(chainPromises));
          }
        }
      }

      // Log overall generation status
      logGenerationStatus(id, pageStatuses, "[CHAIN] ");

      return NextResponse.json({
        pageId,
        pageNumber: result.pageNumber,
        status: "completed",
        url: result.url,
        allCompleted: validation.isComplete,
        validation: {
          completedCount: validation.completedCount,
          expectedCount: validation.expectedPageCount,
          failedCount: validation.failedCount,
          missingCount: validation.missingCount,
        },
      });
    } else {
      // Update page status to failed and CLEAR CLAIM
      console.log(`[FAILED] Page ${pageId} generation failed: ${result.error}`);

      pageStatuses[pageIndex] = {
        ...pageStatus,
        status: "failed",
        error: result.error || "Unknown error",
        retryCount: (pageStatus.retryCount || 0) + 1,
        // Clear job claiming fields
        claimedBy: undefined,
        claimedAt: undefined,
        generationId: undefined,
      };

      await supabase
        .from("books")
        .update({
          page_statuses: pageStatuses,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      // Fail generation log
      if (generationLog) {
        await failGenerationLog(generationLog.id, result.error || "Unknown error");
      }

      // Check if we should trigger chain for other pages despite this failure
      const { pagesToTrigger, slotsAvailable } = calculatePagesToTrigger(
        pageStatuses,
        GENERATION_CONFIG.DEFAULT_CONCURRENCY
      );

      if (pagesToTrigger.length > 0 && slotsAvailable > 0) {
        const nonCoverPages = pagesToTrigger.filter(p => p.pageId !== "cover" && p.pageNumber !== 0);
        if (nonCoverPages.length > 0) {
          console.log(`[CHAIN-FAIL] Despite failure, triggering ${nonCoverPages.length} other pages`);
          const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://fableandme.com";

          // Use waitUntil for chain triggers on failure path too
          const failChainPromises = nonCoverPages.slice(0, 2).map((page) => // Limit to 2 on failure
            fetch(`${baseUrl}/api/books/${id}/generate-page`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                pageId: page.pageId,
                fromCron: true,
                internalSecret: process.env.CRON_SECRET,
              }),
            })
              .then((res) => {
                console.log(`[CHAIN-FAIL] Triggered page ${page.pageId}: status=${res.status}`);
              })
              .catch(console.error)
          );

          waitUntil(Promise.all(failChainPromises));
        }
      }

      return NextResponse.json(
        {
          pageId,
          status: "failed",
          error: result.error,
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error generating page:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";

    // Note: generationLog may not be in scope if error happened before it was created
    // The log will remain in "started" status if not completed/failed

    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
