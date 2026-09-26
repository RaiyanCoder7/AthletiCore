import { useState } from "react";
import { Sparkles, Loader2, TrendingUp, Target, Dumbbell, HeartPulse } from "lucide-react";

import DashboardCard from "@/components/ui/DashboardCard";
import SectionHeading from "@/components/ui/SectionHeading";
import Button from "@/components/ui/Button";

import { auth } from "@/services/firebase/firebase";
import { getLatestPerformanceTest } from "@/services/firebase/performance";
import { generatePerformanceAnalysis } from "@/services/firebase/ai";

interface AISections {
  overall: string;
  strengths: string[];
  improvements: string[];
  training: string[];
  recovery: string[];
  goal: string;
}

function parseAIResponse(text: string): AISections {
  const sections: AISections = {
    overall: "",
    strengths: [],
    improvements: [],
    training: [],
    recovery: [],
    goal: "",
  };

  const overallMatch = text.match(/OVERALL ASSESSMENT\s*([\s\S]*?)(?=STRONGEST AREAS|$)/i);
  const strengthsMatch = text.match(/STRONGEST AREAS\s*([\s\S]*?)(?=AREAS TO IMPROVE|$)/i);
  const improvementsMatch = text.match(/AREAS TO IMPROVE\s*([\s\S]*?)(?=TRAINING RECOMMENDATIONS|$)/i);
  const trainingMatch = text.match(/TRAINING RECOMMENDATIONS\s*([\s\S]*?)(?=RECOVERY RECOMMENDATIONS|$)/i);
  const recoveryMatch = text.match(/RECOVERY RECOMMENDATIONS\s*([\s\S]*?)(?=SHORT-TERM GOAL|$)/i);
  const goalMatch = text.match(/SHORT-TERM GOAL\s*([\s\S]*)/i);

  sections.overall = overallMatch?.[1]?.trim() || "";

  sections.strengths =
    strengthsMatch?.[1]
      ?.split("\n")
      .map((item) => item.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean) || [];

  sections.improvements =
    improvementsMatch?.[1]
      ?.split("\n")
      .map((item) => item.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean) || [];

  sections.training =
    trainingMatch?.[1]
      ?.split("\n")
      .map((item) => item.replace(/^\d+\.\s*/, "").trim())
      .filter(Boolean) || [];

  sections.recovery =
    recoveryMatch?.[1]
      ?.split("\n")
      .map((item) => item.replace(/^[-•*]\s*/, "").trim())
      .filter(Boolean) || [];

  sections.goal = goalMatch?.[1]?.trim() || "";

  return sections;
}

export default function AIPerformanceCard() {
  const [analysis, setAnalysis] = useState<AISections | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerateAnalysis = async () => {
    const user = auth.currentUser;

    if (!user) {
      setError("Please log in to generate an analysis.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const performance = await getLatestPerformanceTest(user.uid);

      if (!performance) {
        setError("No performance test found. Complete a performance test first.");
        return;
      }

      const result = await generatePerformanceAnalysis({
        sprintSpeed: performance.sprintSpeed,
        strength: performance.strength,
        stamina: performance.stamina,
        agility: performance.agility,
        accuracy: performance.accuracy,
        endurance: performance.endurance,
      });

      setAnalysis(parseAIResponse(result));
    } catch (err) {
      console.error("AI analysis failed:", err);
      setError("Unable to generate an analysis. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardCard accent="emerald">
      <SectionHeading title="AI performance coach" subtitle="Get tips based on your latest test" />

      <div className="mt-6">
        {!analysis && !loading && (
          <div className="border border-border bg-muted/20 p-6">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                <Sparkles size={22} />
              </div>

              <div className="flex-1">
                <h3 className="text-base font-bold text-foreground">Get insights from your latest test</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  We'll look at your latest test and suggest what to work on next.
                </p>

                <div className="mt-5">
                  <Button variant="primary" size="sm" onClick={handleGenerateAnalysis}>
                    Generate analysis
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {loading && (
          <div className="flex min-h-48 items-center justify-center border border-border bg-muted/20">
            <div className="flex items-center gap-3 text-muted-foreground">
              <Loader2 size={20} className="animate-spin" />
              <span>Analyzing...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-400">
            {error}
          </div>
        )}

        {analysis && !loading && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#22C55E]">
                <Sparkles size={18} />
              </div>
              <div>
                <h3 className="text-base font-bold text-foreground">Your AI analysis</h3>
                <p className="text-sm text-muted-foreground">Based on your latest test</p>
              </div>
            </div>

            {analysis.overall && (
              <div className="border border-border bg-muted/20 p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <TrendingUp size={18} className="text-[#22C55E]" />
                  <h4 className="text-sm font-bold text-foreground">Overall assessment</h4>
                </div>
                <p className="text-sm leading-7 text-foreground/90">{analysis.overall}</p>
              </div>
            )}

            <div className="grid gap-4 xl:grid-cols-2">
              <div className="border border-border bg-muted/20 p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <TrendingUp size={18} className="text-[#22C55E]" />
                  <h4 className="text-sm font-bold text-foreground">Strongest areas</h4>
                </div>
                <div className="space-y-2.5">
                  {analysis.strengths.map((item, index) => (
                    <div key={index} className="border border-border/60 bg-card p-3.5 text-sm leading-6 text-foreground/90">
                      {item}
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-border bg-muted/20 p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <Target size={18} className="text-amber-600 dark:text-amber-400" />
                  <h4 className="text-sm font-bold text-foreground">Areas to improve</h4>
                </div>
                <div className="space-y-2.5">
                  {analysis.improvements.map((item, index) => (
                    <div key={index} className="border border-border/60 bg-card p-3.5 text-sm leading-6 text-foreground/90">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border border-border bg-muted/20 p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <Dumbbell size={18} className="text-[#22C55E]" />
                <h4 className="text-sm font-bold text-foreground">Training suggestions</h4>
              </div>
              <div className="space-y-2.5">
                {analysis.training.map((item, index) => (
                  <div key={index} className="flex gap-3.5 border border-border/60 bg-card p-3.5">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center border border-[#22C55E]/30 bg-[#22C55E]/10 text-xs font-bold text-[#22C55E]">
                      {index + 1}
                    </div>
                    <p className="text-sm leading-6 text-foreground/90">{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-border bg-muted/20 p-5">
              <div className="mb-3 flex items-center gap-2.5">
                <HeartPulse size={18} className="text-foreground/70" />
                <h4 className="text-sm font-bold text-foreground">Recovery suggestions</h4>
              </div>
              <div className="space-y-2.5">
                {analysis.recovery.map((item, index) => (
                  <div key={index} className="border border-border/60 bg-card p-3.5 text-sm leading-6 text-foreground/90">
                    {item}
                  </div>
                ))}
              </div>
            </div>

            {analysis.goal && (
              <div className="border border-[#22C55E]/30 bg-[#22C55E]/5 p-5">
                <div className="mb-3 flex items-center gap-2.5">
                  <Target size={18} className="text-[#22C55E]" />
                  <h4 className="text-sm font-bold text-foreground">Short-term goal</h4>
                </div>
                <p className="text-sm leading-7 text-foreground/90">{analysis.goal}</p>
              </div>
            )}

            <Button variant="outline" size="sm" onClick={handleGenerateAnalysis}>
              Regenerate
            </Button>
          </div>
        )}
      </div>
    </DashboardCard>
  );
}