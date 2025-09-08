import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Upload, CheckCircle, Image as ImageIcon, Loader2, Plus, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface Institute { id: string; name: string; short_name?: string | null }
interface Subject { id: string; name: string; institute_id?: string | null }
interface TestPaper { id: string; title: string; subject_id: string; institute_id?: string | null; has_attempt: boolean | null; total_time?: number | null; total_marks?: number | null; negative_marking?: number | null; }

interface NewQuestion {
  localId: string;
  question_text: string;
  options: string[]; // A-D required, optional E,F
  correct_index: number | null; // 0-based
  imageFile?: File | null;
  imageUrl?: string; // after upload
}

export default function TestQuizBuilder() {
  const { toast } = useToast();

  // Cascading selections
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tests, setTests] = useState<TestPaper[]>([]);
  const [selectedInstitute, setSelectedInstitute] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [selectedTest, setSelectedTest] = useState<string>("");

  const [questions, setQuestions] = useState<NewQuestion[]>([]);
  const [saving, setSaving] = useState(false);
  const [syllabusFile, setSyllabusFile] = useState<File | null>(null);
  const [uploadingSyllabus, setUploadingSyllabus] = useState(false);

  // Load base lists
  useEffect(() => {
    (async () => {
      try {
        const [iRes, sRes] = await Promise.all([
          supabase.from('institutes').select('id,name,short_name'),
          supabase.from('subjects').select('id,name,institute_id'),
        ]);
        setInstitutes((iRes.data || []) as any);
        setSubjects((sRes.data || []) as any);
      } catch (e) {
        console.warn('Failed to fetch base lists', e);
      }
    })();
  }, []);

  // Load tests when subject changes
  useEffect(() => {
    (async () => {
      try {
        if (!selectedSubject) { setTests([]); return; }
        const { data, error } = await supabase
          .from('test_papers')
          .select('*')
          .eq('subject_id', selectedSubject)
          .order('created_at', { ascending: false });
        if (error) throw error;
        setTests((data || []) as any);
      } catch (e) {
        console.warn('Failed to fetch test papers for subject', e);
        setTests([]);
      }
    })();
  }, [selectedSubject]);

  const filteredSubjects = useMemo(
    () => subjects.filter(s => !selectedInstitute || s.institute_id === selectedInstitute),
    [subjects, selectedInstitute]
  );

  const addQuestion = () => {
    setQuestions(prev => ([
      ...prev,
      {
        localId: Math.random().toString(36).slice(2),
        question_text: "",
        options: ["", "", "", ""],
        correct_index: null,
        imageFile: undefined,
        imageUrl: undefined,
      }
    ]));
  };

  const handleImageChange = (qi: number, file: File | null) => {
    const copy = [...questions];
    copy[qi].imageFile = file || undefined;
    if (!file) copy[qi].imageUrl = undefined;
    setQuestions(copy);
  };

  const handlePaste = (qi: number, e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.type.startsWith('image/')) {
        const file = it.getAsFile();
        if (file) {
          handleImageChange(qi, file);
          toast({ title: 'Image pasted', description: 'Image attached to this question.' });
          e.preventDefault();
          return;
        }
      }
    }
  };

  const uploadToDrive = async (file: File, pathSegments: string[]) => {
    const arrBuf = await file.arrayBuffer();
    const base64 = btoa(String.fromCharCode(...new Uint8Array(arrBuf)));
    const resp = await fetch('/api/drive-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type,
        contentBase64: base64,
        pathSegments,
      })
    });
    const data = await resp.json();
    if (!data?.ok) throw new Error(data?.error || 'drive_upload_failed');
    return data.directDownload || data.webViewLink;
  };

  const saveAll = async () => {
    if (!selectedTest) {
      toast({ title: 'Select test', description: 'Please select a Test Paper first.', variant: 'destructive' });
      return;
    }
    if (questions.length === 0) {
      toast({ title: 'No questions', description: 'Add at least one question.', variant: 'destructive' });
      return;
    }
    // Validate
    for (const q of questions) {
      if (!q.options || q.options.slice(0, 4).some(o => !o.trim())) {
        toast({ title: 'Options required', description: 'Options A-D are required for each question.', variant: 'destructive' });
        return;
      }
      if (q.correct_index === null || q.correct_index === undefined) {
        toast({ title: 'Mark correct option', description: 'Tick the correct option (A-F).', variant: 'destructive' });
        return;
      }
      if (!q.imageFile && !q.imageUrl && !q.question_text.trim()) {
        toast({ title: 'Enter question or image', description: 'Provide question text or attach an image.', variant: 'destructive' });
        return;
      }
    }

    setSaving(true);
    try {
      const test = tests.find(t => t.id === selectedTest);
      const subjectName = subjects.find(s => s.id === test?.subject_id)?.name || 'general';
      const safe = (s: string) => s.replace(/[^a-z0-9-_]/gi, '_').slice(0, 60);
      const basePath = ['TESTER', 'TestQuiz', safe(subjectName), safe(test?.title || 'untitled')];

      // Syllabus upload
      if (syllabusFile) {
        setUploadingSyllabus(true);
        try {
          const syllabusUrl = await uploadToDrive(syllabusFile, [...basePath, 'syllabus']);
          await supabase.from('test_papers').update({ syllabus_url: syllabusUrl }).eq('id', selectedTest);
          toast({ title: 'Syllabus uploaded', description: 'Syllabus file attached to selected test.' });
        } finally {
          setUploadingSyllabus(false);
        }
      }

      // Build rows
      const rows: any[] = [];
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        let imageUrl = q.imageUrl;
        if (q.imageFile && !imageUrl) {
          const upUrl = await uploadToDrive(q.imageFile, [...basePath, 'questions']);
          imageUrl = upUrl;
        }
        const opts = q.options.filter((o) => typeof o === 'string');
        while (opts.length < 4) opts.push("");
        const limited = opts.slice(0, 6);

        rows.push({
          test_paper_id: selectedTest,
          question_number: i + 1,
          question_text: q.question_text || (imageUrl ? 'Image Question' : ''),
          options: limited,
          correct_option_index: q.correct_index ?? 0,
          image_url: imageUrl || null,
          explanation: null,
        });
      }

      // Delete old (best-effort)
      const delRes = await supabase.from('quiz_questions').delete().eq('test_paper_id', selectedTest);
      if (delRes.error) {
        console.warn('Delete existing quiz_questions failed (continuing):', delRes.error);
      }

      // Insert new
      const ins = await supabase.from('quiz_questions').insert(rows);
      if (ins.error) throw ins.error;

      toast({ title: 'Saved', description: `${rows.length} questions saved to the test.` });
      setQuestions([]);
    } catch (e: any) {
      console.error(e);
      toast({ title: 'Save failed', description: e.message || 'Could not save questions', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Test Quiz Builder (Image + Options)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Select Institute</Label>
              <select
                value={selectedInstitute}
                onChange={(e) => { setSelectedInstitute(e.target.value); setSelectedSubject(""); setSelectedTest(""); }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="">Select</option>
                {institutes.map(i => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label>Select Subject</Label>
              <select
                value={selectedSubject}
                onChange={(e) => { setSelectedSubject(e.target.value); setSelectedTest(""); }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                disabled={!selectedInstitute}
              >
                <option value="">Select</option>
                {filteredSubjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label>Select Test Paper</Label>
              <select
                value={selectedTest}
                onChange={(e) => setSelectedTest(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                disabled={!selectedSubject}
              >
                <option value="">Select</option>
                {tests.map(t => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Syllabus file (PDF/Image) - optional</Label>
              <Input type="file" accept="application/pdf,image/*" onChange={(e) => setSyllabusFile(e.target.files?.[0] || null)} />
              <Button disabled={!selectedTest || !syllabusFile || uploadingSyllabus} onClick={async () => {
                if (!selectedTest || !syllabusFile) return;
                try {
                  setUploadingSyllabus(true);
                  const test = tests.find(t => t.id === selectedTest);
                  const subjectName = subjects.find(s => s.id === test?.subject_id)?.name || 'general';
                  const safe = (s: string) => s.replace(/[^a-z0-9-_]/gi, '_').slice(0, 60);
                  const basePath = ['TESTER', 'TestQuiz', safe(subjectName), safe(test?.title || 'untitled')];
                  const syllabusUrl = await uploadToDrive(syllabusFile, [...basePath, 'syllabus']);
                  await supabase.from('test_papers').update({ syllabus_url: syllabusUrl }).eq('id', selectedTest);
                  toast({ title: 'Syllabus Uploaded', description: 'Syllabus attached to test.' });
                } catch (e: any) {
                  toast({ title: 'Upload failed', description: e.message || 'Could not upload syllabus', variant: 'destructive' });
                } finally {
                  setUploadingSyllabus(false);
                }
              }} size="sm">
                {uploadingSyllabus ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                Upload Syllabus
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Quick Add</Label>
              <Button onClick={addQuestion} variant="outline" size="sm"><Plus className="h-4 w-4 mr-2" /> Add Question</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Questions List */}
      <Card>
        <CardHeader>
          <CardTitle>Questions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {questions.length === 0 && (
            <div className="text-sm text-muted-foreground">No questions yet. Click "Add Question" to start.</div>
          )}

          <div className="grid grid-cols-1 gap-4">
            {questions.map((q, qi) => (
              <div key={q.localId} className="border rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="outline">Q{qi + 1}</Badge>
                  <div className="text-xs text-muted-foreground">
                    {q.correct_index !== null ? `Correct: ${String.fromCharCode(65 + (q.correct_index || 0))}` : 'Mark correct'}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Question Text (optional if image)</Label>
                    <Input
                      value={q.question_text}
                      onChange={(e) => {
                        const copy = [...questions];
                        copy[qi].question_text = e.target.value;
                        setQuestions(copy);
                      }}
                    />
                    <Label>Image (paste or upload)</Label>
                    <div
                      className="border rounded-md p-3 bg-muted/30"
                      onPaste={(e) => handlePaste(qi, e)}
                    >
                      <div className="flex items-center gap-3">
                        <Input type="file" accept="image/*" onChange={(e) => handleImageChange(qi, e.target.files?.[0] || null)} />
                        <ImageIcon className="h-4 w-4" />
                        <span className="text-xs text-muted-foreground">Tip: Ctrl+V to paste an image from clipboard</span>
                      </div>
                      {q.imageFile && (
                        <div className="mt-2">
                          <img src={URL.createObjectURL(q.imageFile)} alt="preview" className="max-h-48 rounded-md border" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Options</Label>
                    <div className="grid grid-cols-1 gap-2">
                      {Array.from({ length: Math.max(4, Math.min(6, q.options.length)) }).map((_, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant={q.correct_index === oi ? "gradient" : "outline"}
                            size="sm"
                            onClick={() => {
                              const copy = [...questions];
                              copy[qi].correct_index = oi;
                              setQuestions(copy);
                            }}
                          >
                            {String.fromCharCode(65 + oi)}
                          </Button>
                          <Input
                            value={q.options[oi] ?? ""}
                            placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                            onChange={(e) => {
                              const copy = [...questions];
                              const opts = [...(copy[qi].options || [])];
                              while (opts.length < 4) opts.push("");
                              opts[oi] = e.target.value;
                              copy[qi].options = opts;
                              setQuestions(copy);
                            }}
                          />
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => {
                        const copy = [...questions];
                        if ((copy[qi].options || []).length < 6) {
                          copy[qi].options = [...(copy[qi].options || []), ""];
                          setQuestions(copy);
                        }
                      }}>+ Add E/F</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => {
                        const copy = [...questions];
                        if ((copy[qi].options || []).length > 4) {
                          copy[qi].options = copy[qi].options.slice(0, copy[qi].options.length - 1);
                          if ((copy[qi].correct_index ?? 0) >= copy[qi].options.length) copy[qi].correct_index = null;
                          setQuestions(copy);
                        }
                      }}>- Remove Last</Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={addQuestion} variant="outline"><Plus className="h-4 w-4 mr-2" /> Add Question</Button>
            <Button onClick={saveAll} disabled={!selectedTest || questions.length === 0 || saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save All
            </Button>
          </div>

          {selectedTest && (
            <Alert>
              <AlertDescription>
                After saving, users will see the Start Test button on the selected test paper if attempts are enabled.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
