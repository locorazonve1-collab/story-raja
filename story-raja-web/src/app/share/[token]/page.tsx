"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader } from "@/components/ui/loader";
import { EmptyState } from "@/components/ui/empty-state";
import { MessageSquare, Send } from "lucide-react";

export default function PublicSharePage() {
  const { token } = useParams();

  const [draft, setDraft] = useState<any>(null);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Feedback Form State
  const [authorName, setAuthorName] = useState("");
  const [feedbackContent, setFeedbackContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorLoading, setErrorLoading] = useState(false);

  useEffect(() => {
    if (token) {
      fetchSharedDraft();
    }
  }, [token]);

  const fetchSharedDraft = async () => {
    try {
      setLoading(true);
      
      // Fetch Draft by public_share_token instead of draft_id
      const { data: draftData, error: draftError } = await supabase
        .from("draft_versions")
        .select(`*, story_projects(title)`)
        .eq("public_share_token", token)
        .single();
      
      if (draftError || !draftData) {
        setErrorLoading(true);
        throw draftError || new Error("Draft not found");
      }
      
      setDraft(draftData);

      // Fetch Feedbacks for this draft
      const { data: feedbackData, error: feedbackError } = await supabase
        .from("feedbacks")
        .select("*")
        .eq("draft_id", draftData.id)
        .order("created_at", { ascending: true });

      if (feedbackError) throw feedbackError;
      setFeedbacks(feedbackData || []);

    } catch (err) {
      console.error("Error fetching shared draft data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !feedbackContent.trim() || !draft) return;

    try {
      setIsSubmitting(true);
      const { error } = await supabase
        .from("feedbacks")
        .insert([{ 
          draft_id: draft.id,
          author_name: authorName,
          content: feedbackContent
        }]);

      if (error) throw error;
      
      // Reset form and refresh feedbacks
      setAuthorName("");
      setFeedbackContent("");
      await fetchSharedDraft();
    } catch (err) {
      console.error("Error submitting public feedback", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (errorLoading || !draft) {
    return (
      <div className="flex h-screen items-center justify-center -mt-12">
        <EmptyState 
          title="Draft Not Found" 
          description="This share link might be invalid or the draft may have been deleted."
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Public Header bar */}
      <div className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-10 px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight">{draft.title}</h1>
            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">
              Version {draft.version_number}
            </span>
            <span className="text-xs bg-accent/50 text-accent-foreground px-2 py-1 rounded-sm uppercase tracking-wider font-semibold">
              Reviewer Mode
            </span>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            {draft.story_projects?.title}
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-80px)] overflow-hidden p-6 max-w-7xl mx-auto">
        
        {/* Left Pane: Draft Text */}
        <div className="w-full lg:w-1/2 flex flex-col bg-card border border-border rounded-xl shadow-sm overflow-hidden h-full">
          <div className="px-6 py-4 border-b border-border font-semibold flex justify-between items-center bg-muted/50">
            <span>Treatment text</span>
          </div>
          <div className="p-6 overflow-y-auto font-serif text-lg leading-relaxed text-foreground whitespace-pre-wrap flex-1 select-text">
            {draft.treatment_text}
          </div>
        </div>

        {/* Right Pane: Feedback */}
        <div className="w-full lg:w-1/2 flex flex-col gap-4 h-full">
          
          {/* Feedback List */}
          <div className="flex-1 bg-card border border-border rounded-xl shadow-sm overflow-hidden flex flex-col relative">
            <div className="px-6 py-4 border-b border-border font-semibold flex items-center gap-2 bg-muted/50">
              <MessageSquare className="h-4 w-4" /> Editorial Feedback
              <span className="ml-auto text-xs font-normal text-muted-foreground bg-background px-2 py-1 rounded-md border border-border">
                {feedbacks.length} notes
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {feedbacks.length === 0 ? (
                <EmptyState 
                  title="No feedback yet"
                  description="Be the first to add editorial notes and critiques below."
                  icon={<MessageSquare className="h-8 w-8 text-muted-foreground" />}
                  className="min-h-[200px] border-none"
                />
              ) : (
                feedbacks.map((fb) => (
                  <div key={fb.id} className="bg-muted p-4 rounded-xl text-sm border border-border">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold text-foreground">{fb.author_name}</span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(fb.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-foreground whitespace-pre-wrap">{fb.content}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* New Feedback Form */}
          <Card className="shrink-0 border-primary/20 bg-background/50 backdrop-blur-sm shadow-md">
            <form onSubmit={handleSubmitFeedback}>
              <CardContent className="pt-6 space-y-3 pb-4">
                <Input 
                  placeholder="Your Name (e.g., Editor, Writer)" 
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  disabled={isSubmitting}
                  className="bg-background"
                  required
                />
                <Textarea 
                  placeholder="Type your editorial feedback here..." 
                  className="min-h-[100px] bg-background resize-none focus-visible:ring-primary"
                  value={feedbackContent}
                  onChange={(e) => setFeedbackContent(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </CardContent>
              <CardFooter className="justify-end border-t border-border bg-muted/20 py-3">
                <Button type="submit" disabled={isSubmitting || !authorName.trim() || !feedbackContent.trim()} size="sm" className="w-full sm:w-auto">
                  {isSubmitting ? <Loader size="sm" className="mr-2" /> : <Send className="mr-2 h-4 w-4" />}
                  Add Note
                </Button>
              </CardFooter>
            </form>
          </Card>
          
        </div>
      </div>
    </div>
  );
}
