import { Button } from "@/components/ui/button";
import { ArrowRight, BookOpen, Target, TrendingUp, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { ScienceBackground } from "@/components/ScienceBackground";
import { VerificationPopup } from "@/components/VerificationPopup";
import { LogoSVG } from "@/components/Logo";
import AnimatedLogo from "@/components/AnimatedLogo";
import { useTheme } from "@/contexts/ThemeContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useState } from "react";

const Index = () => {
  const { theme } = useTheme();
  const [showVerification, setShowVerification] = useState(false);

  const handleGetStarted = () => {
    setShowVerification(true);
  };

  const handleVerificationSuccess = (userData: any) => {
    // Redirect to dashboard after successful verification
    window.location.href = '/dashboard';
  };

  return (
    <div className={`min-h-screen relative overflow-hidden flex flex-col transition-all duration-500 ${
      theme === 'dark'
        ? 'bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900'
        : 'bg-gradient-hero'
    }`}>
      {/* Animated light-mode background overlays */}
      {theme !== 'dark' && (
        <>
          {/* Slow moving gradient wash */}
          <div className="absolute inset-0 animate-gradient bg-gradient-to-br from-indigo-400/30 via-purple-400/30 to-pink-400/30" />
          {/* Glow orbs */}
          <div className="pointer-events-none absolute -top-24 -left-16 w-[28rem] h-[28rem] bg-pink-400/30 rounded-full blur-3xl animate-float-0" />
          <div className="pointer-events-none absolute top-1/3 -right-12 w-[26rem] h-[26rem] bg-sky-400/25 rounded-full blur-3xl animate-float-1" />
          <div className="pointer-events-none absolute bottom-0 left-1/4 w-[32rem] h-[32rem] bg-amber-300/20 rounded-full blur-3xl animate-float-2" />
          {/* Twinkle stars */}
          <div className="pointer-events-none absolute top-10 left-1/2 w-1 h-1 bg-white/70 rounded-full animate-pulse" />
          <div className="pointer-events-none absolute top-1/2 left-1/3 w-1 h-1 bg-white/70 rounded-full animate-pulse animation-delay-300" />
          <div className="pointer-events-none absolute bottom-16 right-24 w-1 h-1 bg-white/70 rounded-full animate-pulse animation-delay-500" />
        </>
      )}

      <ScienceBackground />
      
      {/* Theme Toggle Button - Fixed Position */}
      <div className="fixed top-6 right-6 z-50">
        <ThemeToggle />
      </div>
      
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20 flex-1 relative z-10">
        <div className="text-center text-white">
          <div className="flex justify-center mb-8">
            <AnimatedLogo size="xl" showText={true} className="text-white" />
          </div>
          
          <h1 className={`text-5xl md:text-7xl font-black mb-8 transition-all duration-500 ${
            theme === 'dark'
              ? 'hologram-text'
              : 'text-white drop-shadow-2xl'
          }`}>
            TESTER
          </h1>
          
          <p className={`text-xl md:text-2xl mb-12 max-w-4xl mx-auto leading-relaxed ${
            theme === 'dark'
              ? 'text-white/70'
              : 'text-white/90'
          }`}>
            Your comprehensive platform for test preparation, practice papers, and academic excellence
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center mb-20">
            <Button 
              onClick={handleGetStarted}
              size="lg" 
              className={`text-xl px-12 py-6 rounded-2xl font-bold transition-all duration-500 hover:scale-110 transform ${
                theme === 'dark'
                  ? 'quantum-button text-white shadow-2xl hover:shadow-purple-500/50'
                  : 'bg-white text-blue-600 hover:bg-white/90 shadow-2xl hover:shadow-blue-500/50'
              }`}
            >
              <BookOpen className="h-6 w-6" />
              Get Started
              <ArrowRight className="h-6 w-6" />
            </Button>
            <Link to="/features">
              <Button 
                size="lg" 
                className={`text-xl px-12 py-6 rounded-2xl font-bold transition-all duration-500 hover:scale-110 transform ${
                  theme === 'dark'
                    ? 'bg-white/10 border-2 border-cyan-400/50 text-cyan-300 hover:bg-cyan-400/20 backdrop-blur-sm'
                    : 'bg-transparent border-2 border-white text-white hover:bg-white/20 backdrop-blur-sm'
                }`}
              >
                <Target className="h-6 w-6" />
                View Features
              </Button>
            </Link>
          </div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            <div className={`group rounded-3xl p-8 backdrop-blur-lg border transition-all duration-500 hover:scale-105 hover:rotate-1 ${
              theme === 'dark'
                ? 'futuristic-card bg-white/5 border-purple-500/30 hover:border-purple-400/50'
                : 'bg-white/20 border-white/30 hover:bg-white/30 pro-card'
            }`}>
              <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-125 group-hover:rotate-12 ${
                theme === 'dark'
                  ? 'bg-gradient-to-br from-blue-500 to-purple-600 shadow-lg shadow-blue-500/50'
                  : 'bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-500/30'
              }`}>
                {theme === 'dark' ? (
                  <div className="text-2xl">🧪</div>
                ) : (
                  <BookOpen className="h-8 w-8 text-white" />
                )}
              </div>
              <h3 className={`text-2xl font-bold mb-4 transition-all duration-300 group-hover:scale-110 ${
                theme === 'dark'
                  ? 'bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent'
                  : 'text-slate-900'
              }`}>
                Practice Papers
              </h3>
              <p className={`text-lg leading-relaxed ${
                theme === 'dark' ? 'text-white/70' : 'text-slate-700'
              }`}>
                Access comprehensive test papers across multiple subjects
              </p>
            </div>

            <div className={`group rounded-3xl p-8 backdrop-blur-lg border transition-all duration-500 hover:scale-105 hover:-rotate-1 ${
              theme === 'dark'
                ? 'futuristic-card bg-white/5 border-cyan-500/30 hover:border-cyan-400/50'
                : 'bg-white/20 border-white/30 hover:bg-white/30 pro-card'
            }`}>
              <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-125 group-hover:-rotate-12 ${
                theme === 'dark'
                  ? 'bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/50'
                  : 'bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/30'
              }`}>
                {theme === 'dark' ? (
                  <div className="text-2xl">⚙️</div>
                ) : (
                  <Target className="h-8 w-8 text-white" />
                )}
              </div>
              <h3 className={`text-2xl font-bold mb-4 transition-all duration-300 group-hover:scale-110 ${
                theme === 'dark'
                  ? 'bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent'
                  : 'text-slate-900'
              }`}>
                Interactive Quizzes
              </h3>
              <p className={`text-lg leading-relaxed ${
                theme === 'dark' ? 'text-white/70' : 'text-slate-700'
              }`}>
                Attempt tests in quiz format with instant feedback
              </p>
            </div>

            <div className={`group rounded-3xl p-8 backdrop-blur-lg border transition-all duration-500 hover:scale-105 hover:rotate-1 ${
              theme === 'dark'
                ? 'futuristic-card bg-white/5 border-green-500/30 hover:border-green-400/50'
                : 'bg-white/20 border-white/30 hover:bg-white/30 pro-card'
            }`}>
              <div className={`w-16 h-16 mx-auto mb-6 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-125 group-hover:rotate-12 ${
                theme === 'dark'
                  ? 'bg-gradient-to-br from-green-500 to-teal-600 shadow-lg shadow-green-500/50'
                  : 'bg-gradient-to-br from-green-500 to-teal-600 shadow-lg shadow-green-500/30'
              }`}>
                {theme === 'dark' ? (
                  <div className="text-2xl">📈</div>
                ) : (
                  <TrendingUp className="h-8 w-8 text-white" />
                )}
              </div>
              <h3 className={`text-2xl font-bold mb-4 transition-all duration-300 group-hover:scale-110 ${
                theme === 'dark'
                  ? 'bg-gradient-to-r from-green-400 to-teal-400 bg-clip-text text-transparent'
                  : 'text-slate-900'
              }`}>
                Progress Tracking
              </h3>
              <p className={`text-lg leading-relaxed ${
                theme === 'dark' ? 'text-white/70' : 'text-slate-700'
              }`}>
                Monitor your performance with detailed analytics
              </p>
            </div>
          </div>
        </div>
      </div>
      <Footer />
      
      {/* Verification Popup */}
      <VerificationPopup
        isOpen={showVerification}
        onClose={() => setShowVerification(false)}
        onSuccess={handleVerificationSuccess}
      />
    </div>
  );
};

export default Index;
