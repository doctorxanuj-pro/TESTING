import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

interface StatsCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  variant?: "default" | "success" | "warning" | "primary";
}

export const StatsCard = ({ title, value, description, icon: Icon, variant = "default" }: StatsCardProps) => {
  const { theme } = useTheme();

  const getVariantStyles = () => {
    const baseStyle = theme === 'dark' 
      ? 'backdrop-blur-lg border transition-all duration-500 hover:scale-105'
      : 'transition-all duration-300 hover:scale-105';

    switch (variant) {
      case "success":
        return theme === 'dark'
          ? `${baseStyle} futuristic-card bg-green-500/10 border-green-400/30 hover:border-green-400/50`
          : `${baseStyle} pro-card bg-gradient-to-br from-green-500/10 to-green-400/5 border-green-400/20 shadow-lg hover:shadow-green-500/20`;
      case "warning":
        return theme === 'dark'
          ? `${baseStyle} futuristic-card bg-cyan-500/10 border-cyan-400/30 hover:border-cyan-400/50`
          : `${baseStyle} pro-card bg-gradient-to-br from-cyan-500/10 to-cyan-400/5 border-cyan-400/20 shadow-lg hover:shadow-cyan-500/20`;
      case "primary":
        return theme === 'dark'
          ? `${baseStyle} futuristic-card bg-purple-500/10 border-purple-400/30 hover:border-purple-400/50`
          : `${baseStyle} pro-card bg-gradient-to-br from-purple-500/10 to-purple-400/5 border-purple-400/20 shadow-lg hover:shadow-purple-500/20`;
      default:
        return theme === 'dark'
          ? `${baseStyle} futuristic-card bg-blue-500/10 border-blue-400/30 hover:border-blue-400/50`
          : `${baseStyle} pro-card bg-gradient-to-br from-blue-500/10 to-blue-400/5 border-blue-400/20 shadow-lg hover:shadow-blue-500/20`;
    }
  };

  const getIconStyles = () => {
    switch (variant) {
      case "success":
        return theme === 'dark' ? 'text-green-400' : 'text-green-600';
      case "warning":
        return theme === 'dark' ? 'text-cyan-400' : 'text-cyan-600';
      case "primary":
        return theme === 'dark' ? 'text-purple-400' : 'text-purple-600';
      default:
        return theme === 'dark' ? 'text-blue-400' : 'text-blue-600';
    }
  };

  const getTitleStyles = () => {
    return theme === 'dark'
      ? 'text-white/70 font-semibold text-sm'
      : 'text-muted-foreground font-medium text-sm';
  };

  const getValueStyles = () => {
    return theme === 'dark'
      ? 'text-white font-black text-3xl'
      : 'text-foreground font-bold text-2xl';
  };

  const getDescriptionStyles = () => {
    return theme === 'dark'
      ? 'text-white/50 text-xs font-medium'
      : 'text-muted-foreground text-xs';
  };

  return (
    <Card className={`${getVariantStyles()} group`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className={getTitleStyles()}>
          {title}
        </CardTitle>
        <div className={`relative ${
          theme === 'dark' ? 'group-hover:scale-125 group-hover:rotate-12' : 'group-hover:scale-110'
        } transition-all duration-300`}>
          <Icon className={`h-6 w-6 ${getIconStyles()} relative z-10`} />
          {theme === 'dark' && (
            <div className={`absolute inset-0 ${getIconStyles()} opacity-30 blur-sm animate-pulse`}>
              <Icon className="h-6 w-6" />
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className={`${getValueStyles()} mb-2 group-hover:scale-110 transition-transform duration-300`}>
          {value}
        </div>
        {description && (
          <p className={getDescriptionStyles()}>
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
};