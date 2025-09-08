import { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Clock, CheckCircle, XCircle, SkipForward, Share, ArrowLeft } from "lucide-react";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

function decodePayload(param: string | null) {
  if (!param) return null;
  try {
    const json = decodeURIComponent(escape(window.atob(param)));
    return JSON.parse(json);
  } catch (e) {
    try {
      // Fallback: try direct atob parse
      return JSON.parse(window.atob(param));
    } catch {
      return null;
    }
  }
}

export default function ResultView() {
  const q = useQuery();
  const navigate = useNavigate();
  const data = decodePayload(q.get('data')) as null | {
    v: number;
    testTitle: string;
    total: number;
    correct: number;
    wrong: number;
    skipped: number;
    time: number;
    score: number;
    user?: { name?: string; photo?: string; xp?: number; level?: number };
  };

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero p-6 text-white">
        <div className="text-center space-y-4">
          <div className="text-4xl">❌</div>
          <div className="text-xl">Invalid or expired result link</div>
          <Button onClick={() => navigate('/tests')} variant="secondary">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Tests
          </Button>
        </div>
      </div>
    );
  }

  const mins = Math.floor(data.time / 60);
  const secs = data.time % 60;
  const timeFormatted = `${mins.toString().padStart(2,'0')}:${secs.toString().padStart(2,'0')}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Test Result
          </h1>
          <p className="text-lg text-gray-700 mt-2">{data.testTitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="shadow-xl border-0 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-8 text-white text-center">
                <div className="text-6xl font-bold mb-2">{data.score}%</div>
                <div className="text-blue-100">Overall Score</div>
              </div>
              <CardContent className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{data.correct}</div>
                    <div className="text-sm text-green-700 flex items-center justify-center gap-1">
                      <CheckCircle className="h-4 w-4" /> Correct
                    </div>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-600">{data.wrong}</div>
                    <div className="text-sm text-red-700 flex items-center justify-center gap-1">
                      <XCircle className="h-4 w-4" /> Wrong
                    </div>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <div className="text-2xl font-bold text-yellow-600">{data.skipped}</div>
                    <div className="text-sm text-yellow-700 flex items-center justify-center gap-1">
                      <SkipForward className="h-4 w-4" /> Skipped
                    </div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">{timeFormatted}</div>
                    <div className="text-sm text-blue-700 flex items-center justify-center gap-1">
                      <Clock className="h-4 w-4" /> Time
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="shadow-xl border-0">
              <CardHeader>
                <CardTitle>Student</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12">
                    {data.user?.photo ? (
                      <AvatarImage src={data.user.photo} alt={data.user.name || 'User'} />
                    ) : (
                      <AvatarFallback>{(data.user?.name || 'U').slice(0,2).toUpperCase()}</AvatarFallback>
                    )}
                  </Avatar>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{data.user?.name || 'User'}</div>
                    <div className="text-xs text-muted-foreground mb-2">Level {data.user?.level ?? 1} • {data.user?.xp ?? 0} XP</div>
                    <Progress value={Math.min(100, ((data.user?.xp ?? 0) % 100))} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-xl border-0">
              <CardContent className="p-6 space-y-3">
                <Button onClick={() => navigator.share ? navigator.share({ title: 'My Test Result', url: window.location.href }).catch(()=>{}) : navigator.clipboard.writeText(window.location.href)} className="w-full">
                  <Share className="h-4 w-4 mr-2" /> Share this result
                </Button>
                <Button variant="outline" onClick={() => navigate('/tests')} className="w-full">
                  <ArrowLeft className="h-4 w-4 mr-2" /> Back to Tests
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

