import React, { useState, useEffect } from 'react';
import { Search, Download, Eye, Play, Filter, BookOpen, Clock, Star, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { PdfViewer } from '../components/PdfViewer';
import { Footer } from '../components/Footer';
import { ScienceBackground } from '../components/ScienceBackground';
import { supabase } from '../integrations/supabase/client';
import { useToast } from '../hooks/use-toast';
import { useTheme } from '../contexts/ThemeContext';
import { Link } from 'react-router-dom';
import { urlShortenerService } from "@/services/urlShortener";
import { watermarkPdfFromUrl } from "@/utils/watermarkPdf";

interface TestPaper {
  id: string;
  title: string;
  subject_id: string;
  type: string;
  pdf_url: string | null;
  created_at: string;
  subjects?: {
    name: string;
  };
}

export function Tests() {
  const { theme } = useTheme();
  const [testPapers, setTestPapers] = useState<TestPaper[]>([]);
  const [filteredPapers, setFilteredPapers] = useState<TestPaper[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');

  // Handle subject dropdown changes; override any URL-applied subject filter
  const handleSubjectChange = (val: string) => {
    setSelectedSubject(val);
    // If user interacts with the subject select, remove URL subject filter
    setSubjectFilter(null);
  };

  const handleDifficultyChange = (val: string) => {
    setSelectedDifficulty(val);
  };
  const [selectedPaper, setSelectedPaper] = useState<TestPaper | null>(null);
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchTestPapers();

    // Check for subject filter from URL (subjectId)
    const urlParams = new URLSearchParams(window.location.search);
    const subjectParam = urlParams.get('subject');
    if (subjectParam) {
      setSubjectFilter(subjectParam);
      // Do NOT set selectedSubject to ID; it represents a subject name in the UI
    }
  }, []);

  // When we have test papers and a subjectFilter (id), reflect the subject name in the UI selector
  useEffect(() => {
    if (subjectFilter && testPapers.length > 0) {
      const subjectName = testPapers.find(p => p.subject_id === subjectFilter)?.subjects?.name;
      if (subjectName) {
        setSelectedSubject(subjectName);
      } else {
        setSelectedSubject('all');
      }
    }
  }, [subjectFilter, testPapers]);

  useEffect(() => {
    filterPapers();
  }, [testPapers, searchTerm, selectedSubject, selectedDifficulty]);

  const fetchTestPapers = async () => {
    try {
      const { data, error } = await supabase
        .from('test_papers')
        .select('*, subjects(name)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTestPapers(data || []);
    } catch (error) {
      console.error('Error fetching test papers:', error);
      toast({
        title: "Error",
        description: "Failed to load test papers. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filterPapers = () => {
    let filtered = testPapers;

    // Filter by subject ID if coming from dashboard (only if user hasn't overridden via dropdown)
    if (subjectFilter) {
      filtered = filtered.filter(paper => paper.subject_id === subjectFilter);
    }

    if (searchTerm) {
      filtered = filtered.filter(paper =>
        (paper.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (paper.subjects?.name || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedSubject !== 'all') {
      filtered = filtered.filter(paper => (paper.subjects?.name || '').toLowerCase() === selectedSubject.toLowerCase());
    }

    if (selectedDifficulty !== 'all') {
      filtered = filtered.filter(paper => (paper.type || '').toLowerCase() === selectedDifficulty.toLowerCase());
    }

    setFilteredPapers(filtered);
  };

  const normalizePdfSource = (url: string) => {
    try {
      if (url.includes('drive.google.com')) {
        const idMatch = url.match(/\/d\/([a-zA-Z0-9-_]+)/) || url.match(/[?&]id=([^&]+)/);
        const id = idMatch?.[1];
        if (id) return `https://drive.google.com/uc?export=download&id=${id}`;
      }
    } catch {}
    return url;
  };

  const handleDownload = async (paper: TestPaper) => {
    if (!paper.pdf_url) return;
    const BRAND_LOGO = "https://imgvb.com/images/2025/09/07/4d396afcf420fb8b058443c82e62c305.png";
    const TG_LOGO = "https://img.icons8.com/color/96/telegram-app--v1.png";
    const SITE_LINK = "https://tester-anuj.netlify.app";
    const TG_LINK = "https://t.me/TESTERANUJ";

    const proxy = (import.meta as any).env?.VITE_PDF_PROXY_URL as string | undefined;
    const normalized = normalizePdfSource(paper.pdf_url);

    // If proxy available, open stamped PDF via short link (best UX)
    if (proxy) {
      const stampedUrl = `${proxy}?url=${encodeURIComponent(normalized)}&stamp=1&logo=${encodeURIComponent(BRAND_LOGO)}&telegramLogo=${encodeURIComponent(TG_LOGO)}&siteLink=${encodeURIComponent(SITE_LINK)}&telegramLink=${encodeURIComponent(TG_LINK)}&filename=${encodeURIComponent(paper.title + ' - TESTER.pdf')}`;
      const shortUrl = await urlShortenerService.shortenUrl(stampedUrl, 'download');
      const link = document.createElement('a');
      link.href = shortUrl;
      link.target = '_blank';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({ title: "Download Ready", description: `${paper.title} is downloading...` });
      return;
    }

    // No proxy: open original/normalized link (optionally shortened)
    const directUrl = await urlShortenerService.shortenUrl(normalized, 'download');
    const link = document.createElement('a');
    link.href = directUrl;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Direct Download", description: `${paper.title} is opening (no stamp).` });
  };

  const handleView = (paper: TestPaper) => {
    setSelectedPaper(paper);
  };

  const handleStartTest = async (paper: TestPaper) => {
    try {
      const origin = window.location.origin;
      const longUrl = `${origin}/test-instructions?test=${paper.id}`;

      // Check if current Telegram user is allowed to bypass shortener
      let tgId: number | null = null;
      try {
        const raw = localStorage.getItem('user');
        if (raw) {
          const u = JSON.parse(raw);
          if (u && (typeof u.telegram_id === 'number' || typeof u.telegram_id === 'string')) {
            tgId = Number(u.telegram_id);
            if (!Number.isFinite(tgId)) tgId = null;
          }
        }
      } catch {}

      const settings = urlShortenerService.getSettings() as any;
      const bypassList: number[] = Array.isArray(settings?.bypass_telegram_ids) ? settings.bypass_telegram_ids : [];

      if (tgId && bypassList.includes(tgId)) {
        // Direct start without shortener
        window.location.assign(longUrl);
        return;
      }

      const shortUrl = await urlShortenerService.shortenUrl(longUrl, 'test');
      window.location.assign(shortUrl || longUrl);
    } catch (e) {
      const origin = window.location.origin;
      window.location.assign(`${origin}/test-instructions?test=${paper.id}`);
    }
  };

  const getTypeBadgeClass = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'mock': return 'bg-blue-100 text-blue-800';
      case 'practice': return 'bg-green-100 text-green-800';
      case 'previous': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const uniqueSubjects = [...new Set(testPapers.map(paper => paper.subjects?.name).filter(Boolean))];

  if (selectedPaper) {
    const handleBack = () => {
      setSelectedPaper(null);
      window.history.pushState({}, '', '/tests');
    };

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="container mx-auto px-4 py-8">
          {selectedPaper.pdf_url ? (
            <PdfViewer 
              pdfUrl={selectedPaper.pdf_url}
              title={selectedPaper.title}
              onBack={handleBack}
              onDownload={() => handleDownload(selectedPaper)}
            />
          ) : (
            <div className="text-center py-16 rounded-2xl bg-white/90 border border-gray-200">
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{selectedPaper.title}</h1>
              <p className="text-gray-600 mb-6">Subject: {selectedPaper.subjects?.name || 'Unknown Subject'}</p>
              <div className="text-6xl mb-4">⏳</div>
              <h3 className="text-2xl font-bold mb-2">Coming soon</h3>
              <p className="text-gray-600 mb-6">PDF for this test will be uploaded shortly.</p>
              <Button variant="outline" onClick={handleBack}>Back to Tests</Button>
            </div>
          )}
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col transition-all duration-300 ${
      theme === 'dark' 
        ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' 
        : 'bg-gradient-to-br from-blue-50 to-indigo-100'
    }`}>
      <ScienceBackground />
      <div className="flex-1 relative z-10">
        <div className="container mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-start mb-6">
              <Link to="/dashboard">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className={`flex items-center gap-2 transition-all duration-300 ${
                    theme === 'dark' 
                      ? 'quantum-button border-purple-500/30 text-purple-300 hover:bg-purple-500/20' 
                      : 'border-2 border-blue-400 text-blue-700 hover:bg-blue-50 bg-white'
                  }`}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to Dashboard
                </Button>
              </Link>
            </div>
            <h1 className={`text-5xl font-bold mb-6 transition-all duration-300 ${
              theme === 'dark' 
                ? 'hologram-text' 
                : 'pro-title text-gray-900'
            }`}>
              Test Papers
            </h1>
            <p className={`text-xl max-w-3xl mx-auto leading-relaxed ${
              theme === 'dark' 
                ? 'text-white/70' 
                : 'text-gray-600'
            }`}>
              Practice with our comprehensive collection of test papers and improve your skills
            </p>
          </div>

          {/* Search and Filters */}
          <div className={`rounded-2xl shadow-lg p-6 mb-8 backdrop-blur-lg transition-all duration-300 ${
            theme === 'dark' 
              ? 'futuristic-card bg-black/20 border border-purple-500/30' 
              : 'pro-card bg-white/90'
          }`}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="relative group">
                <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 transition-colors ${
                  theme === 'dark' ? 'text-purple-400' : 'text-blue-500'
                }`} />
                <Input
                  placeholder={'Search test papers...'}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={`pl-12 h-12 transition-all duration-300 ${
                    theme === 'dark' 
                      ? 'bg-white/5 border-white/20 text-white placeholder-white/50 focus:border-purple-400 focus:ring-purple-400/50' 
                      : 'bg-white border-gray-200 focus:border-blue-400 focus:ring-blue-400/50'
                  }`}
                />
              </div>

              <Select value={selectedSubject} onValueChange={handleSubjectChange}>
                <SelectTrigger className={`h-12 transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'bg-white/5 border-white/20 text-white focus:border-purple-400' 
                    : 'bg-white border-gray-200 focus:border-blue-400'
                }`}>
                  <SelectValue placeholder={'All Subjects'} />
                </SelectTrigger>
                <SelectContent className={theme === 'dark' ? 'z-[9999] bg-gray-900 text-white border border-purple-500/30 shadow-2xl' : 'z-[9999] bg-white text-gray-900 shadow-lg'}>
                  <SelectItem className={theme === 'dark' ? 'text-white/90 data-[highlighted]:bg-purple-600/30' : ''} value="all">All Subjects</SelectItem>
                  {uniqueSubjects.map(subject => (
                    <SelectItem className={theme === 'dark' ? 'text-white/90 data-[highlighted]:bg-purple-600/30' : ''} key={subject} value={subject}>{subject}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedDifficulty} onValueChange={handleDifficultyChange}>
                <SelectTrigger className={`h-12 transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'bg-white/5 border-white/20 text-white focus:border-purple-400' 
                    : 'bg-white border-gray-200 focus:border-blue-400'
                }`}>
                  <SelectValue placeholder={'All Difficulties'} />
                </SelectTrigger>
                <SelectContent className={theme === 'dark' ? 'z-[9999] bg-gray-900 text-white border border-purple-500/30 shadow-2xl' : 'z-[9999] bg-white text-gray-900 shadow-lg'}>
                  <SelectItem className={theme === 'dark' ? 'text-white/90 data-[highlighted]:bg-purple-600/30' : ''} value="all">All Difficulties</SelectItem>
                  <SelectItem className={theme === 'dark' ? 'text-white/90 data-[highlighted]:bg-purple-600/30' : ''} value="mock">Mock Test</SelectItem>
                  <SelectItem className={theme === 'dark' ? 'text-white/90 data-[highlighted]:bg-purple-600/30' : ''} value="practice">Practice Test</SelectItem>
                  <SelectItem className={theme === 'dark' ? 'text-white/90 data-[highlighted]:bg-purple-600/30' : ''} value="previous">Previous Year</SelectItem>
                </SelectContent>
              </Select>

              <Button 
                onClick={() => {
                  setSearchTerm('');
                  setSelectedSubject('all');
                  setSelectedDifficulty('all');
                  setSubjectFilter(null); // also clear URL-applied subject filter
                }}
                className={`h-12 flex items-center gap-2 transition-all duration-300 ${
                  theme === 'dark' 
                    ? 'quantum-button text-purple-300 hover:bg-purple-500/20' 
                    : 'border-2 border-blue-400 text-blue-700 hover:bg-blue-50 bg-white'
                }`}>
                <Filter className="w-5 h-5" />
                Clear Filters
              </Button>
            </div>
          </div>

          {/* Test Papers Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[...Array(6)].map((_, i) => (
                <div key={i} className={`animate-pulse rounded-2xl p-6 ${
                  theme === 'dark' 
                    ? 'bg-white/5 border border-purple-500/20' 
                    : 'bg-white border border-gray-200'
                }`}>
                  <div className={`h-6 rounded-lg mb-4 ${
                    theme === 'dark' ? 'bg-white/10' : 'bg-gray-200'
                  }`}></div>
                  <div className={`h-4 rounded mb-3 ${
                    theme === 'dark' ? 'bg-white/10' : 'bg-gray-200'
                  }`}></div>
                  <div className={`h-4 rounded w-2/3 ${
                    theme === 'dark' ? 'bg-white/10' : 'bg-gray-200'
                  }`}></div>
                </div>
              ))}
            </div>
          ) : filteredPapers.length === 0 ? (
            <div className={`text-center py-16 rounded-2xl backdrop-blur-lg ${
              theme === 'dark' 
                ? 'bg-white/5 border border-purple-500/20' 
                : 'bg-white/80 border border-gray-200'
            }`}>
              <BookOpen className="w-20 h-20 text-gray-400 mx-auto mb-6" />
              <h3 className={`text-2xl font-bold mb-4 ${
                theme === 'dark' ? 'text-white' : 'text-gray-900'
              }`}>
                {searchTerm || selectedSubject !== 'all' || selectedDifficulty !== 'all' 
                  ? 'No matching test papers'
                  : 'Coming soon'}
              </h3>
              <p className={`text-lg ${
                theme === 'dark' ? 'text-white/60' : 'text-gray-600'
              }`}>
                {searchTerm || selectedSubject !== 'all' || selectedDifficulty !== 'all'
                  ? 'Try adjusting your search criteria'
                  : 'New test papers will appear here shortly.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredPapers.map((paper, index) => (
                <div key={paper.id} className="group relative">
                  <div className={`rounded-2xl p-6 transition-all duration-500 hover:scale-105 ${
                    theme === 'dark' 
                      ? 'futuristic-card periodic-glow' 
                      : 'pro-card bg-white shadow-lg hover:shadow-2xl'
                  }`} style={{
                    animationDelay: `${index * 0.1}s`
                  }}>
                    {/* Glow Effect for Dark Mode */}
                    {theme === 'dark' && (
                      <div className="absolute inset-0 bg-gradient-to-r from-purple-400/10 via-blue-400/10 to-green-400/10 rounded-2xl opacity-0 group-hover:opacity-100 blur-xl transition-opacity duration-500"></div>
                    )}
                    
                    <div className="relative z-10">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-6">
                        <div className="flex-1">
                          <h3 className={`text-xl font-bold mb-2 group-hover:scale-105 transition-transform duration-300 ${
                            theme === 'dark' 
                              ? 'text-white group-hover:text-transparent group-hover:bg-gradient-to-r group-hover:from-purple-400 group-hover:to-blue-400 group-hover:bg-clip-text' 
                              : 'text-gray-900 group-hover:text-blue-600'
                          }`}>
                            {paper.title}
                          </h3>
                        </div>
                        <div className={`px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-sm ${
                          theme === 'dark' 
                            ? paper.type === 'mock' ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30' :
                              paper.type === 'practice' ? 'bg-green-500/20 text-green-300 border border-green-400/30' :
                              'bg-purple-500/20 text-purple-300 border border-purple-400/30'
                            : getTypeBadgeClass(paper.type)
                        }`}>
                          {paper.type}
                        </div>
                      </div>

                      {/* Subject Info */}
                      <div className={`flex items-center gap-3 mb-6 p-3 rounded-xl ${
                        theme === 'dark' 
                          ? 'bg-white/5 border border-white/10' 
                          : 'bg-gray-50 border border-gray-200'
                      }`}>
                        {theme === 'dark' ? (
                          <div className="text-2xl">🔬</div>
                        ) : (
                          <BookOpen className="w-5 h-5 text-blue-500" />
                        )}
                        <span className={`font-medium ${
                          theme === 'dark' ? 'text-white/80' : 'text-gray-700'
                        }`}>
                          {paper.subjects?.name || 'Unknown Subject'}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex gap-3">
                        <Button
                          onClick={() => handleView(paper)}
                          className={`flex-1 flex items-center gap-2 h-12 transition-all duration-300 ${
                            theme === 'dark' 
                              ? 'bg-blue-500/20 border border-blue-400/30 text-blue-300 hover:bg-blue-500/30 backdrop-blur-sm' 
                              : 'bg-blue-50 border border-blue-300 text-blue-700 hover:bg-blue-100'
                          }`}
                        >
                          <Eye className="w-4 h-4" />
                          View
                        </Button>

                        <Button
                          onClick={() => handleDownload(paper)}
                          className={`flex-1 flex items-center gap-2 h-12 transition-all duration-300 ${
                            theme === 'dark' 
                              ? 'bg-green-500/20 border border-green-400/30 text-green-300 hover:bg-green-500/30 backdrop-blur-sm' 
                              : 'bg-green-50 border border-green-300 text-green-700 hover:bg-green-100'
                          }`}
                        >
                          <Download className="w-4 h-4" />
                          Download
                        </Button>

                        {paper.has_attempt && (
                          <Button
                            onClick={() => handleStartTest(paper)}
                            className={`flex-1 flex items-center gap-2 h-12 transition-all duration-300 ${
                              theme === 'dark' 
                                ? 'quantum-button' 
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            }`}
                          >
                            <Play className="w-4 h-4" />
                            Start
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}