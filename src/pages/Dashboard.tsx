
import { useState, useEffect } from "react";
import { NotificationCenter } from "@/components/NotificationCenter";
import { ScienceBackground } from "@/components/ScienceBackground";
import { supabase } from "@/integrations/supabase/client";
import { InstituteCard } from "@/components/InstituteCard";
import { SubjectCard } from "@/components/SubjectCard";
import { StatsCard } from "@/components/StatsCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTheme } from "@/contexts/ThemeContext";
import {
  BookOpen,
  FileText,
  TrendingUp,
  Search,
  Filter,
  Bell,
  Settings,
  Target,
  Building2,
  ArrowLeft
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import AnimatedLogo from "@/components/AnimatedLogo";

interface Institute {
  id: string;
  name: string;
  short_name: string;
  logo_url?: string;
  description?: string;
  subject_count: number;
  test_count: number;
}

interface Subject {
  id: string;
  name: string;
  icon: string;
  test_count: number;
  institute_id: string;
}

interface TestPaper {
  id: string;
  title: string;
  type: string;
  date: string | null;
  has_view: boolean;
  has_download: boolean;
  has_attempt: boolean;
  pdf_url: string | null;
  subject_id: string;
  institute_id: string;
}

export default function Dashboard() {
  const { theme } = useTheme();
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [testPapers, setTestPapers] = useState<TestPaper[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [currentView, setCurrentView] = useState<'institutes' | 'subjects' | 'tests'>('institutes');
  const [selectedInstitute, setSelectedInstitute] = useState<Institute | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchData();
  }, []);

  // Listen for header bell presses
  useEffect(() => {
    const handler = () => setShowNotifications(true);
    window.addEventListener('open-notifications' as any, handler);
    return () => window.removeEventListener('open-notifications' as any, handler);
  }, []);

  const fetchData = async () => {
    try {
      // Load institutes, subjects and tests from Supabase
      const [instRes, subjectsRes, testPapersRes] = await Promise.all([
        supabase.from("institutes").select("*"),
        supabase.from("subjects").select("*").then(res => res).catch(err => ({ data: [], error: err })),
        supabase.from("test_papers").select("*").then(res => res).catch(err => ({ data: [], error: err }))
      ]);

      if (instRes.error) throw instRes.error;

      // Set subjects/tests even if tables are missing (graceful fallback)
      if (subjectsRes.error) {
        console.warn("Subjects table error:", subjectsRes.error);
        setSubjects([]);
      } else {
        setSubjects(subjectsRes.data || []);
      }
      if (testPapersRes.error) {
        console.warn("Test papers table error:", testPapersRes.error);
        setTestPapers([]);
      } else {
        setTestPapers(testPapersRes.data || []);
      }

      // Compute counts per institute
      const subjectsData = subjectsRes.data || [];
      const testsData = testPapersRes.data || [];
      const instWithCounts: Institute[] = (instRes.data || []).map((inst: any) => ({
        id: inst.id,
        name: inst.name,
        short_name: inst.short_name,
        logo_url: inst.logo_url || undefined,
        description: inst.description || undefined,
        subject_count: subjectsData.filter((s: any) => s.institute_id === inst.id).length,
        test_count: testsData.filter((t: any) => t.institute_id === inst.id).length,
      }));

      setInstitutes(instWithCounts);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({
        title: "Error",
        description: "Failed to load data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleViewSubjects = (instituteId: string) => {
    const institute = institutes.find(inst => inst.id === instituteId);
    setSelectedInstitute(institute || null);
    setCurrentView('subjects');
    setSearchQuery("");
  };

  const handleViewTests = (instituteId: string) => {
    const institute = institutes.find(inst => inst.id === instituteId);
    setSelectedInstitute(institute || null);
    setCurrentView('tests');
    setSearchQuery("");
  };

  const handleBackToInstitutes = () => {
    setCurrentView('institutes');
    setSelectedInstitute(null);
    setSearchQuery("");
  };

  const filteredSubjects = subjects.filter(subject => {
    const matchesSearch = !searchQuery || subject.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesInstitute = currentView !== 'subjects' || !selectedInstitute ? true : subject.institute_id === selectedInstitute.id;
    return matchesSearch && matchesInstitute;
  });

  const totalTests = testPapers.length;
  const availableAttempts = testPapers.filter(p => p.has_attempt).length;

  // Compute my progress (completed attempts / total tests)
  const [myCompleted, setMyCompleted] = useState(0);
  const [myProgressPercent, setMyProgressPercent] = useState(0);

  useEffect(() => {
    const loadMyProgress = async () => {
      try {
        const ls = localStorage.getItem('user');
        let user = ls ? JSON.parse(ls) : null;
        if (!user) return;
        if ((!user.id || user.id === 0) && user.telegram_id) {
          const { data: row } = await supabase.from('users').select('id').eq('telegram_id', user.telegram_id).maybeSingle();
          if (row) {
            user = { ...user, id: row.id };
            localStorage.setItem('user', JSON.stringify(user));
          }
        }
        const userId = user?.id;
        if (!userId) return;
        const { count } = await supabase
          .from('user_progress')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId);
        const completed = count || 0;
        setMyCompleted(completed);
        setMyProgressPercent(totalTests > 0 ? Math.round((completed / totalTests) * 100) : 0);
      } catch (e) {
        // ignore
      }
    };
    loadMyProgress();
  }, [totalTests]);

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-all duration-500 ${
        theme === 'dark'
          ? 'bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900'
          : 'bg-white'
      }`}>
        <ScienceBackground />
        <div className="text-center relative z-10">
          <div className={`text-4xl mb-4 animate-pulse ${
            theme === 'dark' ? 'text-white' : 'text-gray-600'
          }`}>📚</div>
          <div className={`text-xl ${
            theme === 'dark' ? 'text-white' : 'text-gray-700'
          }`}>
            {theme === 'dark' ? 'Initializing quantum learning matrix...' : 'Loading your learning dashboard...'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col transition-all duration-500 ${
      theme === 'dark'
        ? 'bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900'
        : 'bg-background'
    }`}>
      <ScienceBackground />
      <Header currentPage="/dashboard" />

      {/* Notification Center */}
      <NotificationCenter isOpen={showNotifications} onClose={() => setShowNotifications(false)} />

      <div className="container mx-auto px-4 py-8 space-y-8 flex-1 relative z-10">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard
            title="Total Subjects"
            value={subjects.length}
            description="Available for study"
            icon={BookOpen}
            variant="primary"
          />
          <StatsCard
            title="Total Tests"
            value={totalTests}
            description="Practice papers"
            icon={FileText}
            variant="success"
          />
          <StatsCard
            title="Available Tests"
            value={availableAttempts}
            description="Interactive quizzes"
            icon={Target}
            variant="primary"
          />
          <StatsCard
            title="My Progress"
            value={`${myProgressPercent}%`}
            description={`${myCompleted} completed`}
            icon={TrendingUp}
            variant="default"
          />
        </div>

        {/* Navigation Header */}
        {currentView !== 'institutes' && (
          <div className="flex items-center gap-4 mb-6">
            <Button
              onClick={handleBackToInstitutes}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Institutes
            </Button>
            {selectedInstitute && (
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                <span className="text-lg font-semibold">{selectedInstitute.name}</span>
                <span className="text-sm text-muted-foreground">({selectedInstitute.short_name})</span>
              </div>
            )}
          </div>
        )}

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input
                placeholder={currentView === 'institutes' ? "Search institutes..." :
                  currentView === 'subjects' ? "Search subjects..." : "Search tests..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4" />
              Filter
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowNotifications(true)}>
              <Bell className="h-4 w-4" />
              Notifications
            </Button>
          </div>
        </div>

        {/* Institutes View */}
        {currentView === 'institutes' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-3">
                <Building2 className="h-6 w-6 text-primary" />
                Institutes
              </h2>
              <Link to="/tests">
                <Button variant="gradient" size="sm">
                  <FileText className="h-4 w-4" />
                  View All Tests
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {institutes.map((institute) => (
                <InstituteCard
                  key={institute.id}
                  institute={institute}
                  onViewSubjects={handleViewSubjects}
                />
              ))}
            </div>
          </div>
        )}

        {/* Subjects View */}
        {currentView === 'subjects' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-3">
                <BookOpen className="h-6 w-6 text-primary" />
                Subjects
              </h2>
              <Link to="/tests">
                <Button variant="gradient" size="sm">
                  <FileText className="h-4 w-4" />
                  View All Tests
                </Button>
              </Link>
            </div>

            {filteredSubjects.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-muted-foreground mb-2">No subjects found</h3>
                <p className="text-muted-foreground">
                  {searchQuery ? "Try adjusting your search terms" : "Subjects will appear here when available"}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredSubjects.map((subject) => (
                  <SubjectCard
                    key={subject.id}
                    subject={subject}
                    onViewTests={(subjectId) => window.location.href = `/tests?subject=${subjectId}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tests View */}
        {currentView === 'tests' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold flex items-center gap-3">
                <FileText className="h-6 w-6 text-primary" />
                Tests
              </h2>
              <Link to="/tests">
                <Button variant="gradient" size="sm">
                  <FileText className="h-4 w-4" />
                  View All Tests
                </Button>
              </Link>
            </div>

            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-muted-foreground mb-2">Tests will appear here</h3>
              <p className="text-muted-foreground">
                Test papers will be displayed here when available
              </p>
            </div>
          </div>
        )}
      </div>

      <NotificationCenter
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
      />
      <Footer />
    </div>
  );
}
