import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";

export const ThemeToggle = () => {
    const { theme, toggleTheme } = useTheme();

    return (
        <Button
            onClick={toggleTheme}
            variant="outline"
            size="sm"
            className="rounded-full w-10 h-10 p-0 border-2 hover:scale-110 transition-all duration-200 bg-background/80 backdrop-blur-sm border-border hover:border-primary hover:bg-primary/10"
        >
            {theme === 'light' ? (
                <Moon className="h-4 w-4 text-foreground" />
            ) : (
                <Sun className="h-4 w-4 text-foreground" />
            )}
            <span className="sr-only">Toggle theme</span>
        </Button>
    );
};
