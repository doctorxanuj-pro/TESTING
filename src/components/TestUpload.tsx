import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Upload as UploadIcon, 
  FileText, 
  Clock, 
  Minus, 
  Plus,
  AlertCircle,
  CheckCircle,
  Loader2
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface TestUploadProps {
  onUploadComplete?: () => void;
}

interface TestQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  imageUrl?: string;
}

export const TestUpload = ({ onUploadComplete }: TestUploadProps) => {
  const [file, setFile] = useState<File | null>(null);
  const [institutes, setInstitutes] = useState<any[]>([]);
  const [subjectsAll, setSubjectsAll] = useState<any[]>([]);
  const [selectedInstitute, setSelectedInstitute] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [testData, setTestData] = useState({
    title: "",
    description: "",
    totalTime: 60,
    negativeMarking: 0.25,
    totalMarks: 100,
    syllabus: ""
  });
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const { toast } = useToast();

  // Load institutes/subjects for folder path
  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const [iRes, sRes] = await Promise.all([
          supabase.from('institutes').select('*'),
          supabase.from('subjects').select('*'),
        ]);
        if (isMounted) {
          setInstitutes(iRes.data || []);
          setSubjectsAll(sRes.data || []);
        }
      } catch {}
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'text/plain') {
      setFile(selectedFile);
      setError("");
      setSuccess("");
    } else {
      setError("Please select a valid .txt file");
    }
  };

  const parseTestFile = async (file: File): Promise<TestQuestion[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const content = e.target?.result as string;
          const lines = content.split('\n').map(line => line.trim()).filter(line => line);
          
          const questions: TestQuestion[] = [];
          let currentQuestion: Partial<TestQuestion> = {};
          let questionIndex = 0;
          let optionIndex = 0;
          
          for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            
            // Check if it's a question (starts with number or Q)
            if (/^\d+\.|^Q\d+\.|^Question\s+\d+/i.test(line)) {
              // Save previous question if exists
              if (currentQuestion.question && currentQuestion.options?.length) {
                questions.push({
                  id: `q${questionIndex}`,
                  question: currentQuestion.question,
                  options: currentQuestion.options,
                  correctAnswer: currentQuestion.correctAnswer || 0,
                  explanation: currentQuestion.explanation,
                  imageUrl: currentQuestion.imageUrl
                });
                questionIndex++;
              }
              
              // Start new question
              currentQuestion = {
                question: line.replace(/^\d+\.|^Q\d+\.|^Question\s+\d+/i, '').trim(),
                options: [],
                correctAnswer: 0
              };
              optionIndex = 0;
            }
            // Check if it's an option (starts with a), b), c), d) or A), B), C), D)
            else if (/^[a-dA-D]\)|^[a-dA-D]\./.test(line)) {
              const optionText = line.replace(/^[a-dA-D]\)|^[a-dA-D]\./, '').trim();
              currentQuestion.options?.push(optionText);
              optionIndex++;
            }
            // Check if it's the correct answer (starts with Answer: or Correct:)
            else if (/^Answer:|^Correct:|^Ans:/i.test(line)) {
              const answerText = line.replace(/^Answer:|^Correct:|^Ans:/i, '').trim();
              const answerIndex = currentQuestion.options?.findIndex(opt => 
                opt.toLowerCase().startsWith(answerText.toLowerCase())
              ) || 0;
              currentQuestion.correctAnswer = answerIndex;
            }
            // Check if it's an explanation (starts with Explanation: or Explain:)
            else if (/^Explanation:|^Explain:/i.test(line)) {
              currentQuestion.explanation = line.replace(/^Explanation:|^Explain:/i, '').trim();
            }
            // Check if it's an image URL (starts with Image: or IMG:)
            else if (/^Image:|^IMG:/i.test(line)) {
              currentQuestion.imageUrl = line.replace(/^Image:|^IMG:/i, '').trim();
            }
            // If it's not a special line, it might be part of the question or option
            else if (currentQuestion.question && !currentQuestion.options?.length) {
              currentQuestion.question += ' ' + line;
            }
            else if (currentQuestion.options && currentQuestion.options.length > 0) {
              const lastOptionIndex = currentQuestion.options.length - 1;
              currentQuestion.options[lastOptionIndex] += ' ' + line;
            }
          }
          
          // Add the last question
          if (currentQuestion.question && currentQuestion.options?.length) {
            questions.push({
              id: `q${questionIndex}`,
              question: currentQuestion.question,
              options: currentQuestion.options,
              correctAnswer: currentQuestion.correctAnswer || 0,
              explanation: currentQuestion.explanation,
              imageUrl: currentQuestion.imageUrl
            });
          }
          
          resolve(questions);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  };

  const handleUpload = async () => {
    if (!file) {
      setError("कृपया एक फाइल चुनें");
      toast({
        title: "फाइल नहीं चुनी गई",
        description: "कृपया अपलोड करने के लिए एक फाइल चुनें।",
        variant: "destructive"
      });
      return;
    }
    
    if (!testData.title.trim()) {
      setError("कृपया एक शीर्षक दर्ज करें");
      toast({
        title: "शीर्षक आवश्यक है",
        description: "कृपया टेस्ट के लिए एक शीर्षक दर्ज करें।",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      // Parse the test file
      const parsedQuestions = await parseTestFile(file);
      
      if (parsedQuestions.length === 0) {
        setError("फाइल में कोई वैध प्रश्न नहीं मिला");
        toast({
          title: "कोई प्रश्न नहीं मिला",
          description: "फाइल में कोई वैध प्रश्न नहीं मिला। कृपया फाइल फॉर्मेट की जांच करें।",
          variant: "destructive"
        });
        setLoading(false);
        return;
      }

      setQuestions(parsedQuestions);
      setSuccess(`फाइल से ${parsedQuestions.length} प्रश्न सफलतापूर्वक पार्स किए गए`);
      
      toast({
        title: "फाइल सफलतापूर्वक पार्स की गई",
        description: `फाइल में ${parsedQuestions.length} प्रश्न मिले।`,
      });
    } catch (error) {
      console.error('Error parsing file:', error);
      setError("टेस्ट फाइल को पार्स करने में विफल। कृपया फॉर्मेट की जांच करें।");
      toast({
        title: "पार्सिंग त्रुटि",
        description: "फाइल को पार्स करने में समस्या आई। कृपया फॉर्मेट की जांच करें।",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Safely parse fetch Response into JSON; if not JSON, return an object with diagnostics
  const parseJsonSafe = async (resp: Response): Promise<any> => {
    try {
      const ct = resp.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        return await resp.json();
      }
      const text = await resp.text();
      return { ok: resp.ok, status: resp.status, error: 'non_json_response', body: text };
    } catch (e: any) {
      // Attempt to read as text in case body is empty or unreadable
      try {
        const text = await resp.text();
        return { ok: resp.ok, status: resp.status, error: 'invalid_json', body: text };
      } catch {
        return { ok: resp.ok, status: resp.status, error: e?.message || 'invalid_json' };
      }
    }
  };

  const handleSaveTest = async () => {
    if (questions.length === 0) {
      setError("कोई प्रश्न सहेजने के लिए नहीं है");
      toast({
        title: "कोई प्रश्न नहीं",
        description: "कृपया पहले फाइल अपलोड करें और प्रश्नों को पार्स करें।",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Upload file to Google Drive via Netlify Function
      if (!file) {
        throw new Error("कोई फाइल नहीं चुनी गई");
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `test_${Date.now()}.${fileExt}`;

      // Build Drive folder path based on institute/subject
      const instShort = institutes.find(i => i.id === selectedInstitute)?.short_name || 'misc';
      const subjName = subjectsAll.find(s => s.id === selectedSubject)?.name || 'general';
      const basePath = ['TESTER', instShort, subjName, 'txt'];

      // Read original text content
      const originalText: string = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ''));
        fr.onerror = () => reject(new Error('File read failed'));
        fr.readAsText(file);
      });

      // Rewrite asset links: upload remote images/pdfs to Drive and swap URLs
      let rewritten = originalText;
      const assetRegex = /(https?:\/\/[^\s)]+\.(png|jpg|jpeg|gif|webp|pdf))/ig;
      const found: string[] = Array.from(new Set(Array.from(rewritten.matchAll(assetRegex)).map(m => m[0])));
      for (const url of found) {
        try {
          const ext = (url.split('?')[0].split('#')[0].split('.').pop() || 'bin').toLowerCase();
          const assetName = `asset_${Date.now()}_${Math.floor(Math.random()*1e6)}.${ext}`;
          const resResp = await fetch('/api/drive-upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fileName: assetName,
              sourceUrl: url,
              mimeType: ext === 'pdf' ? 'application/pdf' : undefined,
              pathSegments: ['TESTER', instShort, subjName, 'assets']
            })
          });
          const res = await parseJsonSafe(resResp);
          if (res?.ok && (res.directDownload || res.webViewLink)) {
            const newUrl = res.directDownload || res.webViewLink;
            // Replace all occurrences of the original URL
            rewritten = rewritten.split(url).join(newUrl);
          }
        } catch {}
      }

      // Convert updated content to base64 for upload
      const base64 = btoa(unescape(encodeURIComponent(rewritten)));

      const uploadResp = await fetch('/api/drive-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName,
          mimeType: file.type || 'text/plain',
          contentBase64: base64,
          pathSegments: basePath
        })
      });
      const uploadRes = await parseJsonSafe(uploadResp);

      if (!uploadRes?.ok) {
        const details = uploadRes?.error || `status_${uploadRes?.status}`;
        throw new Error(`Google Drive upload failed: ${details}`);
      }

      const publicUrl = uploadRes.directDownload || uploadRes.webViewLink;

      // Save test upload record
      const { data, error } = await supabase
        .from('test_uploads')
        .insert([{
          title: testData.title,
          description: testData.description,
          file_url: publicUrl,
          total_questions: questions.length,
          total_time: testData.totalTime,
          negative_marking: testData.negativeMarking,
          total_marks: testData.totalMarks,
          syllabus: testData.syllabus,
          is_active: false // Admin needs to activate it
        }])
        .select()
        .single();

      if (error) {
        throw error;
      }

      setSuccess("टेस्ट सफलतापूर्वक अपलोड किया गया! सक्रियण से पहले इसकी एडमिन द्वारा समीक्षा की जाएगी।");
      
      toast({
        title: "टेस्ट सफलतापूर्वक अपलोड किया गया",
        description: "आपका टेस्ट अपलोड किया गया है और एडमिन द्वारा समीक्षा की जाएगी।",
      });

      // Reset form
      setFile(null);
      setQuestions([]);
      setTestData({
        title: "",
        description: "",
        totalTime: 60,
        negativeMarking: 0.25,
        totalMarks: 100,
        syllabus: ""
      });

      if (onUploadComplete) {
        onUploadComplete();
      }
    } catch (error: any) {
      console.error('Error saving test:', error);
      let errorMessage = error.message || "टेस्ट सहेजने में विफल। कृपया पुनः प्रयास करें।";
      if (/status_404|non_json_response|invalid_json/i.test(errorMessage)) {
        errorMessage = "Server function response invalid or unreachable. Local dev me Netlify functions chalayein (netlify dev) ya deploy par env vars configure karein.";
      }
      setError(errorMessage);
      
      toast({
        title: "अपलोड त्रुटि",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const updateTestData = (field: string, value: any) => {
    setTestData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UploadIcon className="h-5 w-5" />
            Upload Test File
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Upload */}
          <div className="space-y-2">
            <Label htmlFor="test-file">Test File (.txt)</Label>
            <Input
              id="test-file"
              type="file"
              accept=".txt"
              onChange={handleFileChange}
              className="cursor-pointer"
            />
            <p className="text-sm text-muted-foreground">
              Upload a .txt file containing test questions in the specified format
            </p>
          </div>

          {/* Test Configuration */}
          {/* Institute / Subject for Drive path */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="inst">Institute (for Drive folder)</Label>
              <select
                id="inst"
                value={selectedInstitute}
                onChange={(e) => { setSelectedInstitute(e.target.value); setSelectedSubject(''); }}
                className="bg-white/5 border border-white/10 rounded-md px-3 py-2"
              >
                <option value="">Select Institute</option>
                {institutes.map((i) => (
                  <option key={i.id} value={i.id}>{i.short_name} - {i.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="subj">Subject (for Drive folder)</Label>
              <select
                id="subj"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-md px-3 py-2"
              >
                <option value="">Select Subject</option>
                {subjectsAll
                  .filter(s => !selectedInstitute || s.institute_id === selectedInstitute)
                  .map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="test-title">Test Title *</Label>
              <Input
                id="test-title"
                value={testData.title}
                onChange={(e) => updateTestData('title', e.target.value)}
                placeholder="Enter test title"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="test-description">Description</Label>
              <Input
                id="test-description"
                value={testData.description}
                onChange={(e) => updateTestData('description', e.target.value)}
                placeholder="Enter test description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="total-time">Total Time (minutes)</Label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => updateTestData('totalTime', Math.max(1, testData.totalTime - 5))}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  id="total-time"
                  type="number"
                  value={testData.totalTime}
                  onChange={(e) => updateTestData('totalTime', parseInt(e.target.value) || 60)}
                  className="text-center"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => updateTestData('totalTime', testData.totalTime + 5)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="negative-marking">Negative Marking</Label>
              <Input
                id="negative-marking"
                type="number"
                step="0.01"
                min="0"
                max="1"
                value={testData.negativeMarking}
                onChange={(e) => updateTestData('negativeMarking', parseFloat(e.target.value) || 0.25)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="total-marks">Total Marks</Label>
              <Input
                id="total-marks"
                type="number"
                value={testData.totalMarks}
                onChange={(e) => updateTestData('totalMarks', parseInt(e.target.value) || 100)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="syllabus">Syllabus</Label>
            <Textarea
              id="syllabus"
              value={testData.syllabus}
              onChange={(e) => updateTestData('syllabus', e.target.value)}
              placeholder="Enter test syllabus or topics covered"
              rows={3}
            />
          </div>

          <Button 
            onClick={handleUpload} 
            disabled={!file || loading}
            className="w-full"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Parsing File...
              </>
            ) : (
              <>
                <FileText className="h-4 w-4 mr-2" />
                Parse Test File
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Parsed Questions Preview */}
      {questions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Parsed Questions ({questions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-96 overflow-y-auto space-y-4">
              {questions.map((question, index) => (
                <div key={question.id} className="p-4 border rounded-lg">
                  <div className="font-medium mb-2">
                    Q{index + 1}. {question.question}
                  </div>
                  {question.imageUrl && (
                    <div className="mb-2">
                      <img 
                        src={question.imageUrl} 
                        alt="Question image" 
                        className="max-w-full h-auto rounded"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    {question.options.map((option, optIndex) => (
                      <div 
                        key={optIndex}
                        className={`text-sm p-2 rounded ${
                          optIndex === question.correctAnswer 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-50'
                        }`}
                      >
                        {String.fromCharCode(65 + optIndex)}. {option}
                      </div>
                    ))}
                  </div>
                  {question.explanation && (
                    <div className="mt-2 text-sm text-muted-foreground">
                      <strong>Explanation:</strong> {question.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <Button 
              onClick={handleSaveTest} 
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving Test...
                </>
              ) : (
                <>
                  <UploadIcon className="h-4 w-4 mr-2" />
                  Save Test
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Messages */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}
    </div>
  );
};