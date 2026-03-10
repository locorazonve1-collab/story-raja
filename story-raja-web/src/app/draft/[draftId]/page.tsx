"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader } from "@/components/ui/loader";
import { EmptyState } from "@/components/ui/empty-state";
import { MessageSquare, Send, ChevronLeft, Zap, Copy, Check } from "lucide-react";

export default function DraftPage() {
  const { draftId } = useParams();
  const router = useRouter();

  const [draft, setDraft] = useState<any>(null);
  const [feedbacks, setFeedbacks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Feedback Form State
  const [authorName, setAuthorName] = useState("");
  const [feedbackContent, setFeedbackContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Analysis State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStatus, setAnalysisStatus] = useState<any>(null);

  // Sharing
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (draftId) {
      fetchDraftData();
    }
  }, [draftId]);

  const fetchDraftData = async () => {
    try {
      setLoading(true);
      // Fetch Draft Info
      const { data: draftData, error: draftError } = await supabase
        .from("draft_versions")
        .select(`*, story_projects(title)`)
        .eq("id", draftId)
        .single();
      
      if (draftError) throw draftError;
      setDraft(draftData);

      // Fetch Feedbacks
      const { data: feedbackData, error: feedbackError } = await supabase
        .from("feedbacks")
        .select("*")
        .eq("draft_id", draftId)
        .order("created_at", { ascending: true });

      if (feedbackError) throw feedbackError;
      setFeedbacks(feedbackData || []);

      // Check for existing analysis
      const { data: analysisData, error: analysisError } = await supabase
        .from("analysis_results")
        .select("*")
        .eq("draft_id", draftId)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();
      
      if (!analysisError && analysisData) {
        setAnalysisStatus(analysisData);
      }

    } catch (err) {
      console.error("Error fetching draft data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !feedbackContent.trim()) return;

    try {
      setIsSubmitting(true);
      const { error } = await supabase
        .from("feedbacks")
        .insert([{ 
          draft_id: draftId,
          author_name: authorName,
          content: feedbackContent
        }]);

      if (error) throw error;
      
      // Reset form and refresh feedbacks
      setAuthorName("");
      setFeedbackContent("");
      fetchDraftData();
    } catch (err) {
      console.error("Error submitting feedback", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartAnalysis = async () => {
    if (feedbacks.length === 0) return;
    
    try {
      setIsAnalyzing(true);
      
      // We will create the Analysis record here, or the API route can handle it.
      // Usually better to let API route handle status creation for atomicity.
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ draftId })
      });

      if (!res.ok) throw new Error("Failed to start analysis");
      
      const { id } = await res.json();
      router.push(`/draft/${draftId}/analysis/${id}`);
      
    } catch (err) {
      console.error("Error starting analysis", err);
      setIsAnalyzing(false); // Reset if failed
    }
  };

  const handleCopyShareLink = () => {
    if (!draft?.public_share_token) {
      alert("No token found. Please refer to DEPLOY.md to run the database SQL migration for share tokens.");
      return;
    }
    const url = `${window.location.origin}/share/${draft.public_share_token}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (!draft) {
    return (
      <EmptyState 
        title="Draft not found" 
        action={<Button onClick={() => router.back()}>Go Back</Button>}
      />
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-500 h-[calc(100vh-6rem)] flex flex-col">
      {/* Header */}
      <div>
        <Button variant="ghost" className="mb-2 pl-0 h-8 text-muted-foreground" onClick={() => router.push(`/project/${draft.project_id}`)}>
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back to {draft.story_projects?.title || "Project"}
        </Button>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight">{draft.title}</h1>
              <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">
                Version {draft.version_number}
              </span>
              <Button 
                variant="outline" 
                size="sm" 
                className="h-7 text-xs px-2"
                onClick={handleCopyShareLink}
              >
                {copiedLink ? <Check className="h-3 w-3 mr-1 text-green-500" /> : <Copy className="h-3 w-3 mr-1" />}
                {copiedLink ? "Link Copied!" : "Copy Share Link"}
              </Button>
            </div>
            <p className="text-muted-foreground mt-1 text-sm">
              Created on {new Date(draft.created_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-2">
            {analysisStatus && (
              <Button 
                variant="outline" 
                onClick={() => router.push(`/draft/${draftId}/analysis/${analysisStatus.id}`)}
              >
                View Latest Analysis
              </Button>
            )}
            <Button 
              onClick={handleStartAnalysis} 
              disabled={feedbacks.length === 0 || isAnalyzing}
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow flex items-center gap-2"
            >
              {isAnalyzing ? (
                <Loader size="sm" className="text-primary-foreground border-t-primary-foreground" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
              {isAnalyzing ? "Analyzing..." : "Analyze Feedback"}
            </Button>
          </div>
        </div>
      </div>

      {/* Split Pane Layout */}
      <div className="flex flex-col lg:flex-row gap-6 h-full overflow-hidden pb-6">
        
        {/* Left Pane: Draft Text */}
        <div className="w-full lg:w-1/2 flex flex-col bg-card border border-border rounded-xl shadow-sm overflow-hidden h-full">
          <div className="px-6 py-4 border-b border-border font-semibold flex justify-between items-center bg-muted/50">
            <span>Treatment text</span>
          </div>
          <div className="p-6 overflow-y-auto font-serif text-lg leading-relaxed text-foreground whitespace-pre-wrap flex-1">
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
                  description="Add editorial notes and critiques below."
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
          <Card className="shrink-0 border-primary/20 bg-background/50 backdrop-blur-sm">
            <form onSubmit={handleSubmitFeedback}>
              <CardContent className="pt-6 space-y-3 pb-4">
                <Input 
                  placeholder="Reviewer Name (e.g., Editor, Beta Reader)" 
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  disabled={isSubmitting}
                  className="bg-background"
                  required
                />
                <Textarea 
                  placeholder="Type your editorial feedback here..." 
                  className="min-h-[100px] bg-background resize-none"
                  value={feedbackContent}
                  onChange={(e) => setFeedbackContent(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </CardContent>
              <CardFooter className="justify-end border-t border-border bg-muted/20 py-3">
                <Button type="submit" disabled={isSubmitting || !authorName.trim() || !feedbackContent.trim()} size="sm">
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
