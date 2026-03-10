"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/loader";
import { EmptyState } from "@/components/ui/empty-state";
import { FolderPlus, Book, Clock } from "lucide-react";

export default function DashboardPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const router = useRouter();
  
  useEffect(() => {
    // Minimal test fetch as requested
    const testFetch = async () => {
      console.log("--- MINIMAL TEST FETCH START ---");
      const res = await supabase.from('story_projects').select('id, title, created_at').limit(1);
      console.log("Test fetch result:", res);
      console.log("--------------------------------");
    };
    testFetch();

    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("story_projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Supabase fetch error:", JSON.stringify(error, null, 2));
        throw error;
      }
      setProjects(data || []);
    } catch (err) {
      console.error("Error fetching projects:", JSON.stringify(err, null, 2), err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectTitle.trim()) return;

    try {
      setIsCreating(true);
      const { data, error } = await supabase
        .from("story_projects")
        .insert([{ title: newProjectTitle }])
        .select();

      if (error) {
        console.error("Supabase insert error:", JSON.stringify(error, null, 2));
        throw error;
      }
      
      setNewProjectTitle("");
      await fetchProjects(); // Refresh the list after successful insertion
      
      if (data && data.length > 0) {
        router.push(`/project/${data[0].id}`);
      }
    } catch (err) {
      console.error("Error creating project:", JSON.stringify(err, null, 2), err);
    } finally {
      setIsCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Your Projects</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Manage your stories and analyze editorial feedback.
          </p>
        </div>
        
        <form onSubmit={handleCreateProject} className="flex gap-2 max-w-sm w-full md:w-auto">
          <Input 
            placeholder="New project title..." 
            value={newProjectTitle}
            onChange={(e) => setNewProjectTitle(e.target.value)}
            disabled={isCreating}
            className="w-full md:w-64"
          />
          <Button type="submit" disabled={isCreating || !newProjectTitle.trim()}>
            {isCreating ? <Loader size="sm" className="mr-2" /> : <FolderPlus className="mr-2 h-4 w-4" />}
            Create
          </Button>
        </form>
      </div>

      {projects.length === 0 ? (
        <EmptyState 
          title="No projects found"
          description="Create your first story project to begin managing drafts and analyzing feedback."
          icon={<Book className="h-10 w-10 text-primary" />}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Card 
              key={project.id} 
              className="hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => router.push(`/project/${project.id}`)}
            >
              <CardHeader>
                <CardTitle className="group-hover:text-primary transition-colors">
                  {project.title}
                </CardTitle>
                <CardDescription className="flex items-center gap-1 mt-2">
                  <Clock className="h-3 w-3" />
                  {new Date(project.created_at).toLocaleDateString()}
                </CardDescription>
              </CardHeader>
              <CardFooter className="pt-2 border-t border-border mt-auto">
                <Button variant="ghost" className="w-full justify-between" size="sm">
                  View Drafts
                  <span className="text-muted-foreground">→</span>
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
