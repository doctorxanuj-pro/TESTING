
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { TelegramPopup } from "@/components/TelegramPopup";
import { SecurityGuards } from "@/components/SecurityGuards";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import { Tests } from "./pages/Tests";
import Quiz from "./pages/Quiz";
import Progress from "./pages/Progress";
import Admin from "./pages/Admin";
import Features from "./pages/Features";
import SupabaseTest from "./pages/SupabaseTest";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import ShortUrlResolver from "./pages/ShortUrlResolver";
import TestInstructions from "./pages/TestInstructions";
import NotFound from "./pages/NotFound";
import ResultView from "./pages/ResultView";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <SecurityGuards />
        <TelegramPopup />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/tests" element={<Tests />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/progress" element={<Progress />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/login" element={<Login />} />
            <Route path="/s/:shortCode" element={<ShortUrlResolver />} />
            <Route path="/test-instructions" element={<TestInstructions />} />
            <Route path="/features" element={<Features />} />
            <Route path="/supabase-test" element={<SupabaseTest />} />
            <Route path="/results" element={<ResultView />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
