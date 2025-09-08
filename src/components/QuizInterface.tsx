import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  Clock,
  CheckCircle,
  XCircle,
  ArrowRight,
  ArrowLeft,
  Flag,
  RotateCcw,
  SkipForward,
  Eye,
  AlertTriangle,
  Trophy,
  Timer,
  BarChart3,
  Share,
  Target,
  Copy
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { urlShortenerService } from "@/services/urlShortener";

interface Question {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation?: string;
  imageUrl?: string;
}

interface QuizInterfaceProps {
  testPaper: {
    id: string;
    title: string;
    type: string;
    total_marks?: number | null;
    negative_marking?: number | null;
    total_questions?: number | null;
  };
  questions: Question[];
  onComplete: (results: QuizResults) => void;
  onExit: () => void;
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
  questionDetails: QuestionDetail[];
}

interface QuestionDetail {
  questionId: string;
  question: string;
  userAnswer: number | null;
  correctAnswer: number;
  isCorrect: boolean;
  isSkipped: boolean;
  options: string[];
}

export const QuizInterface = ({ testPaper, questions, onComplete, onExit }: QuizInterfaceProps) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [skippedQuestions, setSkippedQuestions] = useState<Set<string>>(new Set());
  const [timeSpent, setTimeSpent] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [showQuestionReview, setShowQuestionReview] = useState(false);
  const [timerInterval, setTimerInterval] = useState<NodeJS.Timeout | null>(null);
  const { toast } = useToast();
  const [userInfo, setUserInfo] = useState<{ name: string; photo_url?: string; xp: number; level: number }>({
    name: 'Guest User',
    photo_url: '',
    xp: 0,
    level: 1,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem('user');
      if (raw) {
        const u = JSON.parse(raw);
        setUserInfo({ name: u.name || 'User', photo_url: u.photo_url || '', xp: u.xp || 0, level: u.level || 1 });
      }
    } catch {}
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeSpent(prev => prev + 1);
    }, 1000);
    setTimerInterval(timer);

    return () => {
      clearInterval(timer);
      setTimerInterval(null);
    };
  }, []);

  // Stop timer when test is completed
  useEffect(() => {
    if (isCompleted && timerInterval) {
      clearInterval(timerInterval);
      setTimerInterval(null);
    }
  }, [isCompleted, timerInterval]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (questionId: string, answerIndex: number) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
    // Remove from skipped if it was previously skipped
    setSkippedQuestions(prev => {
      const newSet = new Set(prev);
      newSet.delete(questionId);
      return newSet;
    });
  };

  const handleSkipQuestion = () => {
    const currentQId = questions[currentQuestion].id;
    setSkippedQuestions(prev => new Set([...prev, currentQId]));
    // Remove answer if it was previously answered
    setAnswers(prev => {
      const newAnswers = { ...prev };
      delete newAnswers[currentQId];
      return newAnswers;
    });

    toast({
      title: "Question Skipped",
      description: "You can review this question later before submitting.",
    });
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(prev => prev - 1);
    }
  };

  const handleSubmit = () => {
    const attemptedQuestions = Object.keys(answers).length;
    let correctAnswers = 0;
    const skippedCount = skippedQuestions.size;

    questions.forEach(question => {
      if (answers[question.id] === question.correctAnswer) {
        correctAnswers++;
      }
    });

    const wrongAnswers = attemptedQuestions - correctAnswers;

    const totalMarks = (testPaper.total_marks ?? 100) as number;
    const marksPerQuestion = questions.length > 0 ? totalMarks / questions.length : 0;
    const negativeFactor = typeof testPaper.negative_marking === 'number' ? (testPaper.negative_marking as number) : 0.25;
    const scoreMarks = Math.max(0, (correctAnswers * marksPerQuestion) - (wrongAnswers * (marksPerQuestion * negativeFactor)));
    const scorePercent = totalMarks > 0 ? Math.round((scoreMarks / totalMarks) * 100) : 0;

    // Create detailed question review
    const questionDetails: QuestionDetail[] = questions.map(question => ({
      questionId: question.id,
      question: question.question,
      userAnswer: answers[question.id] ?? null,
      correctAnswer: question.correctAnswer,
      isCorrect: answers[question.id] === question.correctAnswer,
      isSkipped: skippedQuestions.has(question.id),
      options: question.options
    }));

    const results: QuizResults = {
      testPaperId: testPaper.id,
      totalQuestions: questions.length,
      attemptedQuestions,
      correctAnswers,
      wrongAnswers,
      skippedQuestions: skippedCount,
      timeSpent,
      score: scorePercent,
      answers,
      questionDetails
    };

    setIsCompleted(true);
    setShowResults(true);
    onComplete(results);

    toast({
      title: "Test Completed!",
      description: `You scored ${scoreMarks.toFixed(2)} / ${totalMarks} marks (${scorePercent}%).`,
    });
  };

  const handleShareResult = async () => {
    try {
      const attempted = Object.keys(answers).length;
      let correct = 0;
      questions.forEach(q => { if (answers[q.id] === q.correctAnswer) correct++; });
      const wrong = attempted - correct;
      const skipped = skippedQuestions.size;
      const scorePct = Math.round((correct / questions.length) * 100);

      // Prepare compact payload for shareable link
      const payload = {
        v: 1,
        testTitle: testPaper.title,
        total: questions.length,
        correct,
        wrong,
        skipped,
        time: timeSpent,
        score: scorePct,
        user: {
          name: userInfo.name,
          photo: userInfo.photo_url || '',
          xp: userInfo.xp || 0,
          level: userInfo.level || 1,
        }
      };
      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
      const rawLink = `${window.location.origin}/results?data=${encoded}`;

      // Shorten if enabled
      const shareLink = await urlShortenerService.shortenUrl(rawLink, 'test');

      const resultSummary = `🎯 Test Result: ${testPaper.title}\n\n` +
        `📊 Score: ${scorePct}%\n` +
        `✅ Correct: ${correct}/${questions.length}\n` +
        `❌ Incorrect: ${wrong}\n` +
        `⏭️ Skipped: ${skipped}\n` +
        `⏱️ Time: ${formatTime(timeSpent)}\n\n` +
        `👤 ${userInfo.name} • LV ${userInfo.level} • ${userInfo.xp} XP\n\n` +
        `🔗 Result: ${shareLink}`;

      if (navigator.share && navigator.canShare) {
        try {
          await navigator.share({
            title: `Test Result - ${testPaper.title}`,
            text: resultSummary,
            url: shareLink
          });
          toast({ title: "Result Shared!", description: "Your test result link has been shared." });
          return;
        } catch {}
      }

      await navigator.clipboard.writeText(resultSummary);
      toast({ title: "Result Copied!", description: "Summary + link copied to clipboard." });
    } catch (error) {
      console.error('Error sharing result:', error);
      toast({
        title: "Share Failed",
        description: "Could not share result. Please try again.",
        variant: "destructive",
      });
    }
  };

  const progress = ((currentQuestion + 1) / questions.length) * 100;
  const currentQ = questions[currentQuestion];
  const isAnswered = answers[currentQ?.id] !== undefined;
  const isSkipped = skippedQuestions.has(currentQ?.id);

  if (showResults) {
    const attemptedQuestions = Object.keys(answers).length;
    let correctAnswers = 0;

    questions.forEach(question => {
      if (answers[question.id] === question.correctAnswer) {
        correctAnswers++;
      }
    });

    const totalMarks = (testPaper.total_marks ?? 100) as number;
    const marksPerQuestion = questions.length > 0 ? totalMarks / questions.length : 0;
    const wrongAnswers = attemptedQuestions - correctAnswers;
    const negativeFactor = typeof testPaper.negative_marking === 'number' ? (testPaper.negative_marking as number) : 0.25;
    const scoreMarks = Math.max(0, (correctAnswers * marksPerQuestion) - (wrongAnswers * (marksPerQuestion * negativeFactor)));
    const score = totalMarks > 0 ? Math.round((scoreMarks / totalMarks) * 100) : 0;

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full mb-6 shadow-lg">
              <div className="text-4xl">
                {score >= 90 ? "🏆" : score >= 80 ? "🥇" : score >= 70 ? "🥈" : score >= 60 ? "🥉" : "📚"}
              </div>
            </div>
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
              Test Completed!
            </h1>
            <p className="text-xl text-gray-600 mb-2">{testPaper.title}</p>
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/80 rounded-full shadow-sm">
              <Clock className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">Completed in {formatTime(timeSpent)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Score Card */}
            <div className="lg:col-span-2">
              <Card className="shadow-xl border-0 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-white">
                  <div className="text-center">
                    <div className="text-7xl font-bold mb-2">{score}%</div>
                    <div className="text-sm opacity-90">Marks: {scoreMarks.toFixed(2)} / {totalMarks}</div>
                    <h2 className="text-2xl font-semibold mb-2">
                      {score >= 90 ? "Outstanding Performance!" :
                       score >= 80 ? "Excellent Work!" :
                       score >= 70 ? "Great Job!" :
                       score >= 60 ? "Good Effort!" :
                       "Keep Practicing!"}
                    </h2>
                    <p className="text-blue-100">
                      {score >= 90 ? "You've mastered this topic! 🎉" :
                       score >= 80 ? "You're doing really well! 🌟" :
                       score >= 70 ? "You're on the right track! 👍" :
                       score >= 60 ? "Good progress, keep it up! 💪" :
                       "Every expert was once a beginner. Keep learning! 📖"}
                    </p>
                  </div>
                </div>
                <CardContent className="p-8">
                  {/* Detailed Statistics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-8">
                    <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200">
                      <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-3">
                        <CheckCircle className="h-6 w-6 text-white" />
                      </div>
                      <div className="text-2xl font-bold text-green-700 mb-1">{correctAnswers}</div>
                      <div className="text-sm text-green-600 font-medium">Correct</div>
                    </div>
                    <div className="text-center p-6 bg-gradient-to-br from-red-50 to-red-100 rounded-xl border border-red-200">
                      <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-3">
                        <XCircle className="h-6 w-6 text-white" />
                      </div>
                      <div className="text-2xl font-bold text-red-700 mb-1">{attemptedQuestions - correctAnswers}</div>
                      <div className="text-sm text-red-600 font-medium">Incorrect</div>
                    </div>
                    <div className="text-center p-6 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl border border-yellow-200">
                      <div className="w-12 h-12 bg-yellow-500 rounded-full flex items-center justify-center mx-auto mb-3">
                        <SkipForward className="h-6 w-6 text-white" />
                      </div>
                      <div className="text-2xl font-bold text-yellow-700 mb-1">{skippedQuestions.size}</div>
                      <div className="text-sm text-yellow-600 font-medium">Skipped</div>
                    </div>
                    <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200">
                      <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Clock className="h-6 w-6 text-white" />
                      </div>
                      <div className="text-2xl font-bold text-blue-700 mb-1">{formatTime(timeSpent)}</div>
                      <div className="text-sm text-blue-600 font-medium">Time Used</div>
                    </div>
                  </div>

                  {/* Performance Insights */}
                  <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-6 mb-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Performance Insights
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Accuracy Rate</span>
                        <span className="font-semibold text-gray-800">
                          {Math.round((correctAnswers / Math.max(attemptedQuestions, 1)) * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Completion Rate</span>
                        <span className="font-semibold text-gray-800">
                          {Math.round((attemptedQuestions / questions.length) * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-600">Average Time per Question</span>
                        <span className="font-semibold text-gray-800">
                          {formatTime(Math.round(timeSpent / Math.max(attemptedQuestions, 1)))}
                        </span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Action Panel */}
            <div className="space-y-6">
              {/* User Profile Summary */}
              <Card className="shadow-xl border-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">Your Profile</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12">
                      {userInfo.photo_url ? (
                        <AvatarImage src={userInfo.photo_url} alt={userInfo.name} />
                      ) : (
                        <AvatarFallback>{userInfo.name?.slice(0,2)?.toUpperCase() || 'U'}</AvatarFallback>
                      )}
                    </Avatar>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{userInfo.name}</div>
                      <div className="text-xs text-muted-foreground mb-2">Level {userInfo.level} • {userInfo.xp} XP</div>
                      <Progress value={Math.min(100, (userInfo.xp % 100))} className="h-2" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="shadow-xl border-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Share className="h-5 w-5" />
                    Share Your Achievement
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button onClick={handleShareResult} size="lg" className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700">
                    <Share className="h-5 w-5 mr-2" />
                    Share Result Link
                  </Button>
                  <Button
                    onClick={async () => {
                      // build and copy a lightweight link (without summary text)
                      const payload = {
                        v: 1,
                        testTitle: testPaper.title,
                        total: questions.length,
                        correct: correctAnswers,
                        wrong: (Object.keys(answers).length - correctAnswers),
                        skipped: skippedQuestions.size,
                        time: timeSpent,
                        score: Math.round((correctAnswers / questions.length) * 100),
                        user: { name: userInfo.name, photo: userInfo.photo_url || '', xp: userInfo.xp || 0, level: userInfo.level || 1 }
                      } as const;
                      const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
                      const rawLink = `${window.location.origin}/results?data=${encoded}`;
                      const link = await urlShortenerService.shortenUrl(rawLink, 'test');
                      await navigator.clipboard.writeText(link);
                      toast({ title: 'Link copied', description: 'Shareable result link copied to clipboard.' });
                    }}
                    variant="outline"
                    className="w-full"
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copy Link Only
                  </Button>
                  <p className="text-sm text-muted-foreground text-center">Share your achievement with friends and family!</p>
                </CardContent>
              </Card>

              <Card className="shadow-xl border-0">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Eye className="h-5 w-5" />
                    Review & Learn
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    onClick={() => setShowQuestionReview(true)}
                    variant="outline"
                    size="lg"
                    className="w-full"
                  >
                    <Eye className="h-5 w-5 mr-2" />
                    Review Questions
                  </Button>
                  <Button
                    onClick={onExit}
                    variant="outline"
                    size="lg"
                    className="w-full"
                  >
                    <ArrowLeft className="h-5 w-5 mr-2" />
                    Back to Tests
                  </Button>
                </CardContent>
              </Card>

              {/* Motivational Message */}
              <Card className="shadow-xl border-0 bg-gradient-to-br from-purple-50 to-pink-50">
                <CardContent className="p-6">
                  <div className="text-center">
                    <div className="text-3xl mb-3">
                      {score >= 80 ? "🌟" : score >= 60 ? "💪" : "📚"}
                    </div>
                    <h3 className="font-semibold text-gray-800 mb-2">
                      {score >= 80 ? "Keep Up the Great Work!" :
                       score >= 60 ? "You're Making Progress!" :
                       "Every Step Counts!"}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {score >= 80 ? "Your dedication is paying off. Continue this momentum!" :
                       score >= 60 ? "You're building strong foundations. Keep practicing!" :
                       "Learning is a journey. Each test makes you stronger!"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Question Review Toggle */}
          {showQuestionReview && (
            <div className="border-t pt-8">
              <h3 className="text-2xl font-bold mb-6 text-center">Question Review</h3>
              <div className="space-y-6">
                {questions.map((question, index) => {
                  const userAnswer = answers[question.id];
                  const isCorrect = userAnswer === question.correctAnswer;
                  const isSkipped = skippedQuestions.has(question.id);

                  return (
                    <Card key={question.id} className="border-l-4 border-l-primary">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">
                            Question {index + 1}
                          </CardTitle>
                          <div className="flex gap-2">
                            {isSkipped ? (
                              <Badge variant="outline" className="text-warning border-warning">
                                <SkipForward className="h-3 w-3 mr-1" />
                                Skipped
                              </Badge>
                            ) : isCorrect ? (
                              <Badge variant="outline" className="text-success border-success">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Correct
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-destructive border-destructive">
                                <XCircle className="h-3 w-3 mr-1" />
                                Incorrect
                              </Badge>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <p className="text-gray-700">{question.question}</p>
                        {question.imageUrl && (
                          <div className="w-full flex justify-center">
                            <img
                              src={question.imageUrl}
                              alt={`Question ${index + 1}`}
                              className="max-h-80 object-contain rounded-md border"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        )}
                        <div className="space-y-2">
                          {question.options.map((option, optIndex) => (
                            <div
                              key={optIndex}
                              className={`p-3 rounded-lg border ${optIndex === question.correctAnswer
                                ? 'bg-success/10 border-success text-success'
                                : optIndex === userAnswer && !isCorrect
                                  ? 'bg-destructive/10 border-destructive text-destructive'
                                  : 'bg-muted/50'
                                }`}
                            >
                              {optIndex + 1}. {option}
                              {optIndex === question.correctAnswer && (
                                <CheckCircle className="h-4 w-4 inline ml-2" />
                              )}
                              {optIndex === userAnswer && !isCorrect && (
                                <XCircle className="h-4 w-4 inline ml-2" />
                              )}
                            </div>
                          ))}
                        </div>
                        {question.explanation && (
                          <div className="bg-blue-50 p-3 rounded-lg">
                            <p className="text-sm text-blue-800">
                              <strong>Explanation:</strong> {question.explanation}
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Professional Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">{testPaper.title}</h1>
              <div className="flex items-center gap-3 mt-2">
                <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                  {testPaper.type}
                </Badge>
                <span className="text-sm text-gray-600">
                  Question {currentQuestion + 1} of {questions.length}
                </span>
              </div>
            </div>

            {/* Enhanced Timer */}
            <div className="flex items-center gap-6">
              <div className="text-center">
                <div className="flex items-center gap-2 text-2xl font-bold text-gray-900">
                  <Timer className="h-6 w-6 text-blue-600" />
                  {formatTime(timeSpent)}
                </div>
                <p className="text-xs text-gray-500">Time Elapsed</p>
              </div>

              <div className="text-center">
                <div className="text-lg font-semibold text-gray-900">
                  {Object.keys(answers).length}/{questions.length}
                </div>
                <p className="text-xs text-gray-500">Answered</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-3">
          <div className="flex items-center gap-4">
            <Progress value={progress} className="flex-1 h-2" />
            <span className="text-sm font-medium text-gray-700">
              {Math.round(progress)}%
            </span>
          </div>
        </div>
      </div>

      {/* Question Navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex flex-wrap gap-2">
            {questions.map((_, index) => {
              const questionId = questions[index].id;
              const isAnswered = answers[questionId] !== undefined;
              const isSkipped = skippedQuestions.has(questionId);
              const isCurrent = index === currentQuestion;

              return (
                <button
                  key={index}
                  onClick={() => setCurrentQuestion(index)}
                  className={`w-10 h-10 rounded-full border-2 font-medium text-sm transition-all ${isCurrent
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : isAnswered
                      ? 'border-green-500 bg-green-500 text-white'
                      : isSkipped
                        ? 'border-yellow-500 bg-yellow-500 text-white'
                        : 'border-gray-300 bg-white text-gray-600 hover:border-gray-400'
                    }`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <Card className="shadow-lg border-0">
              <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <CardTitle className="text-xl leading-relaxed text-gray-900">
                <span className="inline-block w-8 h-8 bg-blue-100 text-blue-600 rounded-full text-center text-sm font-bold mr-3">
                  {currentQuestion + 1}
                </span>
                {currentQ?.question}
              </CardTitle>
              <div className="flex gap-2">
                {isAnswered && (
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Answered
                  </Badge>
                )}
                {isSkipped && (
                  <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                    <SkipForward className="h-3 w-3 mr-1" />
                    Skipped
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {currentQ?.imageUrl && (
              <div className="w-full flex justify-center">
                <img
                  src={currentQ.imageUrl}
                  alt={`Question ${currentQuestion + 1}`}
                  className="max-h-80 object-contain rounded-md border"
                  referrerPolicy="no-referrer"
                />
              </div>
            )}
            <RadioGroup
              value={answers[currentQ?.id] !== undefined ? answers[currentQ?.id]?.toString() : ""}
              onValueChange={(value) => handleAnswerSelect(currentQ.id, parseInt(value))}
            >
              {currentQ?.options.map((option, index) => (
                <div
                  key={index}
                  className={`flex items-center space-x-3 p-4 rounded-lg border-2 transition-all cursor-pointer hover:bg-gray-50 ${answers[currentQ.id] === index
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200'
                    }`}
                  onClick={() => handleAnswerSelect(currentQ.id, index)}
                >
                  <RadioGroupItem value={index.toString()} id={`option-${index}`} />
                  <Label
                    htmlFor={`option-${index}`}
                    className="flex-1 cursor-pointer text-base leading-relaxed"
                  >
                    <span className="inline-block w-6 h-6 bg-gray-100 text-gray-600 rounded-full text-center text-sm font-bold mr-3">
                      {String.fromCharCode(65 + index)}
                    </span>
                    {option}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Enhanced Navigation */}
        <div className="flex flex-col sm:flex-row items-center justify-between mt-8 gap-4">
          <div className="flex gap-3">
            <Button
              onClick={handlePrevious}
              disabled={currentQuestion === 0}
              variant="outline"
              size="lg"
              className="min-w-[120px]"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Previous
            </Button>

            <Button
              onClick={handleSkipQuestion}
              variant="outline"
              size="lg"
              className="min-w-[120px] border-yellow-300 text-yellow-700 hover:bg-yellow-50"
            >
              <SkipForward className="h-4 w-4 mr-2" />
              Skip
            </Button>
          </div>

          <div className="flex gap-3">
            <Button onClick={onExit} variant="ghost" size="lg">
              Exit Test
            </Button>

            {currentQuestion === questions.length - 1 ? (
              <Button
                onClick={handleSubmit}
                variant="default"
                size="lg"
                className="min-w-[140px] bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Submit Test
              </Button>
            ) : (
              <Button
                onClick={handleNext}
                variant="default"
                size="lg"
                className="min-w-[120px]"
              >
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};