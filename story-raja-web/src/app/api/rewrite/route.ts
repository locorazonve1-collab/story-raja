import { NextResponse } from "next/server";
import { generateRewrite } from "@/lib/ai";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { draftId, strategies } = await req.json();

    if (!draftId || !strategies || strategies.length === 0) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // 1. Fetch Draft from Supabase to get the original text
    const { data: draft, error: fetchError } = await supabase
      .from("draft_versions")
      .select("treatment_text")
      .eq("id", draftId)
      .single();

    if (fetchError || !draft) {
      return NextResponse.json({ error: "Draft not found" }, { status: 404 });
    }

    // 2. Generate the rewrite using OpenAI
    const newSceneText = await generateRewrite(draft.treatment_text, strategies);

    // Return the generated text to the client
    return NextResponse.json({ success: true, rewritten_text: newSceneText });
    
  } catch (err: any) {
    console.error("Rewrite Endpoint Error:", err);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
