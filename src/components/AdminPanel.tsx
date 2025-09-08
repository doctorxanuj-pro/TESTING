import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import "../styles/admin-animations.css";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  Edit,
  Trash2,
  Users,
  FileText,
  BookOpen,
  BarChart3,
  Lock,
  Unlock,
  Link2,
  Upload,
  Building2,
  Bell
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ThemeToggle } from "./ThemeToggle";
import { NotificationSystem } from "./NotificationSystem";
// Removed unused Link import - using Button for navigation instead
// Bell and Building2 already imported above
import { VALID_TEST_PAPER_TYPES, getValidTestPaperType } from "@/utils/validation";
import { urlShortenerService } from "@/services/urlShortener";
import QuizEditor from "./QuizEditor";
import TestQuizBuilder from "./TestQuizBuilder";
// Upload icon already imported above

declare global {
  interface SupabaseClient {
    rpc(fn: 'insert_test_paper', params: {
      p_title: string;
      p_type: string;
      p_subject_id: string;
      p_has_view: boolean;
      p_has_download: boolean;
      p_has_attempt: boolean;
      p_pdf_url: string | null;
    }): Promise<{ data: any; error: any }>;
  }
}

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
  institute_id?: string;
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
  institute_id?: string;
}

export const AdminPanel = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [testPapers, setTestPapers] = useState<TestPaper[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [userProgress, setUserProgress] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState({
    totalUsers: 0,
    activeUsers: 0,
    totalTests: 0,
    dailyTests: 0,
    totalVisits: 0,
    dailyVisits: 0
  });
  const [urlShortenerSettings, setUrlShortenerSettings] = useState<any>({
    download_shortener_enabled: false,
    test_shortener_enabled: false,
    shortener_provider: 'internal' as 'internal' | 'bitly' | 'tinyurl' | 'shortio' | 'rebrandly' | 'custom',
    api_key: '',
    api_url: '',
    custom_domain: ''
  });
  const [bypassIdsInput, setBypassIdsInput] = useState<string>("");
  const [shortUrlStats, setShortUrlStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newInstitute, setNewInstitute] = useState({
    name: "",
    short_name: "",
    description: "",
    logo_url: ""
  });
  const [newSubject, setNewSubject] = useState({ name: "", icon: "📚", institute_id: "" });
  const [newTestPaper, setNewTestPaper] = useState({
    title: "",
    type: "practice",
    subject_id: "",
    institute_id: "",
    has_view: true,
    has_download: true,
    has_attempt: true,
    pdf_url: "",
    total_time: 60,
    total_marks: 100,
    negative_marking: 0.25,
  });
  const [showNotifications, setShowNotifications] = useState(false);
  const { toast } = useToast();

  const ADMIN_PASSWORD = "ANUJPRO";

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const handleLogin = () => {
    if (password === ADMIN_PASSWORD) {
      setIsAuthenticated(true);
      toast({
        title: "Access Granted",
        description: "Welcome to the admin panel!",
      });
    } else {
      toast({
        title: "Access Denied",
        description: "Incorrect password. Please try again.",
        variant: "destructive",
      });
    }
  };

  const fetchData = async () => {
    try {
      // Institutes will be loaded from Supabase below after fetching subjects and tests

      // Fetch data with proper error handling for missing tables
      const [subjectsRes, testPapersRes] = await Promise.all([
        supabase.from("subjects").select("*").then(res => res).catch(err => ({ data: [], error: err })),
        supabase.from("test_papers").select("*").then(res => res).catch(err => ({ data: [], error: err }))
      ]);

      // Handle subjects
      if (subjectsRes.error) {
        console.warn("Subjects table error:", subjectsRes.error);
        setSubjects([]);
      } else {
        setSubjects(subjectsRes.data || []);
      }

      // Handle test papers
      if (testPapersRes.error) {
        console.warn("Test papers table error:", testPapersRes.error);
        setTestPapers([]);
      } else {
        setTestPapers(testPapersRes.data || []);
      }

      // Load institutes from Supabase and compute counts based on subjects/tests
      try {
        const instRes = await supabase.from("institutes").select("*");
        if (instRes.error) {
          console.warn("Institutes table error:", instRes.error);
          setInstitutes([]);
        } else {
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
        }
      } catch (e) {
        console.warn("Failed to load institutes:", e);
        setInstitutes([]);
      }

      // Try to fetch users data, but don't fail if table doesn't exist
      let usersRes = { data: [] };
      let userProgressRes = { data: [] };
      
      try {
        usersRes = await supabase.from("users").select("*");
        userProgressRes = await supabase.from("user_progress").select("*");
        
        setUsers(usersRes.data || []);
        setUserProgress(userProgressRes.data || []);
      } catch (error) {
        console.warn("User tables not found, using mock data:", error);
        // Use mock data for demonstration
        const mockUsers = [
          {
            id: "1",
            name: "Demo User",
            class: "12th",
            exam: "JEE",
            level: 5,
            xp: 1250,
            created_at: new Date().toISOString()
          }
        ];
        const mockProgress = [
          {
            id: "1",
            user_id: "1",
            test_paper_id: "test-1",
            score: 85,
            completed_at: new Date().toISOString()
          }
        ];
        
        setUsers(mockUsers);
        setUserProgress(mockProgress);
        
        // Set mock data for analytics calculation
        usersRes = { data: mockUsers };
        userProgressRes = { data: mockProgress };
      }

      // Calculate analytics
      const today = new Date().toISOString().split('T')[0];
      const dailyTests = userProgressRes.data?.filter(progress => 
        progress.completed_at?.startsWith(today)
      ).length || 0;
      
      const activeUsers = usersRes.data?.filter(user => {
        const lastActivity = userProgressRes.data?.find(progress => progress.user_id === user.id);
        return lastActivity && new Date(lastActivity.completed_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      }).length || 0;

      setAnalytics({
        totalUsers: usersRes.data?.length || 0,
        activeUsers,
        totalTests: userProgressRes.data?.length || 0,
        dailyTests,
        totalVisits: usersRes.data?.length * 3 || 0, // Mock data
        dailyVisits: Math.floor((usersRes.data?.length || 0) * 0.1) // Mock data
      });

      // Load URL shortener settings and stats with error handling
      try {
        const settings = urlShortenerService.getSettings();
        setUrlShortenerSettings(settings);
        // Prefill bypass list textarea
        const bypass = (settings as any).bypass_telegram_ids as number[] | undefined;
        setBypassIdsInput(Array.isArray(bypass) ? bypass.join("\n") : "");
        
        const stats = await urlShortenerService.getShortUrlStats();
        setShortUrlStats(stats);
      } catch (error) {
        console.warn("URL shortener tables not found:", error);
        // Use default settings
        setUrlShortenerSettings({
          download_shortener_enabled: false,
          test_shortener_enabled: false,
          shortener_provider: 'internal',
          api_key: '',
          api_url: '',
          custom_domain: ''
        });
        setShortUrlStats([]);
      }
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

  const handleAddInstitute = async () => {
    if (!newInstitute.name.trim() || !newInstitute.short_name.trim()) {
      toast({
        title: "Error",
        description: "Institute name and short name are required.",
        variant: "destructive",
      });
      return;
    }

    try {
      const payload = {
        name: newInstitute.name.trim(),
        short_name: newInstitute.short_name.trim(),
        description: newInstitute.description.trim() || null,
        logo_url: newInstitute.logo_url.trim() || null,
      };

      const { error } = await supabase.from("institutes").insert([payload]);
      if (error) throw error;

      toast({
        title: "Success",
        description: "Institute added successfully!",
      });

      setNewInstitute({ name: "", short_name: "", description: "", logo_url: "" });
      await fetchData();
    } catch (error: any) {
      console.error("Error adding institute:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to add institute. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAddSubject = async () => {
    if (!newSubject.name.trim()) {
      toast({
        title: "Error",
        description: "Subject name is required.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("subjects")
        .insert([{
          name: newSubject.name.trim(),
          icon: newSubject.icon,
          test_count: 0,
          institute_id: newSubject.institute_id || null
        }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Subject added successfully!",
      });

      setNewSubject({ name: "", icon: "📚", institute_id: "" });
      fetchData();
    } catch (error) {
      console.error("Error adding subject:", error);
      toast({
        title: "Error",
        description: "Failed to add subject. Please try again.",
        variant: "destructive",
      });
    }
  };

  // TEMPORARY TEST FUNCTION - Remove after database fix
  const testInsertWithoutConstraints = async () => {
    try {
      // Get a random valid type using the validation utility
      const randomType = VALID_TEST_PAPER_TYPES[Math.floor(Math.random() * VALID_TEST_PAPER_TYPES.length)];
      
      const testData = {
        title: "Test Paper - " + Date.now(),
        type: randomType, // Use a random valid type
        subject_id: subjects[0]?.id || "",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: null
      };

      console.log("Testing insert with data:", testData);

      // Try direct SQL insert to bypass constraints
      const { error: rpcError } = await supabase
        .rpc('insert_test_paper', {
          p_title: testData.title,
          p_type: testData.type,
          p_subject_id: testData.subject_id,
          p_has_view: testData.has_view,
          p_has_download: testData.has_download,
          p_has_attempt: testData.has_attempt,
          p_pdf_url: testData.pdf_url
        } as any);

      if (rpcError) {
        console.error("RPC error:", rpcError);

        // Fallback to direct insert
        const { error: directError } = await supabase
          .from("test_papers")
          .insert([testData])
          .select();

        if (directError) {
          throw directError;
        }
      }

      toast({
        title: "Test Success",
        description: "Test paper inserted successfully!",
      });

      fetchData();
    } catch (error: any) {
      console.error("Test insert failed:", error);
      toast({
        title: "Test Failed",
        description: `Error: ${error.message}`,
        variant: "destructive",
      });
    }
  };

  const handleAddTestPaper = async () => {
    if (!newTestPaper.title.trim() || !newTestPaper.subject_id) {
      toast({
        title: "Error",
        description: "Title and subject are required.",
        variant: "destructive",
      });
      return;
    }

    // Validate type value using the validation utility
    const validatedType = getValidTestPaperType(newTestPaper.type);

    try {
      // Create data object with proper validation
      const testPaperData = {
        title: newTestPaper.title.trim(),
        type: validatedType, // Use validated type value
        subject_id: newTestPaper.subject_id,
        has_view: newTestPaper.has_view,
        has_download: newTestPaper.has_download,
        has_attempt: newTestPaper.has_attempt,
        pdf_url: newTestPaper.pdf_url.trim() || null,
        institute_id: newTestPaper.institute_id || null,
        total_time: newTestPaper.total_time,
        total_marks: newTestPaper.total_marks,
        negative_marking: newTestPaper.negative_marking,
      };

      console.log("Sending test paper data:", testPaperData);

      // Try using the RPC function first which handles constraint validation
      const { error: rpcError } = await supabase
        .rpc('insert_test_paper', {
          p_title: testPaperData.title,
          p_type: testPaperData.type,
          p_subject_id: testPaperData.subject_id,
          p_has_view: testPaperData.has_view,
          p_has_download: testPaperData.has_download,
          p_has_attempt: testPaperData.has_attempt,
          p_pdf_url: testPaperData.pdf_url
        });

      // If RPC fails, try direct insert
      if (rpcError) {
        console.warn("RPC insert failed, trying direct insert:", rpcError);
        
        const { error } = await supabase
          .from("test_papers")
          .insert([testPaperData])
          .select();

        if (error) {
          throw error;
        }
      }

      // Update test count for the subject
      const { error: updateError } = await supabase
        .from("subjects")
        .update({ test_count: testPapers.filter(tp => tp.subject_id === newTestPaper.subject_id).length + 1 })
        .eq("id", newTestPaper.subject_id);

      if (updateError) {
        console.warn("Failed to update subject test count:", updateError);
      }
      toast({
        title: "Success",
        description: "Test paper added successfully!",
      });

      setNewTestPaper({
        title: "",
        type: "practice",
        subject_id: "",
        institute_id: "",
        has_view: true,
        has_download: true,
        has_attempt: true,
        pdf_url: "",
        total_time: 60,
        total_marks: 100,
        negative_marking: 0.25,
      });
      fetchData();
    } catch (error: any) {
      console.error("Error adding test paper:", error);


      toast({
        title: "Error",
        description: error.message || "Failed to add test paper. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteInstitute = async (id: string) => {
    try {
      // Check if institute has subjects or tests
      const hasSubjects = subjects.some(s => s.institute_id === id);
      const hasTests = testPapers.some(t => t.institute_id === id);

      if (hasSubjects || hasTests) {
        toast({
          title: "Cannot Delete",
          description: "Institute has subjects or tests. Delete them first.",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase
        .from("institutes")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Institute deleted successfully!",
      });
      await fetchData();
    } catch (error) {
      console.error("Error deleting institute:", error);
      toast({
        title: "Error",
        description: "Failed to delete institute. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteSubject = async (id: string) => {
    try {
      const { error } = await supabase
        .from("subjects")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Subject deleted successfully!",
      });
      fetchData();
    } catch (error) {
      console.error("Error deleting subject:", error);
      toast({
        title: "Error",
        description: "Failed to delete subject. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteTestPaper = async (id: string) => {
    try {
      const { error } = await supabase
        .from("test_papers")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Test paper deleted successfully!",
      });
      fetchData();
    } catch (error) {
      console.error("Error deleting test paper:", error);
      toast({
        title: "Error",
        description: "Failed to delete test paper. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleUpdateUrlShortenerSettings = async () => {
    try {
      const success = await urlShortenerService.updateSettings(urlShortenerSettings);
      
      if (success) {
        toast({
          title: "Success",
          description: "URL shortener settings updated successfully!",
        });
      } else {
        throw new Error("Failed to update settings");
      }
    } catch (error) {
      console.error("Error updating URL shortener settings:", error);
      toast({
        title: "Error",
        description: "Failed to update URL shortener settings. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleSaveBypassIds = async () => {
    try {
      // Parse input to number array (accepts commas, spaces, newlines)
      const ids = Array.from(new Set(
        (bypassIdsInput || "")
          .split(/[^0-9]+/)
          .map(s => s.trim())
          .filter(Boolean)
          .map(s => Number(s))
          .filter(n => Number.isFinite(n))
      ));

      const ok = await urlShortenerService.updateSettings({ bypass_telegram_ids: ids });
      if (!ok) throw new Error("Update failed");

      await urlShortenerService.refreshSettings();
      const refreshed = urlShortenerService.getSettings();
      const updated = (refreshed as any).bypass_telegram_ids as number[] | undefined;
      setBypassIdsInput(Array.isArray(updated) ? updated.join("\n") : "");
      setUrlShortenerSettings(refreshed as any);

      toast({ title: "Saved", description: `Bypass list updated (${ids.length} ID${ids.length === 1 ? '' : 's'})` });
    } catch (e) {
      console.error(e);
      toast({ title: "Error", description: "Could not save bypass IDs.", variant: "destructive" });
    }
  };

  // Ultra Modern Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center">
        {/* Animated Science Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
          {/* DNA Helix Animation */}
          <div className="absolute top-10 left-10 w-32 h-32 opacity-20">
            <div className="animate-spin-slow">
              <div className="text-6xl">🧬</div>
            </div>
          </div>
          <div className="absolute top-20 right-20 w-24 h-24 opacity-15">
            <div className="animate-bounce">
              <div className="text-4xl">⚛️</div>
            </div>
          </div>
          <div className="absolute bottom-20 left-20 w-28 h-28 opacity-25">
            <div className="animate-pulse">
              <div className="text-5xl">🔬</div>
            </div>
          </div>
          <div className="absolute bottom-10 right-10 w-20 h-20 opacity-20">
            <div className="animate-spin-slow">
              <div className="text-3xl">🌌</div>
            </div>
          </div>
          
          {/* Floating Particles */}
          <div className="absolute inset-0">
            {[...Array(20)].map((_, i) => (
              <div 
                key={i}
                className={`absolute w-2 h-2 bg-white rounded-full opacity-30 animate-float-${i % 3}`}
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 2}s`
                }}
              />
            ))}
          </div>
        </div>
        
        {/* Glassmorphism Login Card */}
        <Card className="w-full max-w-md backdrop-blur-xl bg-white/10 border-white/20 shadow-2xl relative z-10">
          <CardHeader className="text-center pb-8">
            <div className="relative mb-6">
              <div className="text-6xl mb-4 relative">
                <div className="absolute inset-0 blur-lg animate-pulse text-blue-400">🔐</div>
                <div className="relative animate-bounce-slow text-white">🔐</div>
              </div>
              <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-20 h-20 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full opacity-50 blur-xl animate-pulse"></div>
            </div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
              TESTER Admin Portal
            </CardTitle>
            <p className="text-white/70 text-lg">Enter the quantum realm of administration</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="relative">
              <Label htmlFor="admin-password" className="text-white/80 text-sm font-medium">Access Code</Label>
              <div className="relative mt-2">
                <Input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter quantum password"
                  onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                  className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 text-lg focus:border-blue-400 focus:ring-2 focus:ring-blue-400/50 transition-all duration-300"
                />
                <div className="absolute inset-0 rounded-md bg-gradient-to-r from-blue-400/20 to-purple-400/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
              </div>
            </div>
            
            <Button 
              onClick={handleLogin} 
              className="w-full h-14 text-lg font-semibold relative overflow-hidden group bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 hover:from-blue-600 hover:via-purple-600 hover:to-pink-600 border-0 transition-all duration-300 transform hover:scale-105"
              size="lg"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-300"></div>
              <div className="relative flex items-center justify-center space-x-3">
                <Unlock className="h-5 w-5 group-hover:animate-pulse" />
                <span>Access Control Center</span>
              </div>
              <div className="absolute inset-0 bg-white/20 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></div>
            </Button>
            
            <div className="text-center">
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-white/60 hover:text-white hover:bg-white/10 backdrop-blur-sm border border-white/20 transition-all duration-300"
                onClick={() => window.location.href = '/'}
              >
                <span className="mr-2">←</span> Return to Portal
              </Button>
            </div>
          </CardContent>
        </Card>
        
        {/* Ambient Glow Effects */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-48 h-48 bg-purple-500/30 rounded-full blur-3xl animate-pulse animation-delay-1000"></div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen relative overflow-hidden flex items-center justify-center">
        {/* Dynamic Science Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
          {/* Rotating Science Elements */}
          <div className="absolute top-1/4 left-1/4 w-40 h-40 opacity-30">
            <div className="animate-spin text-8xl text-blue-400">⚙️</div>
          </div>
          <div className="absolute top-1/3 right-1/3 w-32 h-32 opacity-25">
            <div className="animate-spin-reverse text-6xl text-purple-400">🧬</div>
          </div>
          <div className="absolute bottom-1/3 left-1/3 w-36 h-36 opacity-20">
            <div className="animate-pulse text-7xl text-green-400">⚛️</div>
          </div>
          
          {/* Orbital Rings */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="relative">
              <div className="w-64 h-64 border-2 border-blue-400/30 rounded-full animate-spin"></div>
              <div className="absolute inset-4 border border-purple-400/20 rounded-full animate-spin-reverse"></div>
              <div className="absolute inset-8 border border-pink-400/15 rounded-full animate-spin"></div>
            </div>
          </div>
        </div>
        
        {/* Central Loading Card */}
        <div className="relative z-10 text-center backdrop-blur-xl bg-white/5 p-12 rounded-3xl border border-white/10 shadow-2xl">
          <div className="relative mb-8">
            <div className="text-8xl mb-6 relative">
              <div className="absolute inset-0 blur-2xl animate-pulse text-blue-400">🔬</div>
              <div className="relative animate-bounce text-white">🔬</div>
            </div>
            <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-32 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full opacity-40 blur-2xl animate-pulse"></div>
          </div>
          
          <h2 className="text-3xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">
            Initializing Quantum Systems
          </h2>
          
          <div className="flex items-center justify-center space-x-2 mb-6">
            <div className="w-3 h-3 bg-blue-400 rounded-full animate-bounce animation-delay-0"></div>
            <div className="w-3 h-3 bg-purple-400 rounded-full animate-bounce animation-delay-150"></div>
            <div className="w-3 h-3 bg-pink-400 rounded-full animate-bounce animation-delay-300"></div>
          </div>
          
          <p className="text-white/60 text-lg">Preparing molecular interface...</p>
          
          {/* Progress Bar */}
          <div className="mt-6 w-64 h-2 bg-white/10 rounded-full overflow-hidden mx-auto">
            <div className="h-full bg-gradient-to-r from-blue-400 to-purple-400 rounded-full animate-pulse"></div>
          </div>
        </div>
        
        {/* Additional Glow Effects */}
        <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-1/3 left-1/2 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/3 right-1/2 w-80 h-80 bg-purple-500/15 rounded-full blur-3xl animate-pulse animation-delay-1000"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Ultra Modern Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-950 via-indigo-950 to-purple-950">
        {/* Animated Background Elements */}
        <div className="absolute top-10 left-10 w-20 h-20 opacity-10">
          <div className="animate-spin-slow text-4xl text-blue-400">🧬</div>
        </div>
        <div className="absolute top-1/4 right-20 w-16 h-16 opacity-15">
          <div className="animate-pulse text-3xl text-purple-400">⚛️</div>
        </div>
        <div className="absolute bottom-1/3 left-1/4 w-24 h-24 opacity-10">
          <div className="animate-bounce-slow text-5xl text-green-400">🔬</div>
        </div>
        <div className="absolute bottom-20 right-1/3 w-18 h-18 opacity-12">
          <div className="animate-spin text-3xl text-pink-400">🌌</div>
        </div>
        
        {/* Grid Pattern Overlay */}
        <div className="absolute inset-0 bg-grid-white/[0.02] bg-[size:60px_60px]" />
        
        {/* Radial Gradient Overlays */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl animate-pulse animation-delay-1000" />
      </div>
      
      {/* Header */}
      <div className="relative z-10 backdrop-blur-xl bg-white/5 border-b border-white/10 shadow-2xl">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <div className="relative">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <div className="text-2xl">🔬</div>
                </div>
                <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl blur-xl opacity-50 animate-pulse"></div>
              </div>
              <div>
                <h1 className="text-4xl font-black bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2">
                  TESTER Command Center
                </h1>
                <p className="text-white/70 text-lg font-medium">Molecular-level platform management</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <Button
                onClick={() => setShowNotifications(true)}
                className="relative bg-white/10 backdrop-blur-sm border-white/20 text-white hover:bg-white/20 transition-all duration-300 group"
                size="lg"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-lg opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-300"></div>
                <Bell className="h-5 w-5 mr-2 group-hover:animate-pulse" />
                <span className="relative">Neural Alerts</span>
              </Button>
              
              <ThemeToggle />
              
              <Button
                onClick={() => setIsAuthenticated(false)}
                className="bg-red-500/20 backdrop-blur-sm border-red-400/30 text-red-200 hover:bg-red-500/30 transition-all duration-300 group"
                size="lg"
              >
                <div className="absolute inset-0 bg-red-400/20 rounded-lg opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-300"></div>
                <Lock className="h-5 w-5 mr-2" />
                <span className="relative">Quantum Lock</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto p-6">
        <Tabs defaultValue="institutes" className="space-y-8">
          <div className="backdrop-blur-xl bg-white/5 p-6 rounded-3xl border border-white/10 shadow-2xl">
            <TabsList className="grid w-full grid-cols-8 bg-white/5 backdrop-blur-sm border border-white/10 p-2 rounded-2xl">
              <TabsTrigger 
                value="institutes" 
                className="relative flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500/40 data-[state=active]:to-purple-500/40 data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-white/10 text-white/70 hover:text-white border-0 focus:ring-2 focus:ring-blue-400/50"
              >
                <Building2 className="h-4 w-4" />
                <span className="hidden sm:inline">Institutes</span>
              </TabsTrigger>
              <TabsTrigger 
                value="subjects" 
                className="relative flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-green-500/40 data-[state=active]:to-blue-500/40 data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-white/10 text-white/70 hover:text-white border-0 focus:ring-2 focus:ring-green-400/50"
              >
                <BookOpen className="h-4 w-4" />
                <span className="hidden sm:inline">Subjects</span>
              </TabsTrigger>
              <TabsTrigger 
                value="tests" 
                className="relative flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-500/40 data-[state=active]:to-pink-500/40 data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-white/10 text-white/70 hover:text-white border-0 focus:ring-2 focus:ring-purple-400/50"
              >
                <FileText className="h-4 w-4" />
                <span className="hidden sm:inline">Test Papers</span>
              </TabsTrigger>
              <TabsTrigger 
                value="users" 
                className="relative flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-orange-500/40 data-[state=active]:to-red-500/40 data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-white/10 text-white/70 hover:text-white border-0 focus:ring-2 focus:ring-orange-400/50"
              >
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Users</span>
              </TabsTrigger>
              <TabsTrigger 
                value="analytics" 
                className="relative flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-cyan-500/40 data-[state=active]:to-blue-500/40 data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-white/10 text-white/70 hover:text-white border-0 focus:ring-2 focus:ring-cyan-400/50"
              >
                <BarChart3 className="h-4 w-4" />
                <span className="hidden sm:inline">Analytics</span>
              </TabsTrigger>
              <TabsTrigger 
                value="url-shortener" 
                className="relative flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-indigo-500/40 data-[state=active]:to-purple-500/40 data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-white/10 text-white/70 hover:text-white border-0 focus:ring-2 focus:ring-indigo-400/50"
              >
                <Link2 className="h-4 w-4" />
                <span className="hidden sm:inline">URL Shortener</span>
              </TabsTrigger>
              <TabsTrigger 
                value="test-quiz" 
                className="relative flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-emerald-500/40 data-[state=active]:to-teal-500/40 data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-white/10 text-white/70 hover:text-white border-0 focus:ring-2 focus:ring-emerald-400/50"
              >
                <Upload className="h-4 w-4" />
                <span className="hidden sm:inline">Test Quiz</span>
              </TabsTrigger>
              <TabsTrigger 
                value="quiz-editor" 
                className="relative flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-xl transition-all duration-300 data-[state=active]:bg-gradient-to-r data-[state=active]:from-fuchsia-500/40 data-[state=active]:to-purple-500/40 data-[state=active]:text-white data-[state=active]:shadow-lg hover:bg-white/10 text-white/70 hover:text-white border-0 focus:ring-2 focus:ring-fuchsia-400/50"
              >
                <Edit className="h-4 w-4" />
                <span className="hidden sm:inline">Quiz Editor</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Institutes Management */}
          <TabsContent value="institutes" className="space-y-8">
            <div className="card-ultra rounded-3xl p-8 hover-lift">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-hologram flex items-center gap-3 mb-2">
                  <div className="relative">
                    <Plus className="h-6 w-6 text-blue-400 animate-pulse" />
                    <div className="absolute inset-0 blur-lg animate-pulse text-blue-400"><Plus className="h-6 w-6" /></div>
                  </div>
                  Institute Quantum Lab
                </h2>
                <p className="text-white/60">Create new educational dimensions</p>
              </div>
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="group">
                    <Label htmlFor="institute-name" className="text-white/80 text-sm font-medium mb-2 block">
                      🏢 Institute Name
                    </Label>
                    <div className="relative">
                      <Input
                        id="institute-name"
                        value={newInstitute.name}
                        onChange={(e) => setNewInstitute(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g., Physics Wallah"
                        className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/50 transition-all duration-300 group-hover:bg-white/10"
                      />
                      <div className="absolute inset-0 rounded-md bg-gradient-to-r from-blue-400/10 to-purple-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                    </div>
                  </div>
                  <div className="group">
                    <Label htmlFor="institute-short" className="text-white/80 text-sm font-medium mb-2 block">
                      ⚡ Short Name
                    </Label>
                    <div className="relative">
                      <Input
                        id="institute-short"
                        value={newInstitute.short_name}
                        onChange={(e) => setNewInstitute(prev => ({ ...prev, short_name: e.target.value }))}
                        placeholder="e.g., PW"
                        className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 transition-all duration-300 group-hover:bg-white/10"
                      />
                      <div className="absolute inset-0 rounded-md bg-gradient-to-r from-purple-400/10 to-pink-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                    </div>
                  </div>
                  <div className="group">
                    <Label htmlFor="institute-desc" className="text-white/80 text-sm font-medium mb-2 block">
                      📝 Description
                    </Label>
                    <div className="relative">
                      <Input
                        id="institute-desc"
                        value={newInstitute.description}
                        onChange={(e) => setNewInstitute(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Brief description of the institute"
                        className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-green-400 focus:ring-2 focus:ring-green-400/50 transition-all duration-300 group-hover:bg-white/10"
                      />
                      <div className="absolute inset-0 rounded-md bg-gradient-to-r from-green-400/10 to-teal-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                    </div>
                  </div>
                  <div className="group">
                    <Label htmlFor="institute-logo" className="text-white/80 text-sm font-medium mb-2 block">
                      🖼️ Logo URL
                    </Label>
                    <div className="relative">
                      <Input
                        id="institute-logo"
                        value={newInstitute.logo_url}
                        onChange={(e) => setNewInstitute(prev => ({ ...prev, logo_url: e.target.value }))}
                        placeholder="https://example.com/logo.png"
                        className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-pink-400 focus:ring-2 focus:ring-pink-400/50 transition-all duration-300 group-hover:bg-white/10"
                      />
                      <div className="absolute inset-0 rounded-md bg-gradient-to-r from-pink-400/10 to-purple-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-center mt-8">
                  <Button 
                    onClick={handleAddInstitute} 
                    className="btn-quantum px-8 py-4 text-lg font-semibold rounded-2xl hover-glow transform hover:scale-105 transition-all duration-300 group"
                    size="lg"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Plus className="h-5 w-5 group-hover:animate-spin" />
                        <div className="absolute inset-0 blur-sm animate-pulse"><Plus className="h-5 w-5" /></div>
                      </div>
                      <span className="relative">Create Institute Portal</span>
                    </div>
                  </Button>
                </div>
              </div>
            </div>

            <div className="card-ultra rounded-3xl p-8 hover-lift">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-hologram flex items-center gap-3 mb-2">
                  <div className="text-3xl animate-pulse">🏢</div>
                  Institute Matrix
                </h2>
                <p className="text-white/60">Active educational dimensions</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {institutes.map((institute, index) => (
                  <div key={institute.id} className="group relative">
                    <div className="card-ultra rounded-2xl p-6 hover-lift transition-all duration-300">
                      {/* Glow Effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-purple-400/20 rounded-2xl opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-300"></div>
                      
                      <div className="relative z-10">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-4">
                            {/* Enhanced Logo */}
                            <div className="relative">
                              <div className="w-14 h-14 bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-lg group-hover:animate-pulse">
                                {institute.logo_url ? (
                                  <img src={institute.logo_url} alt={institute.name} className="w-10 h-10 rounded-xl" />
                                ) : (
                                  institute.short_name.charAt(0)
                                )}
                              </div>
                              <div className="absolute inset-0 bg-gradient-to-br from-blue-400 to-purple-500 rounded-2xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300"></div>
                            </div>
                            
                            <div>
                              <h3 className="text-white font-bold text-lg group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-blue-400 group-hover:to-purple-400 group-hover:bg-clip-text transition-all duration-300">
                                {institute.name}
                              </h3>
                              <p className="text-white/60 text-sm font-medium">
                                <span className="text-blue-400">{institute.short_name}</span>
                                <span className="mx-2">•</span>
                                <span className="text-green-400">{institute.subject_count}</span> subjects
                                <span className="mx-2">•</span>
                                <span className="text-purple-400">{institute.test_count}</span> tests
                              </p>
                            </div>
                          </div>
                          
                          {/* Enhanced Delete Button */}
                          <Button
                            onClick={() => handleDeleteInstitute(institute.id)}
                            className="bg-red-500/20 backdrop-blur-sm border-red-400/30 text-red-300 hover:bg-red-500/30 hover:text-red-100 transition-all duration-300 group/delete relative overflow-hidden"
                            size="sm"
                          >
                            <div className="absolute inset-0 bg-red-400/20 opacity-0 group-hover/delete:opacity-100 blur-xl transition-opacity duration-300"></div>
                            <Trash2 className="h-4 w-4 relative z-10 group-hover/delete:animate-bounce" />
                          </Button>
                        </div>
                        
                        {/* Institute Description */}
                        {institute.description && (
                          <p className="text-white/70 text-sm leading-relaxed">
                            {institute.description}
                          </p>
                        )}
                        
                        {/* Status Indicator */}
                        <div className="mt-4 flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                            <span className="text-green-400 text-xs font-medium">Active Portal</span>
                          </div>
                          <div className="text-white/40 text-xs">
                            ID: {institute.id.slice(-8)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Subjects Management */}
          <TabsContent value="subjects" className="space-y-8">
            <div className="card-ultra rounded-3xl p-8 hover-lift">
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-hologram flex items-center gap-4 mb-3">
                  <div className="text-4xl animate-spin" style={{ animationDuration: '3s' }}>🔬</div>
                  Subject Laboratory
                </h2>
                <p className="text-white/70 text-lg">Engineer new knowledge domains</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
                <div className="group">
                  <Label htmlFor="subject-name" className="text-white/80 text-sm font-medium mb-2 block">
                    📚 Subject Name
                  </Label>
                  <div className="relative">
                    <Input
                      id="subject-name"
                      value={newSubject.name}
                      onChange={(e) => setNewSubject(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g., Mathematics"
                      className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/50 transition-all duration-300 group-hover:bg-white/10"
                    />
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-blue-400/10 to-cyan-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                </div>
                
                <div className="group">
                  <Label htmlFor="subject-icon" className="text-white/80 text-sm font-medium mb-2 block">
                    ✨ Icon (Emoji)
                  </Label>
                  <div className="relative">
                    <Input
                      id="subject-icon"
                      value={newSubject.icon}
                      onChange={(e) => setNewSubject(prev => ({ ...prev, icon: e.target.value }))}
                      placeholder="📚"
                      className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-yellow-400 focus:ring-2 focus:ring-yellow-400/50 transition-all duration-300 group-hover:bg-white/10"
                    />
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-yellow-400/10 to-orange-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                </div>
                
                <div className="group">
                  <Label htmlFor="subject-institute" className="text-white/80 text-sm font-medium mb-2 block">
                    🏢 Institute
                  </Label>
                  <div className="relative">
                    <select
                      id="subject-institute"
                      value={newSubject.institute_id}
                      onChange={(e) => setNewSubject(prev => ({ ...prev, institute_id: e.target.value }))}
                      className="bg-white/5 border-white/20 text-white backdrop-blur-sm h-12 rounded-md px-3 py-2 text-sm w-full focus:border-green-400 focus:ring-2 focus:ring-green-400/50 transition-all duration-300 group-hover:bg-white/10"
                    >
                      <option value="" className="bg-gray-900 text-white">Select Institute</option>
                      {institutes.map((institute) => (
                        <option key={institute.id} value={institute.id} className="bg-gray-900 text-white">
                          {institute.short_name} - {institute.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-green-400/10 to-teal-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                </div>
                
                <div className="flex items-end">
                  <Button 
                    onClick={handleAddSubject} 
                    className="btn-quantum w-full px-6 py-3 text-md font-semibold rounded-xl hover-glow transform hover:scale-105 transition-all duration-300 group h-12"
                  >
                    <div className="flex items-center justify-center space-x-2">
                      <div className="relative">
                        <Plus className="h-4 w-4 group-hover:animate-spin" />
                        <div className="absolute inset-0 blur-sm animate-pulse"><Plus className="h-4 w-4" /></div>
                      </div>
                      <span className="relative">Deploy Subject</span>
                    </div>
                  </Button>
                </div>
              </div>
            </div>

            <div className="card-ultra rounded-3xl p-8 hover-lift">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-hologram flex items-center gap-3 mb-2">
                  <div className="text-3xl animate-pulse">🗺️</div>
                  Knowledge Matrix
                </h2>
                <p className="text-white/60">Active subject dimensions</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {subjects.map((subject, index) => (
                  <div key={subject.id} className="group relative">
                    <div className="card-ultra rounded-2xl p-6 hover-lift transition-all duration-300">
                      {/* Glow Effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-cyan-400/20 to-blue-400/20 rounded-2xl opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-300"></div>
                      
                      <div className="relative z-10">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-4">
                            {/* Enhanced Subject Icon */}
                            <div className="relative">
                              <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 via-blue-500 to-purple-500 rounded-2xl flex items-center justify-center text-white text-2xl shadow-lg group-hover:animate-pulse">
                                {subject.icon || '📚'}
                              </div>
                              <div className="absolute inset-0 bg-gradient-to-br from-cyan-400 to-blue-500 rounded-2xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300"></div>
                            </div>
                            
                            <div>
                              <h3 className="text-white font-bold text-lg group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-cyan-400 group-hover:to-blue-400 group-hover:bg-clip-text transition-all duration-300">
                                {subject.name}
                              </h3>
                              <p className="text-white/60 text-sm font-medium">
                                <span className="text-cyan-400">{subject.test_count}</span> active tests
                                <span className="mx-2">•</span>
                                <span className="text-green-400">Live</span>
                              </p>
                            </div>
                          </div>
                          
                          {/* Enhanced Delete Button */}
                          <Button
                            onClick={() => handleDeleteSubject(subject.id)}
                            className="bg-red-500/20 backdrop-blur-sm border-red-400/30 text-red-300 hover:bg-red-500/30 hover:text-red-100 transition-all duration-300 group/delete relative overflow-hidden"
                            size="sm"
                          >
                            <div className="absolute inset-0 bg-red-400/20 opacity-0 group-hover/delete:opacity-100 blur-xl transition-opacity duration-300"></div>
                            <Trash2 className="h-4 w-4 relative z-10 group-hover/delete:animate-bounce" />
                          </Button>
                        </div>
                        
                        {/* Status Indicator */}
                        <div className="mt-4 flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
                            <span className="text-cyan-400 text-xs font-medium">Active Domain</span>
                          </div>
                          <div className="text-white/40 text-xs">
                            ID: {subject.id.slice(-8)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Test Quiz Builder */}
          <TabsContent value="test-quiz" className="space-y-8">
            <div className="card-ultra rounded-3xl p-8 hover-lift">
              <TestQuizBuilder />
            </div>
          </TabsContent>

          {/* Quiz Editor */}
          <TabsContent value="quiz-editor" className="space-y-8">
            <div className="card-ultra rounded-3xl p-8 hover-lift">
              <QuizEditor />
            </div>
          </TabsContent>

          {/* Test Papers Management */}
          <TabsContent value="tests" className="space-y-8">
            <div className="card-ultra rounded-3xl p-8 hover-lift">
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-hologram flex items-center gap-4 mb-3">
                  <div className="text-4xl animate-bounce" style={{ animationDuration: '2s' }}>📝</div>
                  Test Paper Forge
                </h2>
                <p className="text-white/70 text-lg">Craft digital assessment protocols</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <div className="group">
                  <Label htmlFor="test-title" className="text-white/80 text-sm font-medium mb-2 block">
                    🏆 Test Title
                  </Label>
                  <div className="relative">
                    <Input
                      id="test-title"
                      value={newTestPaper.title}
                      onChange={(e) => setNewTestPaper(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="e.g., Mathematics Mock Test 2024"
                      className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-amber-400 focus:ring-2 focus:ring-amber-400/50 transition-all duration-300 group-hover:bg-white/10"
                    />
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-amber-400/10 to-orange-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                </div>
                
                <div className="group">
                  <Label htmlFor="test-type" className="text-white/80 text-sm font-medium mb-2 block">
                    🏷️ Test Type
                  </Label>
                  <div className="relative">
                    <select
                      id="test-type"
                      value={newTestPaper.type}
                      onChange={(e) => setNewTestPaper(prev => ({ ...prev, type: e.target.value }))}
                      className="bg-white/5 border-white/20 text-white backdrop-blur-sm h-12 rounded-md px-3 py-2 text-sm w-full focus:border-purple-400 focus:ring-2 focus:ring-purple-400/50 transition-all duration-300 group-hover:bg-white/10"
                    >
                      {VALID_TEST_PAPER_TYPES.map((type) => (
                        <option key={type} value={type} className="bg-gray-900 text-white">
                          {type === 'practice' ? 'Practice' : 
                           type === 'mock' ? 'Mock' : 
                           'Previous Year'}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-purple-400/10 to-pink-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                </div>
                
                <div className="group">
                  <Label htmlFor="test-institute" className="text-white/80 text-sm font-medium mb-2 block">
                    🏢 Institute
                  </Label>
                  <div className="relative">
                    <select
                      id="test-institute"
                      value={newTestPaper.institute_id}
                      onChange={(e) => setNewTestPaper(prev => ({ ...prev, institute_id: e.target.value }))}
                      className="bg-white/5 border-white/20 text-white backdrop-blur-sm h-12 rounded-md px-3 py-2 text-sm w-full focus:border-blue-400 focus:ring-2 focus:ring-blue-400/50 transition-all duration-300 group-hover:bg-white/10"
                    >
                      <option value="" className="bg-gray-900 text-white">Select Institute</option>
                      {institutes.map((institute) => (
                        <option key={institute.id} value={institute.id} className="bg-gray-900 text-white">
                          {institute.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-blue-400/10 to-cyan-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                </div>
                
                <div className="group">
                  <Label htmlFor="test-subject" className="text-white/80 text-sm font-medium mb-2 block">
                    📚 Subject
                  </Label>
                  <div className="relative">
                    <select
                      id="test-subject"
                      value={newTestPaper.subject_id}
                      onChange={(e) => setNewTestPaper(prev => ({ ...prev, subject_id: e.target.value }))}
                      className="bg-white/5 border-white/20 text-white backdrop-blur-sm h-12 rounded-md px-3 py-2 text-sm w-full focus:border-green-400 focus:ring-2 focus:ring-green-400/50 transition-all duration-300 group-hover:bg-white/10"
                    >
                      <option value="" className="bg-gray-900 text-white">Select Subject</option>
                      {subjects
                        .filter(subject => !newTestPaper.institute_id || subject.institute_id === newTestPaper.institute_id)
                        .map((subject) => (
                        <option key={subject.id} value={subject.id} className="bg-gray-900 text-white">
                          {subject.icon} {subject.name}
                        </option>
                      ))}
                    </select>
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-green-400/10 to-teal-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                </div>
              </div>
              
              <div className="mb-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="group">
                  <Label htmlFor="pdf-url" className="text-white/80 text-sm font-medium mb-2 block">
                    📄 PDF Resource Link
                  </Label>
                  <div className="relative">
                    <Input
                      id="pdf-url"
                      value={newTestPaper.pdf_url}
                      onChange={(e) => setNewTestPaper(prev => ({ ...prev, pdf_url: e.target.value }))}
                      placeholder="https://example.com/test.pdf"
                      className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/50 transition-all duration-300 group-hover:bg-white/10"
                    />
                    <div className="absolute inset-0 rounded-md bg-gradient-to-r from-indigo-400/10 to-purple-400/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                  </div>
                </div>
                <div className="group">
                  <Label htmlFor="total-time" className="text-white/80 text-sm font-medium mb-2 block">
                    ⏱️ Total Time (min)
                  </Label>
                  <div className="relative">
                    <Input
                      id="total-time"
                      type="number"
                      value={newTestPaper.total_time}
                      onChange={(e) => setNewTestPaper(prev => ({ ...prev, total_time: parseInt(e.target.value || '0') }))}
                      className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/50 transition-all duration-300 group-hover:bg-white/10"
                    />
                  </div>
                </div>
                <div className="group">
                  <Label htmlFor="total-marks" className="text-white/80 text-sm font-medium mb-2 block">
                    🧮 Total Marks
                  </Label>
                  <div className="relative">
                    <Input
                      id="total-marks"
                      type="number"
                      value={newTestPaper.total_marks}
                      onChange={(e) => setNewTestPaper(prev => ({ ...prev, total_marks: parseInt(e.target.value || '0') }))}
                      className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/50 transition-all duration-300 group-hover:bg-white/10"
                    />
                  </div>
                </div>
                <div className="group">
                  <Label htmlFor="negative-marking" className="text-white/80 text-sm font-medium mb-2 block">
                    ➖ Negative Marking (fraction)
                  </Label>
                  <div className="relative">
                    <Input
                      id="negative-marking"
                      type="number"
                      step="0.01"
                      value={newTestPaper.negative_marking}
                      onChange={(e) => setNewTestPaper(prev => ({ ...prev, negative_marking: parseFloat(e.target.value || '0') }))}
                      className="bg-white/5 border-white/20 text-white placeholder-white/50 backdrop-blur-sm h-12 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/50 transition-all duration-300 group-hover:bg-white/10"
                    />
                  </div>
                </div>
              </div>

              {/* Quantum Access Permissions */}
              <div className="mb-8">
                <h3 className="text-white/80 text-lg font-semibold mb-4 flex items-center gap-2">
                  🔐 Access Control Matrix
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="group relative">
                    <div className="card-mini rounded-2xl p-4 hover-lift transition-all duration-300">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <input
                            type="checkbox"
                            id="has-view"
                            checked={newTestPaper.has_view}
                            onChange={(e) => setNewTestPaper(prev => ({ ...prev, has_view: e.target.checked }))}
                            className="w-5 h-5 rounded border-white/30 bg-white/5 text-blue-500 focus:ring-blue-400 focus:ring-2 transition-all duration-300"
                          />
                        </div>
                        <Label htmlFor="has-view" className="text-white/80 font-medium flex items-center gap-2">
                          👁️ View Access
                        </Label>
                      </div>
                    </div>
                  </div>
                  
                  <div className="group relative">
                    <div className="card-mini rounded-2xl p-4 hover-lift transition-all duration-300">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <input
                            type="checkbox"
                            id="has-download"
                            checked={newTestPaper.has_download}
                            onChange={(e) => setNewTestPaper(prev => ({ ...prev, has_download: e.target.checked }))}
                            className="w-5 h-5 rounded border-white/30 bg-white/5 text-green-500 focus:ring-green-400 focus:ring-2 transition-all duration-300"
                          />
                        </div>
                        <Label htmlFor="has-download" className="text-white/80 font-medium flex items-center gap-2">
                          📥 Download Portal
                        </Label>
                      </div>
                    </div>
                  </div>
                  
                  <div className="group relative">
                    <div className="card-mini rounded-2xl p-4 hover-lift transition-all duration-300">
                      <div className="flex items-center space-x-3">
                        <div className="relative">
                          <input
                            type="checkbox"
                            id="has-attempt"
                            checked={newTestPaper.has_attempt}
                            onChange={(e) => setNewTestPaper(prev => ({ ...prev, has_attempt: e.target.checked }))}
                            className="w-5 h-5 rounded border-white/30 bg-white/5 text-purple-500 focus:ring-purple-400 focus:ring-2 transition-all duration-300"
                          />
                        </div>
                        <Label htmlFor="has-attempt" className="text-white/80 font-medium flex items-center gap-2">
                          🏁 Test Launch
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-center gap-4">
                <Button
                  onClick={testInsertWithoutConstraints}
                  className="btn-secondary px-8 py-4 text-lg font-semibold rounded-2xl hover-glow transform hover:scale-105 transition-all duration-300 group"
                  size="lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <div className="text-2xl group-hover:animate-bounce">🧪</div>
                    </div>
                    <span className="relative">Debug Protocol</span>
                  </div>
                </Button>
                
                <Button
                  onClick={handleAddTestPaper}
                  className="btn-quantum px-8 py-4 text-lg font-semibold rounded-2xl hover-glow transform hover:scale-105 transition-all duration-300 group"
                  size="lg"
                >
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <Plus className="h-5 w-5 group-hover:animate-spin" />
                      <div className="absolute inset-0 blur-sm animate-pulse"><Plus className="h-5 w-5" /></div>
                    </div>
                    <span className="relative">Deploy Test Paper</span>
                  </div>
                </Button>
              </div>
            </div>

            <div className="card-ultra rounded-3xl p-8 hover-lift">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-hologram flex items-center gap-3 mb-2">
                  <div className="text-3xl animate-pulse">📁</div>
                  Assessment Archive
                </h2>
                <p className="text-white/60">Deployed test paper protocols</p>
              </div>
              
              <div className="space-y-6">
                {testPapers.map((paper, index) => {
                  const subject = subjects.find(s => s.id === paper.subject_id);
                  const institute = institutes.find(i => i.id === paper.institute_id);
                  return (
                    <div key={paper.id} className="group relative">
                      <div className="card-ultra rounded-2xl p-6 hover-lift transition-all duration-300">
                        {/* Glow Effect */}
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-400/20 to-purple-400/20 rounded-2xl opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-300"></div>
                        
                        <div className="relative z-10">
                          <div className="flex flex-col lg:flex-row items-start justify-between gap-6">
                            <div className="flex-1">
                              <h3 className="text-white font-bold text-xl mb-3 group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-indigo-400 group-hover:to-purple-400 group-hover:bg-clip-text transition-all duration-300">
                                {paper.title}
                              </h3>
                              
                              {/* Enhanced Badges */}
                              <div className="flex flex-wrap items-center gap-3 mb-4">
                                <div className="px-3 py-1 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-400/30 rounded-full text-indigo-300 text-sm font-medium backdrop-blur-sm">
                                  {paper.type}
                                </div>
                                {subject && (
                                  <div className="px-3 py-1 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 border border-cyan-400/30 rounded-full text-cyan-300 text-sm font-medium backdrop-blur-sm">
                                    {subject.icon} {subject.name}
                                  </div>
                                )}
                                {institute && (
                                  <div className="px-3 py-1 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 border border-blue-400/30 rounded-full text-blue-300 text-sm font-medium backdrop-blur-sm">
                                    🏢 {institute.name}
                                  </div>
                                )}
                              </div>
                              
                              {/* Access Control Display */}
                              <div className="flex flex-wrap gap-2 mb-3">
                                {paper.has_view && (
                                  <div className="px-2 py-1 bg-blue-500/20 border border-blue-400/40 rounded-lg text-blue-300 text-xs font-medium">
                                    👁️ View
                                  </div>
                                )}
                                {paper.has_download && (
                                  <div className="px-2 py-1 bg-green-500/20 border border-green-400/40 rounded-lg text-green-300 text-xs font-medium">
                                    📥 Download
                                  </div>
                                )}
                                {paper.has_attempt && (
                                  <div className="px-2 py-1 bg-purple-500/20 border border-purple-400/40 rounded-lg text-purple-300 text-xs font-medium">
                                    🏁 Test
                                  </div>
                                )}
                              </div>
                              
                              {/* PDF Link */}
                              {paper.pdf_url && (
                                <p className="text-white/50 text-sm font-mono truncate">
                                  📄 {paper.pdf_url}
                                </p>
                              )}
                            </div>
                            
                            {/* Action Buttons */}
                            <div className="flex gap-3">
                              <Button
                                className="bg-blue-500/20 backdrop-blur-sm border-blue-400/30 text-blue-300 hover:bg-blue-500/30 hover:text-blue-100 transition-all duration-300 group/edit relative overflow-hidden"
                                size="sm"
                              >
                                <div className="absolute inset-0 bg-blue-400/20 opacity-0 group-hover/edit:opacity-100 blur-xl transition-opacity duration-300"></div>
                                <Edit className="h-4 w-4 relative z-10 group-hover/edit:animate-pulse" />
                              </Button>
                              
                              <Button
                                onClick={() => handleDeleteTestPaper(paper.id)}
                                className="bg-red-500/20 backdrop-blur-sm border-red-400/30 text-red-300 hover:bg-red-500/30 hover:text-red-100 transition-all duration-300 group/delete relative overflow-hidden"
                                size="sm"
                              >
                                <div className="absolute inset-0 bg-red-400/20 opacity-0 group-hover/delete:opacity-100 blur-xl transition-opacity duration-300"></div>
                                <Trash2 className="h-4 w-4 relative z-10 group-hover/delete:animate-bounce" />
                              </Button>
                            </div>
                          </div>
                          
                          {/* Status Bar */}
                          <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <div className="w-2 h-2 bg-indigo-400 rounded-full animate-pulse"></div>
                              <span className="text-indigo-400 text-xs font-medium">Active Protocol</span>
                            </div>
                            <div className="text-white/40 text-xs">
                              ID: {paper.id.slice(-8)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          {/* Users Management */}
          <TabsContent value="users" className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  User Management
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* User Stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-primary/10 rounded-lg">
                      <div className="text-2xl font-bold text-primary">{analytics.totalUsers}</div>
                      <div className="text-sm text-muted-foreground">Total Users</div>
                    </div>
                    <div className="text-center p-4 bg-success/10 rounded-lg">
                      <div className="text-2xl font-bold text-success">{analytics.activeUsers}</div>
                      <div className="text-sm text-muted-foreground">Active Users</div>
                    </div>
                    <div className="text-center p-4 bg-warning/10 rounded-lg">
                      <div className="text-2xl font-bold text-warning">{analytics.dailyTests}</div>
                      <div className="text-sm text-muted-foreground">Tests Today</div>
                    </div>
                  </div>

                  {/* User List */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4">All Users</h3>
                    <div className="space-y-3">
                      {users.map((user) => {
                        const userTests = userProgress.filter(progress => progress.user_id === user.id);
                        const avgScore = userTests.length > 0 
                          ? Math.round(userTests.reduce((sum, test) => sum + test.score, 0) / userTests.length)
                          : 0;
                        
                        return (
                          <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                                <span className="text-lg font-medium text-primary">
                                  {user.name?.charAt(0) || 'U'}
                                </span>
                              </div>
                              <div>
                                <div className="font-medium">{user.name}</div>
                                <div className="text-sm text-muted-foreground">
                                  {user.class && `${user.class} • `}
                                  {user.exam && `${user.exam} • `}
                                  Level {user.level} • {user.xp} XP
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-medium">
                                {userTests.length} tests • Avg: {avgScore}%
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Joined: {new Date(user.created_at).toLocaleDateString()}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics */}
          <TabsContent value="analytics" className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Platform Analytics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="text-center p-6 bg-primary/10 rounded-lg">
                    <div className="text-3xl font-bold text-primary">{analytics.totalUsers}</div>
                    <div className="text-sm text-muted-foreground">Total Users</div>
                  </div>
                  <div className="text-center p-6 bg-success/10 rounded-lg">
                    <div className="text-3xl font-bold text-success">{analytics.activeUsers}</div>
                    <div className="text-sm text-muted-foreground">Active Users (7 days)</div>
                  </div>
                  <div className="text-center p-6 bg-warning/10 rounded-lg">
                    <div className="text-3xl font-bold text-warning">{analytics.totalTests}</div>
                    <div className="text-sm text-muted-foreground">Total Test Attempts</div>
                  </div>
                  <div className="text-center p-6 bg-blue-50 rounded-lg">
                    <div className="text-3xl font-bold text-blue-600">{analytics.dailyTests}</div>
                    <div className="text-sm text-muted-foreground">Tests Today</div>
                  </div>
                  <div className="text-center p-6 bg-purple-50 rounded-lg">
                    <div className="text-3xl font-bold text-purple-600">{testPapers.length}</div>
                    <div className="text-sm text-muted-foreground">Total Test Papers</div>
                  </div>
                  <div className="text-center p-6 bg-green-50 rounded-lg">
                    <div className="text-3xl font-bold text-green-600">{subjects.length}</div>
                    <div className="text-sm text-muted-foreground">Total Subjects</div>
                  </div>
                </div>

                {/* User Activity Chart */}
                <div className="mt-8">
                  <h3 className="text-lg font-semibold mb-4">Recent User Activity</h3>
                  <div className="space-y-4">
                    {users.slice(0, 5).map((user) => {
                      const userTests = userProgress.filter(progress => progress.user_id === user.id);
                      const lastTest = userTests.sort((a, b) => 
                        new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime()
                      )[0];
                      
                      return (
                        <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                              <span className="text-sm font-medium text-primary">
                                {user.name?.charAt(0) || 'U'}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium">{user.name}</div>
                              <div className="text-sm text-muted-foreground">
                                Level {user.level} • {userTests.length} tests completed
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm text-muted-foreground">
                              {lastTest ? `Last test: ${new Date(lastTest.completed_at).toLocaleDateString()}` : 'No tests yet'}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {user.xp} XP
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* URL Shortener Settings */}
          <TabsContent value="url-shortener" className="space-y-6">
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Link2 className="h-5 w-5 text-primary" />
                  URL Shortener Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Enable/Disable URL Shortening</h3>
                    
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-medium">Download URL Shortener</div>
                        <div className="text-sm text-muted-foreground">
                          Enable URL shortening for PDF downloads
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={urlShortenerSettings.download_shortener_enabled}
                        onChange={(e) => setUrlShortenerSettings(prev => ({
                          ...prev,
                          download_shortener_enabled: e.target.checked
                        }))}
                        className="rounded border-gray-300"
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 border rounded-lg">
                      <div>
                        <div className="font-medium">Test URL Shortener</div>
                        <div className="text-sm text-muted-foreground">
                          Enable URL shortening for test links
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={urlShortenerSettings.test_shortener_enabled}
                        onChange={(e) => setUrlShortenerSettings(prev => ({
                          ...prev,
                          test_shortener_enabled: e.target.checked
                        }))}
                        className="rounded border-gray-300"
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">URL Shortener Provider</h3>
                    
                    <div>
                      <Label htmlFor="shortener-provider">Select Provider</Label>
                      <select
                        id="shortener-provider"
                        value={urlShortenerSettings.shortener_provider}
                        onChange={(e) => setUrlShortenerSettings(prev => ({
                          ...prev,
                          shortener_provider: e.target.value as any
                        }))}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value="internal">Internal (Free)</option>
                        <option value="bitly">Bitly</option>
                        <option value="tinyurl">TinyURL</option>
                        <option value="shortio">Short.io</option>
                        <option value="rebrandly">Rebrandly</option>
                        <option value="custom">Custom API</option>
                      </select>
                    </div>

                    {urlShortenerSettings.shortener_provider !== 'internal' && urlShortenerSettings.shortener_provider !== 'tinyurl' && (
                      <div>
                        <Label htmlFor="api-key">API Key</Label>
                        <Input
                          id="api-key"
                          type="password"
                          value={urlShortenerSettings.api_key}
                          onChange={(e) => setUrlShortenerSettings(prev => ({
                            ...prev,
                            api_key: e.target.value
                          }))}
                          placeholder="Enter your API key"
                        />
                      </div>
                    )}

                    {urlShortenerSettings.shortener_provider === 'custom' && (
                      <div>
                        <Label htmlFor="api-url">API URL</Label>
                        <Input
                          id="api-url"
                          value={urlShortenerSettings.api_url}
                          onChange={(e) => setUrlShortenerSettings(prev => ({
                            ...prev,
                            api_url: e.target.value
                          }))}
                          placeholder="https://api.example.com/shorten"
                        />
                      </div>
                    )}

                    {urlShortenerSettings.shortener_provider !== 'internal' && urlShortenerSettings.shortener_provider !== 'tinyurl' && (
                      <div>
                        <Label htmlFor="custom-domain">Custom Domain (Optional)</Label>
                        <Input
                          id="custom-domain"
                          value={urlShortenerSettings.custom_domain}
                          onChange={(e) => setUrlShortenerSettings(prev => ({
                            ...prev,
                            custom_domain: e.target.value
                          }))}
                          placeholder="yourdomain.com"
                        />
                      </div>
                    )}

                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-medium text-blue-900 mb-2">Provider Information:</h4>
                      <div className="text-sm text-blue-700">
                        {urlShortenerSettings.shortener_provider === 'internal' && (
                          <p>• Free internal shortening using your domain</p>
                        )}
                        {urlShortenerSettings.shortener_provider === 'bitly' && (
                          <p>• Requires Bitly API key • Custom domains available • Analytics included</p>
                        )}
                        {urlShortenerSettings.shortener_provider === 'tinyurl' && (
                          <p>• Free service • No API key required • Limited customization</p>
                        )}
                        {urlShortenerSettings.shortener_provider === 'shortio' && (
                          <p>• Requires Short.io API key • Custom domains • Advanced analytics</p>
                        )}
                        {urlShortenerSettings.shortener_provider === 'rebrandly' && (
                          <p>• Requires Rebrandly API key • Custom branded domains • Professional features</p>
                        )}
                        {urlShortenerSettings.shortener_provider === 'custom' && (
                          <p>• Use your own URL shortening API • Full control • Custom implementation</p>
                        )}
                      </div>
                    </div>

                    <Button onClick={handleUpdateUrlShortenerSettings} className="w-full">
                      Save All Settings
                    </Button>
                  </div>

                  {/* Telegram Bypass Section */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Telegram Direct Start (Bypass Shortener)</h3>
                    <p className="text-sm text-muted-foreground">
                      Add one or more Telegram user IDs. These users will start tests directly without going via the URL shortener. You can paste multiple IDs separated by commas, spaces, or new lines.
                    </p>
                    <div>
                      <Label htmlFor="bypass-ids">Telegram User IDs</Label>
                      <Textarea
                        id="bypass-ids"
                        value={bypassIdsInput}
                        onChange={(e) => setBypassIdsInput(e.target.value)}
                        placeholder="123456789\n987654321\n..."
                        className="min-h-[120px]"
                      />
                      <div className="mt-2 flex items-center gap-2 flex-wrap">
                        {(urlShortenerSettings as any).bypass_telegram_ids && Array.isArray((urlShortenerSettings as any).bypass_telegram_ids) &&
                          (urlShortenerSettings as any).bypass_telegram_ids.slice(0, 10).map((id: number) => (
                            <Badge key={id} variant="outline">{id}</Badge>
                          ))
                        }
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button onClick={handleSaveBypassIds}>
                        Save Bypass List
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold">Statistics</h3>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-4 bg-primary/10 rounded-lg">
                        <div className="text-2xl font-bold text-primary">{shortUrlStats.length}</div>
                        <div className="text-sm text-muted-foreground">Total Short URLs</div>
                      </div>
                      <div className="text-center p-4 bg-success/10 rounded-lg">
                        <div className="text-2xl font-bold text-success">
                          {shortUrlStats.reduce((sum, url) => sum + url.click_count, 0)}
                        </div>
                        <div className="text-sm text-muted-foreground">Total Clicks</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium">Recent Short URLs</h4>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {shortUrlStats.slice(0, 10).map((url) => (
                          <div key={url.id} className="p-3 border rounded-lg text-sm">
                            <div className="font-medium truncate">{url.original_url}</div>
                            <div className="text-muted-foreground">
                              {url.short_url} • {url.click_count} clicks
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

        </Tabs>
      </div>

      <NotificationSystem
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
      />
    </div>
  );
};