import { ProgressTracker } from "@/components/ProgressTracker";
import { GamificationElements } from "@/components/GamificationElements";
import { useProgressData } from "@/hooks/useProgressData";
import { Button } from "@/components/ui/button";
import { ArrowLeft, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export default function Progress() {
  const { progressData, loading } = useProgressData();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-hero">
        <div className="text-center">
          <div className="animate-pulse-glow text-4xl mb-4">📊</div>
          <div className="text-primary-foreground text-xl">Loading your progress...</div>
        </div>
      </div>
    );
  }

  if (!progressData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="text-4xl mb-4">❌</div>
          <div className="text-xl mb-4">Failed to load progress data</div>
          <Link to="/dashboard">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header currentPage="/progress" />

      <div className="container mx-auto px-4 py-8 space-y-8 flex-1">
        {/* Gamification Elements */}
        <GamificationElements
          userLevel={progressData.userLevel}
          achievements={progressData.achievements}
          streak={progressData.streak}
          totalPoints={progressData.userLevel.xp}
        />

        {/* Progress Tracker */}
        <ProgressTracker data={progressData} />
      </div>
      <Footer />
    </div>
  );
};