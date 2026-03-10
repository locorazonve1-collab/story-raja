import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { generateDiagnosis } from "@/lib/ai";

// We need a service role key if bypassing RLS, but for MVP anon is okay if RLS is disabled
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { draftId } = await req.json();
    if (!draftId) {
      return NextResponse.json({ error: "Missing draftId" }, { status: 400 });
    }

    // 1. Fetch Draft and Project info from Supabase
    const { data: draft, error: fetchError } = await supabase
      .from("draft_versions")
      .select("*")
      .eq("id", draftId)
      .single();

    if (fetchError || !draft) {
      return NextResponse.json({ error: "Draft not found" }, { status: 404 });
    }

    // 2. Fetch all feedback for this draft
    const { data: feedbacks, error: fbError } = await supabase
      .from("feedbacks")
      .select("*")
      .eq("draft_id", draftId);

    if (fbError || !feedbacks || feedbacks.length === 0) {
      return NextResponse.json({ error: "No feedback to analyze" }, { status: 400 });
    }

    // 3. Create initial Analysis Result record (pending)
    const { data: resultRecord, error: insertError } = await supabase
      .from("analysis_results")
      .insert([{ 
        draft_id: draftId, 
        status: "processing" 
      }])
      .select()
      .single();

    if (insertError || !resultRecord) {
       return NextResponse.json({ error: "Failed to initialize analysis" }, { status: 500 });
    }

    // Combine contextual feedback
    const feedbackContextString = feedbacks
      .map((fb) => `[${fb.author_name}]: ${fb.content}`)
      .join("\n\n");

    // 4. Do AI generation asynchronously so we don't block the UI forever,
    //    BUT since we want the result quickly in a typical NextJS app, 
    //    we can await it or offload it. Vercel routes have a timeout.
    //    For this MVP, we will await it directly.

    try {
      const aiResult = await generateDiagnosis(draft.treatment_text, feedbackContextString);
      
      // Update result record with success and JSON data
      await supabase
        .from("analysis_results")
        .update({
          status: "completed",
          analysis_json: {
            feedback_classification: aiResult.feedback_classification,
            narrative_diagnosis: aiResult.narrative_diagnosis,
            revision_strategies: aiResult.revision_strategies,
            draft_revision_suggestion: aiResult.draft_revision_suggestion
          },
          clarification_qa: aiResult.clarification_qa
        })
        .eq("id", resultRecord.id);

    } catch (aiError: any) {
      console.error("AI Generation failed:", aiError);
      // Update result record as failed
      await supabase
        .from("analysis_results")
        .update({
          status: "failed",
          analysis_json: { error: aiError.message }
        })
        .eq("id", resultRecord.id);
    }

    // Return the created ID so the frontend can redirect to it immediately
    return NextResponse.json({ success: true, id: resultRecord.id });

  } catch (err: any) {
    console.error("Analysis Endpoint Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
