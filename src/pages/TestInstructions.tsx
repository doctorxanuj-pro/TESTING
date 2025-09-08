import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Clock, 
  CheckCircle, 
  XCircle, 
  BookOpen, 
  Target,
  ArrowRight,
  ArrowLeft,
  Star,
  Trophy,
  Zap
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { PdfViewer } from "@/components/PdfViewer";

interface TestPaper {
  id: string;
  title: string;
  type: string;
  total_questions?: number;
  total_time?: number;
  negative_marking?: number;
  total_marks?: number;
  syllabus?: string;
  syllabus_url?: string | null;
}

const motivationalMessages = [
  "Believe in yourself and your abilities! You've prepared for this moment.",
  "Every expert was once a beginner. Every pro was once an amateur. You've got this!",
  "Success is not final, failure is not fatal: it is the courage to continue that counts.",
  "The only way to do great work is to love what you do. Show your passion!",
  "Don't watch the clock; do what it does. Keep going and stay focused!",
  "Your limitation—it's only your imagination. Push yourself beyond what you think is possible!",
  "Great things never come from comfort zones. This test is your chance to shine!",
  "The future belongs to those who believe in the beauty of their dreams. Make it happen!",
  "You are braver than you believe, stronger than you seem, and smarter than you think!",
  "The way to get started is to quit talking and begin doing. Let's do this!"
];

const TestInstructions = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [testPaper, setTestPaper] = useState<TestPaper | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [motivationalMessage, setMotivationalMessage] = useState("");
  const [questionCount, setQuestionCount] = useState<number | null>(null);
  const { toast } = useToast();
  const [showSyllabusViewer, setShowSyllabusViewer] = useState(false);
  const [syllabusUrl, setSyllabusUrl] = useState<string | null>(null);

  const testId = searchParams.get('test');

  useEffect(() => {
    if (testId) {
      fetchTestPaper();
    } else {
      setError("No test specified");
      setLoading(false);
    }
    
    // Set random motivational message
    const randomMessage = motivationalMessages[Math.floor(Math.random() * motivationalMessages.length)];
    setMotivationalMessage(randomMessage);
  }, [testId]);

  const fetchTestPaper = async () => {
    try {
      const { data, error } = await supabase
        .from('test_papers')
        .select('*')
        .eq('id', testId)
        .single();

      if (error) {
        throw error;
      }

      setTestPaper(data);

      // Pre-compute syllabus URL if present
      const possibleUrl: string | null = data?.syllabus_url || (typeof data?.syllabus === 'string' && /^(https?:\/\/)/i.test(data.syllabus) ? data.syllabus : null);
      setSyllabusUrl(possibleUrl);

      // Fetch number of questions for this test
      const { count, error: countError } = await supabase
        .from('quiz_questions')
        .select('id', { count: 'exact', head: true })
        .eq('test_paper_id', testId);
      if (!countError && typeof count === 'number') {
        setQuestionCount(count);
      }
    } catch (err) {
      console.error('Error fetching test paper:', err);
      setError("Failed to load test details");
    } finally {
      setLoading(false);
    }
  };

  const handleStartTest = () => {
    if (testPaper) {
      navigate(`/quiz?test=${testPaper.id}`);
    }
  };

  const handleGoBack = () => {
    navigate('/tests');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading test instructions...</p>
        </div>
      </div>
    );
  }

  if (error || !testPaper) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <XCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-2xl">Test Not Found</CardTitle>
            <p className="text-muted-foreground">
              The test you're looking for doesn't exist or has been removed.
            </p>
          </CardHeader>
          <CardContent>
            <Button onClick={handleGoBack} className="w-full">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Tests
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Motivational animated background */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 animate-gradient" />
      {/* Soft glowing motivation orbs */}
      <div className="pointer-events-none absolute -top-16 -left-16 w-72 h-72 bg-yellow-400/20 rounded-full blur-3xl animate-pulse" />
      <div className="pointer-events-none absolute top-1/3 -right-10 w-80 h-80 bg-orange-400/20 rounded-full blur-3xl animate-pulse animation-delay-500" />
      <div className="pointer-events-none absolute bottom-0 left-1/3 w-96 h-96 bg-emerald-400/20 rounded-full blur-3xl animate-pulse animation-delay-1000" />
      {/* Floating motivational icons */}
      <div className="pointer-events-none absolute top-10 left-8 text-4xl opacity-20 animate-float-0">⭐</div>
      <div className="pointer-events-none absolute top-24 right-16 text-4xl opacity-20 animate-float-1">🏆</div>
      <div className="pointer-events-none absolute bottom-16 left-1/4 text-4xl opacity-20 animate-float-2">🚀</div>
      <div className="pointer-events-none absolute bottom-24 right-1/3 text-4xl opacity-20 animate-bounce-slow">💡</div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-3xl font-bold text-white">Test Instructions</h1>
            </div>
            <p className="text-white/80 text-lg">
              Read the instructions carefully before starting your test
            </p>
          </div>

          {/* Motivational Message */}
          <Card className="mb-8 bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
            <CardContent className="p-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <Star className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Motivational Message</h3>
                  <p className="text-gray-700 italic">"{motivationalMessage}"</p>
                </div>
                {syllabusUrl && (
                  <div className="flex-shrink-0">
                    <Button onClick={() => setShowSyllabusViewer(true)} variant="outline">
                      View Syllabus
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {showSyllabusViewer && syllabusUrl && (
            <div className="mb-8">
              {/\.pdf(\?|$)/i.test(syllabusUrl) ? (
                <PdfViewer pdfUrl={syllabusUrl} title="Syllabus" onBack={() => setShowSyllabusViewer(false)} />
              ) : (
                <Card>
                  <CardHeader>
                    <CardTitle>Syllabus</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="mb-4">
                      <Button onClick={() => setShowSyllabusViewer(false)} variant="outline"><ArrowLeft className="h-4 w-4 mr-2" /> Back to Instructions</Button>
                    </div>
                    <div className="w-full flex justify-center">
                      <img src={syllabusUrl} alt="Syllabus" className="max-h-[80vh] object-contain rounded-md border" referrerPolicy="no-referrer" />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Test Details */}
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="h-5 w-5" />
                    Test Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h3 className="text-xl font-semibold mb-2">{testPaper.title}</h3>
                    <Badge variant="outline" className="mb-4">
                      {testPaper.type === 'practice' ? 'Practice Test' : 
                       testPaper.type === 'mock' ? 'Mock Test' : 'Previous Year'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {questionCount ?? testPaper.total_questions ?? 10}
                      </div>
                      <div className="text-sm text-muted-foreground">Questions</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {testPaper.total_time || 60}
                      </div>
                      <div className="text-sm text-muted-foreground">Minutes</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">
                        {testPaper.total_marks || 100}
                      </div>
                      <div className="text-sm text-muted-foreground">Total Marks</div>
                    </div>
                    <div className="text-center p-4 bg-orange-50 rounded-lg">
                      <div className="text-2xl font-bold text-orange-600">
                        {testPaper.negative_marking || 0.25}
                      </div>
                      <div className="text-sm text-muted-foreground">Negative Marking</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Instructions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5" />
                    Test Instructions
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">1</span>
                      </div>
                      <p className="text-sm">
                        This test contains <strong>{testPaper.total_questions || 10} multiple choice questions</strong>.
                      </p>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">2</span>
                      </div>
                      <p className="text-sm">
                        Each question has only <strong>one correct answer</strong>.
                      </p>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">3</span>
                      </div>
                      <p className="text-sm">
                        You will have <strong>{testPaper.total_time || 60} minutes</strong> to complete the test.
                      </p>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">4</span>
                      </div>
                      <p className="text-sm">
                        Questions have different marks. <CheckCircle className="inline h-4 w-4 text-green-500" /> Correct! (+4 marks) & <XCircle className="inline h-4 w-4 text-red-500" /> Incorrect! (-{testPaper.negative_marking || 0.25} marks)
                      </p>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">5</span>
                      </div>
                      <p className="text-sm">
                        Click on the option to select your answer.
                      </p>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">6</span>
                      </div>
                      <p className="text-sm">
                        You can mark questions for review using the "Mark for Review" button.
                      </p>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">7</span>
                      </div>
                      <p className="text-sm">
                        You can navigate between questions using the Previous/Next buttons.
                      </p>
                    </div>
                    
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                        <span className="text-xs font-medium text-blue-600">8</span>
                      </div>
                      <p className="text-sm">
                        Click "Submit" when you're finished to see your results.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Syllabus */}
              {testPaper.syllabus && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5" />
                      Test Syllabus
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="prose prose-sm max-w-none">
                      <p className="whitespace-pre-wrap">{testPaper.syllabus}</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Action Panel */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-5 w-5" />
                    Ready to Start?
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Alert>
                    <Clock className="h-4 w-4" />
                    <AlertDescription>
                      Make sure you have a stable internet connection and won't be interrupted during the test.
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-3">
                    <Button 
                      onClick={handleStartTest}
                      size="lg"
                      className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
                    >
                      <Trophy className="h-5 w-5 mr-2" />
                      Start Test
                      <ArrowRight className="h-5 w-5 ml-2" />
                    </Button>
                    
                    <Button 
                      onClick={handleGoBack}
                      variant="outline"
                      size="lg"
                      className="w-full"
                    >
                      <ArrowLeft className="h-5 w-5 mr-2" />
                      Back to Tests
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Tips */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Tips</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm">Read each question carefully before answering</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm">Manage your time wisely - don't spend too long on one question</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm">Use the review feature to come back to difficult questions</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                    <p className="text-sm">Stay calm and focused throughout the test</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TestInstructions;