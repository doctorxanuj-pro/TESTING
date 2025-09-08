import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  imageUrl?: string;
}

export const useQuizData = (testPaperId: string) => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchQuizData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const { data, error } = await supabase
          .from('quiz_questions')
          .select('*')
          .eq('test_paper_id', testPaperId)
          .order('question_number', { ascending: true });
        if (error) throw error;

        const mapped: Question[] = (data || []).map((row: any, idx: number) => ({
          id: row.id || `q${idx+1}`,
          question: row.question_text,
          options: Array.isArray(row.options) ? row.options : (row.options?.options || []),
          correctAnswer: typeof row.correct_option_index === 'number' ? row.correct_option_index : 0,
          explanation: row.explanation || undefined,
          imageUrl: row.image_url || undefined,
        }));

        setQuestions(mapped);
      } catch (err) {
        console.error("Error fetching quiz data:", err);
        setError("Failed to load quiz data");
      } finally {
        setLoading(false);
      }
    };

    if (testPaperId) {
      fetchQuizData();
    }
  }, [testPaperId]);

  return { questions, loading, error };
};
