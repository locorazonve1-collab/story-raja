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
import { FileText, Plus, ChevronLeft } from "lucide-react";

export default function ProjectPage() {
  const { projectId } = useParams();
  const router = useRouter();

  const [project, setProject] = useState<any>(null);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Draft Form State
  const [showNewDraft, setShowNewDraft] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftTreatment, setDraftTreatment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (projectId) {
      fetchProjectData();
    }
  }, [projectId]);

  const fetchProjectData = async () => {
    try {
      setLoading(true);
      // Fetch Project Info
      const { data: projectData, error: projectError } = await supabase
        .from("story_projects")
        .select("*")
        .eq("id", projectId)
        .single();
      
      if (projectError) throw projectError;
      setProject(projectData);

      // Fetch Drafts
      const { data: draftsData, error: draftsError } = await supabase
        .from("draft_versions")
        .select("*")
        .eq("project_id", projectId)
        .order("version_number", { ascending: false });

      if (draftsError) throw draftsError;
      setDrafts(draftsData || []);
    } catch (err) {
      console.error("Error fetching project data", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim() || !draftTreatment.trim()) return;

    try {
      setIsSubmitting(true);
      const nextVersion = drafts.length > 0 ? drafts[0].version_number + 1 : 1;

      const { data, error } = await supabase
        .from("draft_versions")
        .insert([{ 
          project_id: projectId,
          title: draftTitle,
          treatment_text: draftTreatment,
          version_number: nextVersion
        }])
        .select();

      if (error) throw error;
      
      // Reset form and refresh drafts
      setDraftTitle("");
      setDraftTreatment("");
      setShowNewDraft(false);
      fetchProjectData();
      
      if (data && data.length > 0) {
        // Optional: redirect straight to draft page
        // router.push(`/draft/${data[0].id}`);
      }
    } catch (err) {
      console.error("Error creating draft", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  if (!project) {
    return (
      <EmptyState 
        title="Project not found" 
        action={<Button onClick={() => router.push("/")}>Return to Dashboard</Button>}
      />
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div>
        <Button variant="ghost" className="mb-4 pl-0" onClick={() => router.push("/")}>
          <ChevronLeft className="mr-1 h-4 w-4" />
          Back to Projects
        </Button>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{project.title}</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Created on {new Date(project.created_at).toLocaleDateString()}
            </p>
          </div>
          <Button onClick={() => setShowNewDraft(!showNewDraft)}>
            <Plus className="mr-2 h-4 w-4" />
            {showNewDraft ? "Cancel" : "New Draft"}
          </Button>
        </div>
      </div>

      {showNewDraft && (
        <Card className="border-primary/20 shadow-md">
          <form onSubmit={handleCreateDraft}>
            <CardHeader>
              <CardTitle>Create New Draft</CardTitle>
              <CardDescription>Upload a treatment or script excerpt for feedback analysis.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Draft Title</label>
                <Input 
                  placeholder="e.g., Act 1 Outline v2" 
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Treatment / Excerpt Text</label>
                <Textarea 
                  placeholder="Paste your story text here..." 
                  className="min-h-[200px]"
                  value={draftTreatment}
                  onChange={(e) => setDraftTreatment(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowNewDraft(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !draftTitle.trim() || !draftTreatment.trim()}>
                {isSubmitting && <Loader size="sm" className="mr-2" />}
                Save Draft
              </Button>
            </CardFooter>
          </form>
        </Card>
      )}

      <div>
        <h2 className="text-xl font-semibold mb-4">Version History</h2>
        {drafts.length === 0 ? (
          <EmptyState 
            title="No drafts yet"
            description="Create your first draft to start collecting feedback and AI diagnosis."
            icon={<FileText className="h-10 w-10 text-muted-foreground" />}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {drafts.map((draft) => (
              <Card 
                key={draft.id} 
                className="hover:border-primary/50 transition-colors cursor-pointer group"
                onClick={() => router.push(`/draft/${draft.id}`)}
              >
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="group-hover:text-primary transition-colors">
                        {draft.title}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        Version {draft.version_number}
                      </CardDescription>
                    </div>
                    <span className="text-xs bg-secondary px-2 py-1 rounded-full text-secondary-foreground font-medium">
                      {new Date(draft.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {draft.treatment_text}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
