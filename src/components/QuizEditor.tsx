import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Save, RefreshCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface TestPaper { id: string; title: string; }

interface QuizQuestion {
  id: string;
  test_paper_id: string;
  question_number: number;
  question_text: string;
  options: string[];
  correct_option_index: number;
  explanation?: string | null;
}

export default function QuizEditor() {
  const { toast } = useToast();
  const [tests, setTests] = useState<TestPaper[]>([]);
  const [selectedTest, setSelectedTest] = useState<string>("");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from('test_papers').select('id,title').order('created_at', { ascending: false });
      setTests(data || []);
    })();
  }, []);

  const loadQuestions = async (testId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('quiz_questions')
        .select('*')
        .eq('test_paper_id', testId)
        .order('question_number', { ascending: true });
      if (error) throw error;
      setQuestions((data || []) as any);
    } catch (e: any) {
      toast({ title: 'Failed', description: e.message || 'Could not load questions', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      for (const q of questions) {
        const up = await supabase
          .from('quiz_questions')
          .update({
            question_text: q.question_text,
            options: q.options,
            correct_option_index: q.correct_option_index,
            explanation: q.explanation ?? null,
          })
          .eq('id', q.id);
        if (up.error) throw up.error;
      }
      toast({ title: 'Saved', description: 'All changes updated.' });
    } catch (e: any) {
      toast({ title: 'Save failed', description: e.message || 'Could not save changes', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Quiz Editor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Select Test</Label>
              <Select value={selectedTest} onValueChange={(v) => { setSelectedTest(v); loadQuestions(v); }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select test" />
                </SelectTrigger>
                <SelectContent>
                  {tests.map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end gap-2">
              <Button variant="outline" onClick={() => selectedTest && loadQuestions(selectedTest)} disabled={!selectedTest || loading}>
                <RefreshCcw className="h-4 w-4 mr-2" /> Reload
              </Button>
              <Button onClick={saveAll} disabled={questions.length === 0 || saving}>
                <Save className="h-4 w-4 mr-2" /> Save All
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {selectedTest && (
        <Card>
          <CardHeader>
            <CardTitle>Questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {questions.length === 0 && (
              <div className="text-sm text-muted-foreground">No questions found for this test.</div>
            )}
            <div className="grid grid-cols-1 gap-4">
              {questions.map((q, qi) => (
                <div key={q.id} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline">Q{q.question_number}</Badge>
                    <div className="text-xs text-muted-foreground">Correct: {String.fromCharCode(65 + (q.correct_option_index ?? 0))}</div>
                  </div>
                  <Input
                    value={q.question_text}
                    onChange={(e) => {
                      const copy = [...questions];
                      copy[qi] = { ...copy[qi], question_text: e.target.value };
                      setQuestions(copy);
                    }}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-3">
                    {(q.options || []).map((opt: string, oi: number) => (
                      <div key={oi} className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant={q.correct_option_index === oi ? "gradient" : "outline"}
                          size="sm"
                          onClick={() => {
                            const copy = [...questions];
                            copy[qi] = { ...copy[qi], correct_option_index: oi } as any;
                            setQuestions(copy);
                          }}
                        >
                          {String.fromCharCode(65 + oi)}
                        </Button>
                        <Input
                          value={opt}
                          onChange={(e) => {
                            const copy = [...questions] as any;
                            const opts = [...(copy[qi].options || [])];
                            opts[oi] = e.target.value;
                            copy[qi] = { ...copy[qi], options: opts } as any;
                            setQuestions(copy);
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

