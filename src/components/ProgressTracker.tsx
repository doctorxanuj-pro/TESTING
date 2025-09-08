import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  Target, 
  Clock, 
  Award,
  Star,
  Trophy,
  Zap
} from "lucide-react";

interface ProgressData {
  totalTests: number;
  completedTests: number;
  averageScore: number;
  totalTimeSpent: number;
  streak: number;
  achievements: Achievement[];
  recentResults: TestResult[];
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
}

interface TestResult {
  id: string;
  testTitle: string;
  score: number;
  completedAt: string;
  timeSpent: number;
}

interface ProgressTrackerProps {
  data: ProgressData;
}

export const ProgressTracker = ({ data }: ProgressTrackerProps) => {
  const completionRate = (data.completedTests / data.totalTests) * 100;
  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-success";
    if (score >= 60) return "text-warning";
    return "text-destructive";
  };

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 80) return "default";
    if (score >= 60) return "secondary";
    return "destructive";
  };

  return (
    <div className="space-y-6">
      {/* Overall Progress */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Overall Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{data.completedTests}</div>
              <div className="text-sm text-muted-foreground">Tests Completed</div>
            </div>
            <div className="text-center">
              <div className={`text-2xl font-bold ${getScoreColor(data.averageScore)}`}>
                {data.averageScore}%
              </div>
              <div className="text-sm text-muted-foreground">Average Score</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-warning">{formatTime(data.totalTimeSpent)}</div>
              <div className="text-sm text-muted-foreground">Time Spent</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-success flex items-center justify-center gap-1">
                <Zap className="h-5 w-5" />
                {data.streak}
              </div>
              <div className="text-sm text-muted-foreground">Day Streak</div>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Completion Rate</span>
              <span>{Math.round(completionRate)}%</span>
            </div>
            <Progress value={completionRate} className="h-3" />
          </div>
        </CardContent>
      </Card>



      {/* Recent Results */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Recent Test Results
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.recentResults.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No test results yet. Start taking tests to see your progress!</p>
              </div>
            ) : (
              data.recentResults.map((result) => (
                <div
                  key={result.id}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-muted/30 rounded-lg gap-3"
                >
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{result.testTitle}</h4>
                    <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime(result.timeSpent)}
                      </span>
                      <span>{new Date(result.completedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <Badge variant={getScoreBadgeVariant(result.score)}>
                    {result.score}%
                  </Badge>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};