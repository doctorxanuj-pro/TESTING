import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Trophy, 
  Star, 
  Zap, 
  Target, 
  Award,
  Crown,
  Medal,
  Flame
} from "lucide-react";

interface UserLevel {
  current: number;
  name: string;
  xp: number;
  xpToNext: number;
  totalXpForNext: number;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress?: number;
  maxProgress?: number;
}

interface GamificationElementsProps {
  userLevel: UserLevel;
  achievements: Achievement[];
  streak: number;
  totalPoints: number;
}

export const GamificationElements = ({ 
  userLevel, 
  achievements, 
  streak, 
  totalPoints 
}: GamificationElementsProps) => {
  const levelProgress = (userLevel.xp / userLevel.totalXpForNext) * 100;
  const unlockedAchievements = achievements.filter(a => a.unlocked).length;

  const getLevelIcon = (level: number) => {
    if (level >= 20) return <Crown className="h-6 w-6 text-yellow-500" />;
    if (level >= 15) return <Trophy className="h-6 w-6 text-yellow-600" />;
    if (level >= 10) return <Medal className="h-6 w-6 text-orange-500" />;
    if (level >= 5) return <Award className="h-6 w-6 text-blue-500" />;
    return <Star className="h-6 w-6 text-gray-500" />;
  };

  const getStreakColor = (streak: number) => {
    if (streak >= 30) return "text-red-500";
    if (streak >= 14) return "text-orange-500";
    if (streak >= 7) return "text-yellow-500";
    if (streak >= 3) return "text-blue-500";
    return "text-gray-500";
  };

  return (
    <div className="space-y-6">
      {/* Level Progress */}
      <Card className="shadow-card bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-3">
            {getLevelIcon(userLevel.current)}
            <div>
              <div className="text-xl font-bold">Level {userLevel.current}</div>
              <div className="text-sm text-muted-foreground font-normal">{userLevel.name}</div>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>XP Progress</span>
              <span>{userLevel.xp} / {userLevel.totalXpForNext} XP</span>
            </div>
            <Progress value={levelProgress} className="h-3" />
            <div className="text-xs text-muted-foreground text-center">
              {userLevel.xpToNext} XP needed for next level
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="shadow-card text-center">
          <CardContent className="p-4">
            <div className="flex items-center justify-center mb-2">
              <Flame className={`h-6 w-6 ${getStreakColor(streak)}`} />
            </div>
            <div className="text-2xl font-bold">{streak}</div>
            <div className="text-xs text-muted-foreground">Day Streak</div>
          </CardContent>
        </Card>

        <Card className="shadow-card text-center">
          <CardContent className="p-4">
            <div className="flex items-center justify-center mb-2">
              <Zap className="h-6 w-6 text-yellow-500" />
            </div>
            <div className="text-2xl font-bold">{totalPoints}</div>
            <div className="text-xs text-muted-foreground">Total Points</div>
          </CardContent>
        </Card>

        <Card className="shadow-card text-center">
          <CardContent className="p-4">
            <div className="flex items-center justify-center mb-2">
              <Award className="h-6 w-6 text-blue-500" />
            </div>
            <div className="text-2xl font-bold">{unlockedAchievements}</div>
            <div className="text-xs text-muted-foreground">Achievements</div>
          </CardContent>
        </Card>

        <Card className="shadow-card text-center">
          <CardContent className="p-4">
            <div className="flex items-center justify-center mb-2">
              <Target className="h-6 w-6 text-green-500" />
            </div>
            <div className="text-2xl font-bold">{userLevel.current}</div>
            <div className="text-xs text-muted-foreground">Current Level</div>
          </CardContent>
        </Card>
      </div>

      {/* Achievements Grid */}
      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" />
            Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {achievements.map((achievement) => (
              <div
                key={achievement.id}
                className={`p-4 rounded-lg border transition-all duration-300 ${
                  achievement.unlocked
                    ? "bg-gradient-to-br from-success/10 to-success/5 border-success/20 shadow-glow"
                    : "bg-muted/50 border-muted opacity-60"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="text-2xl">{achievement.icon}</div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm leading-tight">
                      {achievement.title}
                    </h4>
                    <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                      {achievement.description}
                    </p>
                    
                    {achievement.progress !== undefined && achievement.maxProgress && (
                      <div className="mt-3 space-y-1">
                        <div className="flex justify-between text-xs">
                          <span>Progress</span>
                          <span>{achievement.progress}/{achievement.maxProgress}</span>
                        </div>
                        <Progress 
                          value={(achievement.progress / achievement.maxProgress) * 100} 
                          className="h-2"
                        />
                      </div>
                    )}
                    
                    {achievement.unlocked && (
                      <Badge variant="outline" className="mt-2 text-xs">
                        <Star className="h-3 w-3" />
                        Unlocked
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};