import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { QuizInterface } from "@/components/QuizInterface";
import { useQuizData } from "@/hooks/useQuizData";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";

interface TestPaper {
  id: string;
  title: string;
  type: string;
  subject_id: string;
}

interface QuizResults {
  testPaperId: string;
  totalQuestions: number;
  attemptedQuestions: number;
  correctAnswers: number;
  wrongAnswers: number;
  skippedQuestions: number;
  timeSpent: number;
  score: number;
  answers: Record<string, number>;
  questionDetails: any[];
}

export default function Quiz() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const testId = searchParams.get('test');

  const [testPaper, setTestPaper] = useState<TestPaper | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const { questions, loading: questionsLoading, error } = useQuizData(testId || "");

  useEffect(() => {
    if (testId) {
      fetchTestPaper();
    } else {
      navigate('/tests');
    }
  }, [testId, navigate]);

  const fetchTestPaper = async () => {
    try {
      const { data, error } = await supabase
        .from("test_papers")
        .select("*")
        .eq("id", testId)
        .single();

      if (error) throw error;
      setTestPaper(data);
    } catch (error) {
      console.error("Error fetching test paper:", error);
      toast({
        title: "Error",
        description: "Failed to load test paper. Redirecting to tests page.",
        variant: "destructive",
      });
      navigate('/tests');
    } finally {
      setLoading(false);
    }
  };

  const handleQuizComplete = async (results: QuizResults) => {
    try {
      // In a real app, you would save the results to your database
      console.log("Quiz results:", results);

      // Mock saving results
      toast({
        title: "Results Saved",
        description: "Your test results have been recorded successfully.",
      });

      // You could also update user XP, achievements, etc. here
    } catch (error) {
      console.error("Error saving results:", error);
      toast({
        title: "Error",
        description: "Failed to save results, but your score was recorded locally.",
        variant: "destructive",
      });
    }
  };

  const handleExit = () => {
    navigate('/tests');
  };

  if (loading || questionsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
        <div className="text-center">
          <div className="animate-pulse-glow text-4xl mb-4">📝</div>
          <div className="text-primary-foreground text-xl">Loading quiz...</div>
          <div className="text-primary-foreground/80 text-sm mt-2">Please wait while we prepare your test</div>
        </div>
      </div>
    );
  }

  if (error || !testPaper) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="text-4xl mb-4">❌</div>
          <div className="text-xl mb-4">Failed to load quiz</div>
          <Button onClick={() => navigate('/tests')} variant="outline">
            Return to Tests
          </Button>
        </div>
      </div>
    );
  }

  // Graceful fallback: No questions available yet
  if (!questions || questions.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-muted/30">
        <div className="text-center space-y-3">
          <div className="text-5xl">⏳</div>
          <h2 className="text-2xl font-semibold">Coming soon</h2>
          <p className="text-muted-foreground max-w-md">
            Quiz questions for this test will be available shortly.
          </p>
          <div className="pt-2">
            <Button onClick={() => navigate('/tests')} variant="outline">
              Back to Tests
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <QuizInterface
      testPaper={testPaper}
      questions={questions}
      onComplete={handleQuizComplete}
      onExit={handleExit}
    />
  );
};
