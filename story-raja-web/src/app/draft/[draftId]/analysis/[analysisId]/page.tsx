"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Loader } from "@/components/ui/loader";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ChevronLeft,
  BrainCircuit,
  RefreshCw,
  AlertTriangle,
  Lightbulb,
  Target,
  MessageSquare,
  Sparkles,
  BarChart3,
  PenTool,
} from "lucide-react";

export default function AnalysisPage() {
  const { draftId, analysisId } = useParams();
  const router = useRouter();

  const [analysis, setAnalysis] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewrittenText, setRewrittenText] = useState<string | null>(null);

  useEffect(() => {
    if (analysisId) {
      pollAnalysisStatus();
    }
  }, [analysisId]);

  const pollAnalysisStatus = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("analysis_results")
        .select(`*, draft_versions(title)`)
        .eq("id", analysisId)
        .single();

      if (error) throw error;

      setAnalysis(data);

      if (data?.status === "processing" || data?.status === "pending") {
        setTimeout(pollAnalysisStatus, 2000);
      } else {
        setLoading(false);
      }
    } catch (err) {
      console.error("Error fetching analysis data", err);
      setLoading(false);
    }
  };

  const handleRewriteScene = async () => {
    try {
      setIsRewriting(true);

      const response = await fetch("/api/rewrite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftId,
          strategies: analysis?.analysis_json?.revision_strategies || [],
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setRewrittenText(data.rewritten_text);

      setTimeout(() => {
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: "smooth",
        });
      }, 100);
    } catch (err) {
      console.error("Error rewriting scene:", err);
      alert("Failed to rewrite scene. Please try again.");
    } finally {
      setIsRewriting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center space-y-4">
        <Loader size="lg" className="text-primary" />
        <h2 className="text-xl font-semibold animate-pulse">
          Analyzing Story Feedback...
        </h2>
        <p className="text-sm text-muted-foreground max-w-sm text-center">
          Story Raja is interpreting the editorial feedback and formulating a
          narrative diagnosis.
        </p>
      </div>
    );
  }

  if (!analysis) {
    return (
      <EmptyState
        title="Analysis not found"
        action={<Button onClick={() => router.back()}>Go Back</Button>}
      />
    );
  }

  if (analysis.status === "failed") {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center space-y-4">
        <AlertTriangle className="h-16 w-16 text-destructive" />
        <h2 className="text-xl font-semibold">Analysis Failed</h2>
        <p className="text-sm text-muted-foreground max-w-md text-center">
          {analysis.analysis_json?.error ||
            "An unexpected error occurred while processing the feedback."}
        </p>
        <Button onClick={() => router.push(`/draft/${draftId}`)} variant="outline">
          Return to Draft
        </Button>
      </div>
    );
  }

  const { analysis_json, clarification_qa } = analysis;
  const classification = analysis_json?.feedback_classification || [];
  const diagnosis = analysis_json?.narrative_diagnosis || [];
  const strategies = analysis_json?.revision_strategies || [];
  const suggestion = analysis_json?.draft_revision_suggestion || "";

  const CATEGORIES = ["캐릭터", "갈등", "구조", "이해도", "감정", "상업성"];
  const categoryCounts = CATEGORIES.map((cat) => ({
    name: cat,
    count: classification.filter((c: any) => c.category === cat).length,
  }));
  const maxCount = Math.max(1, ...categoryCounts.map((c) => c.count));

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "캐릭터":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";
      case "갈등":
        return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
      case "구조":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300";
      case "이해도":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300";
      case "감정":
        return "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300";
      case "상업성":
        return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
      default:
        return "bg-primary/10 text-primary";
    }
  };

  return (
    <>
      <div className="space-y-8 animate-in fade-in-50 duration-500 pb-12 print:hidden">
        <div>
          <Button
            variant="ghost"
            className="mb-4 pl-0 h-8 text-muted-foreground"
            onClick={() => router.push(`/draft/${draftId}`)}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Back to {analysis.draft_versions?.title || "Draft"}
          </Button>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                <BrainCircuit className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight">
                  Narrative Analysis
                </h1>
                <p className="text-muted-foreground mt-1 text-sm">
                  Generated {new Date(analysis.created_at).toLocaleString()}
                </p>
              </div>
            </div>

            <Button variant="outline" onClick={() => window.print()}>
              Export PDF
            </Button>
          </div>
        </div>

        {classification.length > 0 && (
          <Card className="border-border shadow-sm bg-card animate-in fade-in slide-in-from-bottom-4 duration-700">
            <CardHeader className="pb-3 border-b border-border bg-muted/30">
              <CardTitle className="text-xl font-semibold flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                피드백 카테고리 분포
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-6">
                {categoryCounts.map((item) => (
                  <div key={item.name} className="flex flex-col gap-2 min-w-0">
                    <div className="flex justify-between items-end text-sm gap-2">
                      <span className="font-medium text-foreground break-words">
                        {item.name}
                      </span>
                      <span className="text-muted-foreground font-semibold bg-secondary px-2 py-0.5 rounded-md text-xs shrink-0">
                        {item.count}건
                      </span>
                    </div>
                    <div className="h-3 w-full bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary transition-all duration-1000 ease-out"
                        style={{ width: `${(item.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-1 space-y-6 min-w-0">
            <Card className="border-border shadow-sm bg-card">
              <CardHeader className="bg-muted/30 border-b border-border">
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  핵심 진단
                </CardTitle>
                <CardDescription>편집 피드백 종합</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {diagnosis.length > 0 ? (
                  <ul className="space-y-4">
                    {diagnosis.map((issue: string, idx: number) => (
                      <li
                        key={idx}
                        className="flex gap-3 text-sm text-foreground leading-relaxed min-w-0"
                      >
                        <span className="shrink-0 mt-0.5 h-6 w-6 rounded-full bg-accent text-accent-foreground flex items-center justify-center font-medium text-xs">
                          {idx + 1}
                        </span>
                        <span className="min-w-0 break-words whitespace-normal">
                          {issue}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No core issues identified.
                  </p>
                )}
              </CardContent>
            </Card>

            {classification.length > 0 && (
              <Card className="border-border shadow-sm bg-card w-full">
                <CardHeader className="bg-muted/30 border-b border-border">
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5 text-primary" />
                    피드백 분류
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {classification.map((item: any, idx: number) => (
                      <div
                        key={idx}
                        className="border-b border-border pb-4 last:border-0 last:pb-0 min-w-0"
                      >
                        <div className="flex items-start gap-2 mb-2 min-w-0">
                          <span
                            className={`shrink-0 text-xs font-semibold px-2 py-1 rounded ${getCategoryColor(
                              item.category
                            )}`}
                          >
                            {item.category}
                          </span>
                          <p className="text-sm font-medium text-foreground min-w-0 break-words whitespace-normal">
                            {item.feedback}
                          </p>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 ml-1 pl-2 border-l-2 border-primary/20 min-w-0 break-words whitespace-normal">
                          {item.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="lg:col-span-2 space-y-8 min-w-0">
            <section className="min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                <h2 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
                  <RefreshCw className="h-5 w-5 text-primary" />
                  수정 전략
                </h2>

                <Button
                  onClick={handleRewriteScene}
                  disabled={isRewriting || strategies.length === 0}
                  className="shadow-sm"
                >
                  {isRewriting ? (
                    <Loader size="sm" className="mr-2" />
                  ) : (
                    <PenTool className="h-4 w-4 mr-2" />
                  )}
                  AI 씬 재작성 (Rewrite)
                </Button>
              </div>

              <div className="space-y-4">
                {strategies.length > 0 ? (
                  strategies.map((strat: any, idx: number) => (
                    <Card
                      key={idx}
                      className="border-border shadow-sm overflow-hidden hover:border-primary/50 transition-colors group"
                    >
                      <div className="flex min-w-0">
                        <div className="w-2 shrink-0 bg-primary group-hover:bg-primary/80 transition-colors" />
                        <div className="p-4 flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground text-lg mb-2 break-words">
                            {strat.title}
                          </h3>
                          <p className="text-sm text-muted-foreground leading-relaxed break-words whitespace-normal">
                            {strat.description}
                          </p>
                        </div>
                      </div>
                    </Card>
                  ))
                ) : (
                  <EmptyState
                    title="No strategies generated"
                    className="min-h-[150px]"
                  />
                )}
              </div>
            </section>

            {clarification_qa && clarification_qa.length > 0 && (
              <section className="min-w-0">
                <h2 className="text-2xl font-semibold mb-4 tracking-tight flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-primary" />
                  작가에게 던지는 질문
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {clarification_qa.map((qa: any, idx: number) => (
                    <Card
                      key={idx}
                      className="border-border bg-accent/20 border-dashed min-w-0"
                    >
                      <CardHeader className="pb-3">
                        <p className="text-sm font-medium text-foreground italic flex gap-2 min-w-0">
                          <span className="text-primary font-bold shrink-0">
                            Q:
                          </span>
                          <span className="min-w-0 break-words whitespace-normal">
                            {qa.question}
                          </span>
                        </p>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>

        {suggestion && (
          <section className="mt-12 animate-in slide-in-from-bottom-4 duration-700">
            <Card className="border-primary/50 bg-primary/5 shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-2xl font-semibold">
                  <Sparkles className="h-6 w-6 text-primary animate-pulse" />
                  다음 초안 방향
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-lg text-foreground font-serif leading-relaxed whitespace-pre-wrap break-words">
                  {suggestion}
                </p>
              </CardContent>
            </Card>
          </section>
        )}

        {rewrittenText && (
          <section className="mt-8 animate-in slide-in-from-bottom-6 duration-1000">
            <Card className="border-border shadow-lg overflow-hidden bg-card">
              <div className="bg-primary/10 border-b border-primary/20 px-6 py-4 flex items-center gap-3">
                <PenTool className="h-6 w-6 text-primary" />
                <div className="min-w-0">
                  <CardTitle className="text-2xl font-bold text-foreground break-words">
                    AI 재작성 원고 (Rewritten Scene)
                  </CardTitle>
                  <CardDescription className="text-primary/80 mt-1 font-medium break-words">
                    수정 전략을 반영하여 새롭게 쓰여진 초안입니다.
                  </CardDescription>
                </div>
              </div>

              <CardContent className="p-8 md:p-12 bg-card">
                <div className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-loose">
                  <p className="whitespace-pre-wrap font-serif text-lg md:text-xl text-foreground/90 break-words">
                    {rewrittenText}
                  </p>
                </div>
              </CardContent>
            </Card>
          </section>
        )}
      </div>

      <div className="hidden print:block print:bg-white print:text-black p-8 font-serif">
        <div className="border-b-2 border-black pb-4 mb-8">
          <h1 className="text-4xl font-bold tracking-tight mb-2">
            Story Diagnosis Report
          </h1>
          <p className="text-lg text-gray-600">
            Project: {analysis.draft_versions?.title || "Draft"} | Generated:{" "}
            {new Date(analysis.created_at).toLocaleDateString()}
          </p>
        </div>

        <section className="mb-10">
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
            1. 핵심 진단
          </h2>
          {diagnosis.length > 0 ? (
            <ul className="list-decimal pl-6 space-y-3">
              {diagnosis.map((issue: string, idx: number) => (
                <li key={idx} className="text-lg leading-relaxed break-words">
                  {issue}
                </li>
              ))}
            </ul>
          ) : (
            <p className="italic text-gray-500">핵심 진단 내용이 없습니다.</p>
          )}
        </section>

        {classification.length > 0 && (
          <section className="mb-10 skip-page-break">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
              2. 피드백 분류
            </h2>
            <div className="space-y-6">
              {classification.map((item: any, idx: number) => (
                <div key={idx} className="mb-4 min-w-0">
                  <p className="font-semibold text-lg flex items-center gap-2 min-w-0">
                    <span
                      className={`text-sm px-2 py-1 uppercase tracking-wider font-sans rounded shrink-0 ${getCategoryColor(
                        item.category
                      )}`}
                    >
                      {item.category}
                    </span>
                    <span className="break-words whitespace-normal">
                      {item.feedback}
                    </span>
                  </p>
                  <p className="text-gray-700 mt-2 pl-4 border-l-4 border-gray-300 break-words whitespace-normal">
                    {item.reason}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {strategies.length > 0 && (
          <section className="mb-10 skip-page-break">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
              3. 수정 전략
            </h2>
            <div className="space-y-6">
              {strategies.map((strat: any, idx: number) => (
                <div key={idx}>
                  <h3 className="text-xl font-semibold mb-2 break-words">
                    {idx + 1}. {strat.title}
                  </h3>
                  <p className="text-lg text-gray-800 leading-relaxed break-words whitespace-normal">
                    {strat.description}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {clarification_qa && clarification_qa.length > 0 && (
          <section className="mb-10 skip-page-break">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
              4. 작가 질문
            </h2>
            <ul className="space-y-4">
              {clarification_qa.map((qa: any, idx: number) => (
                <li
                  key={idx}
                  className="text-lg italic text-gray-800 bg-gray-50 p-4 rounded-lg border border-gray-100 break-words whitespace-normal"
                >
                  <span className="font-bold mr-2 not-italic">Q.</span>
                  {qa.question}
                </li>
              ))}
            </ul>
          </section>
        )}

        {suggestion && (
          <section className="mb-10 skip-page-break">
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
              5. 다음 Draft 방향
            </h2>
            <div className="bg-gray-100 p-6 rounded-lg text-lg leading-relaxed whitespace-pre-wrap break-words">
              {suggestion}
            </div>
          </section>
        )}
      </div>
    </>
  );
}