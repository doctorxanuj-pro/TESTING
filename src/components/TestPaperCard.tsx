
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Eye, Download, Play, Calendar, Clock } from "lucide-react";
import { format } from "date-fns";

interface TestPaperCardProps {
  testPaper: {
    id: string;
    title: string;
    type: string;
    date: string | null;
    has_view: boolean;
    has_download: boolean;
    has_attempt: boolean;
    pdf_url: string | null;
  };
  onView?: (testPaperId: string) => void;
  onDownload?: (testPaperId: string) => void;
  onAttempt?: (testPaperId: string) => void;
}

export const TestPaperCard = ({ testPaper, onView, onDownload, onAttempt }: TestPaperCardProps) => {
  const getTypeColor = (type: string) => {
    switch (type.toLowerCase()) {
      case "mock": return "bg-warning/10 text-warning";
      case "previous": return "bg-success/10 text-success";
      case "practice": return "bg-primary/10 text-primary";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <Card className="group hover:shadow-card transition-all duration-300 hover:scale-[1.02] border-0 bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
              {testPaper.title}
            </h4>
            <div className="flex items-center gap-3 mt-2">
              <Badge className={getTypeColor(testPaper.type)}>
                {testPaper.type}
              </Badge>
              {testPaper.date && (
                <div className="flex items-center gap-1 text-muted-foreground text-sm">
                  <Calendar className="h-3 w-3" />
                  <span>{format(new Date(testPaper.date), 'MMM dd, yyyy')}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {testPaper.has_view && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onView?.(testPaper.id)}
              className="flex-1 min-w-0"
            >
              <Eye className="h-4 w-4" />
              <span className="hidden sm:inline ml-1">View</span>
            </Button>
          )}
          {testPaper.has_download && testPaper.pdf_url && (
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => onDownload?.(testPaper.id)}
              className="flex-1 min-w-0"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline ml-1">Download</span>
            </Button>
          )}
          {testPaper.has_attempt && (
            <Button 
              variant="gradient" 
              size="sm"
              onClick={() => onAttempt?.(testPaper.id)}
              className="flex-1 min-w-0 group-hover:shadow-glow"
            >
              <Play className="h-4 w-4" />
              <span className="ml-1">START</span>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
