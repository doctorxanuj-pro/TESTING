import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, FileText } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface Institute {
  id: string;
  name: string;
  short_name: string;
  logo_url?: string;
  description?: string;
  subject_count: number;
  test_count: number;
}

interface InstituteCardProps {
  institute: Institute;
  onViewSubjects: (instituteId: string) => void;
}

export const InstituteCard = ({ institute, onViewSubjects }: InstituteCardProps) => {
  const { theme } = useTheme();

  return (
    <Card
      className={`transition-all duration-500 hover:scale-[1.02] ${
        theme === 'dark'
          ? 'card-ultra border border-white/10 hover:border-white/20'
          : 'pro-card bg-white'
      }`}
    >
      <CardHeader className="text-center pb-4">
        <div className="relative mx-auto mb-4">
          {/* Outer glow ring */}
          <div className={`absolute inset-0 rounded-2xl blur-xl ${
            theme === 'dark' ? 'bg-gradient-to-br from-purple-500/40 to-blue-500/40' : 'bg-gradient-to-br from-blue-400/40 to-indigo-400/40'
          }`}></div>
          <div className={`relative w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-lg ${
            theme === 'dark' ? 'bg-gradient-to-br from-purple-600 to-blue-600' : 'bg-gradient-to-br from-blue-600 to-indigo-600'
          }`}>
            {institute.logo_url ? (
              <img src={institute.logo_url} alt={institute.name} className="w-12 h-12 rounded-lg" />
            ) : (
              institute.short_name.charAt(0).toUpperCase()
            )}
          </div>
        </div>
        <CardTitle className={`${theme === 'dark' ? 'text-white' : 'text-slate-900'} text-xl font-extrabold`}>
          {institute.name}
        </CardTitle>
        <p className={`${theme === 'dark' ? 'text-white/60' : 'text-slate-600'} text-sm`}>
          {institute.description || `${institute.short_name} Institute`}
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className={`${theme === 'dark' ? 'bg-white/5 border border-white/10' : 'bg-blue-50 border border-blue-100'} rounded-lg p-3`}>
            <div className={`${theme === 'dark' ? 'text-blue-300' : 'text-blue-600'} text-2xl font-extrabold`}>{institute.subject_count}</div>
            <div className={`${theme === 'dark' ? 'text-blue-300/80' : 'text-blue-600'} text-xs font-medium`}>Subjects</div>
          </div>
          <div className={`${theme === 'dark' ? 'bg-white/5 border border-white/10' : 'bg-green-50 border border-green-100'} rounded-lg p-3`}>
            <div className={`${theme === 'dark' ? 'text-green-300' : 'text-green-600'} text-2xl font-extrabold`}>{institute.test_count}</div>
            <div className={`${theme === 'dark' ? 'text-green-300/80' : 'text-green-600'} text-xs font-medium`}>Tests</div>
          </div>
        </div>

        {/* Centered single action */}
        <div className="flex justify-center">
          <Button
            onClick={() => onViewSubjects(institute.id)}
            className={`${theme === 'dark' ? 'bg-blue-500/20 border border-blue-400/30 text-blue-300 hover:bg-blue-500/30' : ''} h-12 px-8 rounded-xl`}
            variant={theme === 'dark' ? 'default' : 'outline'}
            size="lg"
          >
            <BookOpen className="h-5 w-5 mr-2" />
            View Subjects
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
