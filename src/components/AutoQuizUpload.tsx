import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Upload, FileText, CheckCircle, AlertTriangle, Wand2, Pencil, Save, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { extractTextFromPdf, mergeAnswers, parseAnswerKeyFromText, parseQuestionsFromText, ParsedQuestion } from "@/utils/pdfQuizParser";

interface Subject { id: string; name: string; }
interface Institute { id: string; name: string; short_name: string; }

export default function AutoQuizUpload() {
  const { toast } = useToast();
  const [testPdf, setTestPdf] = useState<File | null>(null);
  const [answerPdf, setAnswerPdf] = useState<File | null>(null);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [institutes, setInstitutes] = useState<Institute[]>([]);

  const [subjectId, setSubjectId] = useState("");
  const [instituteId, setInstituteId] = useState<string>("");

  const [title, setTitle] = useState("");
  const [type, setType] = useState<"practice" | "mock" | "previous">("practice");

  const [totalTime, setTotalTime] = useState(60);
  const [negativeMarking, setNegativeMarking] = useState(0.25);
  const [totalMarks, setTotalMarks] = useState(100);
  const [syllabus, setSyllabus] = useState("");

  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsedQuestions, setParsedQuestions] = useState<ParsedQuestion[]>([]);

  // Optional AI for explanations
  const [useAI, setUseAI] = useState(false);
  const [aiKey, setAiKey] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [subjRes, instRes] = await Promise.all([
          supabase.from("subjects").select("id,name"),
          supabase.from("institutes").select("id,name,short_name")
        ]);
        if (!subjRes.error && subjRes.data) setSubjects(subjRes.data as any);
        if (!instRes.error && instRes.data) setInstitutes(instRes.data as any);
      } catch (e) {
        console.warn("Failed to fetch subjects/institutes, continuing with empty lists.");
      }
    })();
  }, []);

  const handleParse = async () => {
    if (!testPdf) {
      toast({ title: "PDF required", description: "Please select the test paper PDF.", variant: "destructive" });
      return;
    }
    setParsing(true);
    setParsedQuestions([]);
    try {
      const testText = await extractTextFromPdf(testPdf);
      let questions = parseQuestionsFromText(testText);

      if (answerPdf) {
        const ansText = await extractTextFromPdf(answerPdf);
        const ansMap = parseAnswerKeyFromText(ansText);
        questions = mergeAnswers(questions, ansMap);
      }

      // Autogenerate a default title from file name if empty
      if (!title.trim()) setTitle(testPdf.name.replace(/\.[Pp][Dd][Ff]$/, ""));

      if (questions.length === 0) {
        toast({ title: "No questions detected", description: "Try a clearer PDF or enable AI assist for parsing.", variant: "destructive"});
      }
      setParsedQuestions(questions);
      toast({ title: "Parsed successfully", description: `Found ${questions.length} questions.` });
    } catch (err) {
      console.error(err);
      toast({ title: "Parsing failed", description: "Could not parse the PDF(s).", variant: "destructive" });
    } finally {
      setParsing(false);
    }
  };

  const handleSave = async () => {
    if (!testPdf) {
      toast({ title: "PDF required", description: "Please select the test paper PDF.", variant: "destructive" });
      return;
    }
    if (!subjectId) {
      toast({ title: "Subject required", description: "Please select a subject.", variant: "destructive" });
      return;
    }
    if (parsedQuestions.length === 0) {
      toast({ title: "No questions", description: "Parse the PDF before saving.", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      // 1) Upload test PDF to storage (use existing 'test-files' bucket)
      const ext = testPdf.name.split('.').pop()?.toLowerCase() || 'pdf';
      const key = `test_papers/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const upload = await supabase.storage.from('test-files').upload(key, testPdf);
      if (upload.error) throw upload.error;
      const { data: pub } = supabase.storage.from('test-files').getPublicUrl(key);
      const publicUrl = pub.publicUrl;

      // 2) Insert test paper (try RPC, fallback to direct)
      const testPaperPayload = {
        title: title.trim(),
        type,
        subject_id: subjectId,
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: publicUrl,
        institute_id: instituteId || null,
        total_questions: parsedQuestions.length,
        total_time: totalTime,
        negative_marking: negativeMarking,
        total_marks: totalMarks,
        syllabus: syllabus || null,
      } as any;

      let newTestId: string | null = null;
      try {
        const rpcRes: any = await (supabase as any).rpc('insert_test_paper', {
          p_title: testPaperPayload.title,
          p_type: testPaperPayload.type,
          p_subject_id: testPaperPayload.subject_id,
          p_has_view: testPaperPayload.has_view,
          p_has_download: testPaperPayload.has_download,
          p_has_attempt: testPaperPayload.has_attempt,
          p_pdf_url: testPaperPayload.pdf_url,
        });
        if (rpcRes.error) throw rpcRes.error;
        // rpc returns JSON; fetch the inserted row to get ID
        const { data: tp } = await supabase
          .from('test_papers')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        newTestId = tp?.id || null;
      } catch (e) {
        const direct = await supabase.from('test_papers').insert([testPaperPayload]).select('*').single();
        if (direct.error) throw direct.error;
        newTestId = direct.data.id;
      }

      if (!newTestId) throw new Error('Failed to create test');

      // 3) Insert quiz questions in batches
      const batch = parsedQuestions.map((q, idx) => ({
        test_paper_id: newTestId!,
        question_number: q.questionNumber || idx + 1,
        question_text: q.question,
        options: q.options,
        correct_option_index: typeof q.correctAnswer === 'number' ? q.correctAnswer : 0,
        explanation: q.explanation || null,
        image_url: null,
      }));

      // Supabase max rows per insert is high; still batch just in case
      const chunkSize = 200;
      for (let i = 0; i < batch.length; i += chunkSize) {
        const chunk = batch.slice(i, i + chunkSize);
        const ins = await supabase.from('quiz_questions').insert(chunk);
        if (ins.error) throw ins.error;
      }

      toast({ title: "Saved!", description: `Test and ${batch.length} questions saved.` });
      // Reset state
      setTestPdf(null);
      setAnswerPdf(null);
      setParsedQuestions([]);
      setSyllabus("");
    } catch (err: any) {
      console.error(err);
      toast({ title: "Save failed", description: err.message || 'Could not save test.', variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const canParse = !!testPdf;
  const canSave = !!testPdf && !!subjectId && parsedQuestions.length > 0;

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Auto Quiz Builder (PDF ➜ Quiz)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Test PDF</Label>
              <Input type="file" accept="application/pdf" onChange={(e) => setTestPdf(e.target.files?.[0] || null)} />
              <p className="text-xs text-muted-foreground">Upload the test paper PDF (MCQs)</p>
            </div>
            <div className="space-y-2">
              <Label>Answer Key PDF (optional)</Label>
              <Input type="file" accept="application/pdf" onChange={(e) => setAnswerPdf(e.target.files?.[0] || null)} />
              <p className="text-xs text-muted-foreground">Upload the official answer key PDF</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Test title" />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v: any) => setType(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="practice">Practice</SelectItem>
                  <SelectItem value="mock">Mock</SelectItem>
                  <SelectItem value="previous">Previous Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Institute (optional)</Label>
              <Select value={instituteId} onValueChange={(v) => setInstituteId(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select institute" />
                </SelectTrigger>
                <SelectContent>
                  {institutes.map((i) => (
                    <SelectItem key={i.id} value={i.id}>{i.short_name} - {i.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Subject</Label>
              <Select value={subjectId} onValueChange={(v) => setSubjectId(v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select subject" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Total Time (min)</Label>
              <Input type="number" value={totalTime} onChange={(e) => setTotalTime(parseInt(e.target.value || '0'))} />
            </div>
            <div className="space-y-2">
              <Label>Negative Marking</Label>
              <Input type="number" step="0.01" value={negativeMarking} onChange={(e) => setNegativeMarking(parseFloat(e.target.value || '0'))} />
            </div>
            <div className="space-y-2">
              <Label>Total Marks</Label>
              <Input type="number" value={totalMarks} onChange={(e) => setTotalMarks(parseInt(e.target.value || '0'))} />
            </div>
            <div className="space-y-2 md:col-span-1">
              <Label>Syllabus (optional)</Label>
              <Textarea value={syllabus} onChange={(e) => setSyllabus(e.target.value)} placeholder="Syllabus notes" />
            </div>
          </div>

          <div className="flex gap-3">
            <Button onClick={handleParse} disabled={!canParse || parsing} variant="gradient">
              {parsing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Wand2 className="h-4 w-4 mr-2" />}
              Parse PDFs
            </Button>
            <Button onClick={handleSave} disabled={!canSave || saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save Quiz
            </Button>
          </div>

          {parsedQuestions.length > 0 && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Parsed {parsedQuestions.length} questions. Review below and edit if needed before saving.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {parsedQuestions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Preview & Edit
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 gap-4">
              {parsedQuestions.map((q, idx) => (
                <div key={idx} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline">Q{q.questionNumber || (idx + 1)}</Badge>
                    <div className="text-xs text-muted-foreground">Correct: {typeof q.correctAnswer === 'number' ? String.fromCharCode(65 + q.correctAnswer) : '-'}</div>
                  </div>
                  <Input
                    value={q.question}
                    onChange={(e) => {
                      const copy = [...parsedQuestions];
                      copy[idx] = { ...copy[idx], question: e.target.value };
                      setParsedQuestions(copy);
                    }}
                  />
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-3">
                    {q.options.map((opt, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant={q.correctAnswer === oi ? "gradient" : "outline"}
                          size="sm"
                          onClick={() => {
                            const copy = [...parsedQuestions];
                            copy[idx] = { ...copy[idx], correctAnswer: oi };
                            setParsedQuestions(copy);
                          }}
                        >
                          {String.fromCharCode(65 + oi)}
                        </Button>
                        <Input
                          value={opt}
                          onChange={(e) => {
                            const copy = [...parsedQuestions];
                            const opts = [...copy[idx].options];
                            opts[oi] = e.target.value;
                            copy[idx] = { ...copy[idx], options: opts };
                            setParsedQuestions(copy);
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

