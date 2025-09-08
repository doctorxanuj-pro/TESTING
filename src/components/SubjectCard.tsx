import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen } from "lucide-react";

interface SubjectCardProps {
  subject: {
    id: string;
    name: string;
    icon: string;
    test_count: number;
  };
  onViewTests: (subjectId: string) => void;
}

export const SubjectCard = ({ subject, onViewTests }: SubjectCardProps) => {
  return (
    <Card className="group hover:shadow-card transition-all duration-300 hover:scale-105 border-0 bg-gradient-secondary futuristic-card periodic-glow">
      <CardHeader className="pb-2 relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-2xl">{subject.icon}</div>
            <h3 className="font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
              {subject.name}
            </h3>
          </div>
          <Badge variant="secondary" className="bg-primary/10 text-primary">
            {subject.test_count} Tests
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-2 pb-4 relative z-10">
        <div className="flex items-center">
          <Button 
            variant="gradient" 
            size="sm"
            onClick={() => onViewTests(subject.id)}
            className="group-hover:shadow-glow w-full sm:w-auto"
          >
            <BookOpen className="h-4 w-4" />
            View Tests
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
