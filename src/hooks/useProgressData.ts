import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ProgressData {
  totalTests: number;
  completedTests: number;
  averageScore: number;
  totalTimeSpent: number;
  streak: number;
  achievements: Achievement[];
  recentResults: TestResult[];
  userLevel: UserLevel;
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
  progress?: number;
  maxProgress?: number;
}

interface TestResult {
  id: string;
  testTitle: string;
  score: number;
  completedAt: string;
  timeSpent: number;
}

interface UserLevel {
  current: number;
  name: string;
  xp: number;
  xpToNext: number;
  totalXpForNext: number;
}

const getLevelName = (level: number): string => {
  if (level >= 20) return "Master Scholar";
  if (level >= 15) return "Expert Learner";
  if (level >= 10) return "Advanced Student";
  if (level >= 5) return "Dedicated Student";
  return "Beginner";
};

const calcStreak = (dates: string[]): number => {
  if (!dates.length) return 0;
  const uniqueDays = Array.from(new Set(dates.map(d => new Date(d).toDateString()))).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
  let streak = 0;
  let current = new Date();
  current.setHours(0,0,0,0);
  for (const dayStr of uniqueDays) {
    const day = new Date(dayStr);
    day.setHours(0,0,0,0);
    const diffDays = Math.round((current.getTime() - day.getTime()) / (24*60*60*1000));
    if (diffDays === 0 || diffDays === streak) {
      streak += 1;
    } else if (diffDays > streak) {
      break;
    }
  }
  return streak;
};

export const useProgressData = () => {
  const [progressData, setProgressData] = useState<ProgressData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProgressData = async () => {
      try {
        setLoading(true);
        // Resolve user id from localStorage (token login)
        const ls = localStorage.getItem('user');
        let user = ls ? JSON.parse(ls) : null;
        if (!user) {
          setProgressData({
            totalTests: 0,
            completedTests: 0,
            averageScore: 0,
            totalTimeSpent: 0,
            streak: 0,
            achievements: [],
            recentResults: [],
            userLevel: { current: 1, name: getLevelName(1), xp: 0, xpToNext: 100, totalXpForNext: 100 }
          });
          return;
        }

        // If user id missing but telegram_id exists, fetch the profile
        if ((!user.id || user.id === 0) && user.telegram_id) {
          const { data: row } = await supabase.from('users').select('id, xp, level, name').eq('telegram_id', user.telegram_id).maybeSingle();
          if (row) {
            user = { ...user, id: row.id, xp: row.xp ?? user.xp ?? 0, level: row.level ?? user.level ?? 1 };
            localStorage.setItem('user', JSON.stringify(user));
          }
        }

        const userId: string | undefined = user?.id;

        // Fetch total tests (for completion rate)
        const { count: totalTestsCount } = await supabase
          .from('test_papers')
          .select('id', { count: 'exact', head: true });

        // Fetch this user's progress rows with test title
        const { data: rows } = await supabase
          .from('user_progress')
          .select('id, score, time_taken, completed_at, test_papers(title)')
          .eq('user_id', userId || '')
          .order('completed_at', { ascending: false });

        const progressRows = rows || [];
        const completedTests = progressRows.length;
        const averageScore = progressRows.length
          ? Math.round(progressRows.reduce((acc: number, r: any) => acc + (r.score || 0), 0) / progressRows.length)
          : 0;
        const totalTimeSpent = progressRows.reduce((acc: number, r: any) => acc + (r.time_taken || 0), 0);
        const recentResults: TestResult[] = progressRows.slice(0, 5).map((r: any) => ({
          id: r.id,
          testTitle: r.test_papers?.title || 'Test',
          score: r.score || 0,
          completedAt: r.completed_at,
          timeSpent: r.time_taken || 0,
        }));
        const streak = calcStreak(progressRows.map((r: any) => r.completed_at));

        // Fetch user level/xp
        const { data: userRow } = await supabase
          .from('users')
          .select('xp, level')
          .eq('id', userId || '')
          .maybeSingle();
        const level = userRow?.level ?? 1;
        const xp = userRow?.xp ?? 0;
        const xpForNext = 100 * level; // simple progression

        // Simple achievements based on real data
        const achievements: Achievement[] = [
          {
            id: 'first_test',
            title: 'First Steps',
            description: 'Complete your first test',
            icon: '🎯',
            unlocked: completedTests >= 1,
            unlockedAt: completedTests >= 1 ? new Date().toISOString() : undefined,
          },
          {
            id: 'score_80',
            title: 'High Scorer',
            description: 'Score 80%+ on a test',
            icon: '💯',
            unlocked: progressRows.some((r: any) => (r.score || 0) >= 80),
          },
          {
            id: 'streak_3',
            title: 'Consistency',
            description: '3-day streak',
            icon: '🔥',
            unlocked: streak >= 3,
            progress: Math.min(streak, 3),
            maxProgress: 3,
          },
        ];

        setProgressData({
          totalTests: totalTestsCount || 0,
          completedTests,
          averageScore,
          totalTimeSpent,
          streak,
          achievements,
          recentResults,
          userLevel: {
            current: level,
            name: getLevelName(level),
            xp,
            xpToNext: Math.max(xpForNext - xp, 0),
            totalXpForNext: xpForNext,
          },
        });
      } catch (error) {
        console.error("Error fetching progress data:", error);
        setProgressData({
          totalTests: 0,
          completedTests: 0,
          averageScore: 0,
          totalTimeSpent: 0,
          streak: 0,
          achievements: [],
          recentResults: [],
          userLevel: { current: 1, name: getLevelName(1), xp: 0, xpToNext: 100, totalXpForNext: 100 }
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProgressData();
  }, []);

  return { progressData, loading };
};
