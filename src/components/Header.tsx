import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LogoSVG, LogoDark } from "@/components/Logo";
import AnimatedLogo from "@/components/AnimatedLogo";
import { useTheme } from "@/contexts/ThemeContext";
import { 
  Home, 
  BookOpen, 
  BarChart3, 
  User, 
  Settings,
  LogOut,
  Bell
} from "lucide-react";
import { useState, useEffect } from "react";

interface HeaderProps {
  currentPage?: string;
  showNavigation?: boolean;
}

export const Header = ({ currentPage = '', showNavigation = true }: HeaderProps) => {
  const { theme } = useTheme();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    // Get user from localStorage
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('temp_user');
    window.location.href = '/';
  };

  const navigationItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/tests', label: 'Tests', icon: BookOpen },
    { path: '/progress', label: 'Progress', icon: BarChart3 },
    { path: '/profile', label: 'Profile', icon: User },
    { path: '/admin', label: 'Admin', icon: Settings },
  ];

  return (
    <header className={`transition-all duration-500 shadow-elegant ${
      theme === 'dark'
        ? 'bg-gradient-to-r from-gray-900 via-purple-900 to-gray-900 text-white'
        : 'bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white'
    }`}>
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center group relative">
            <AnimatedLogo size="lg" showText={true} glowStrength="strong" className="transition-transform duration-500" />
          </Link>

          {/* Navigation */}
          {showNavigation && (
            <nav className="hidden md:flex items-center space-x-6">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.path;
                
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md transition-colors ${
                      isActive 
                        ? 'bg-white/20 text-white' 
                        : 'text-primary-foreground/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Right Side Actions */}
          <div className="flex items-center gap-4">
            {/* Notifications */}
            {user && (
              <Button
                variant="ghost"
                size="sm"
                className={`hover:bg-white/10 ${theme === 'dark' ? 'text-white border border-white/20 rounded-full' : 'text-primary-foreground'}`}
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('open-notifications'))
                }}
              >
                <Bell className="h-4 w-4" />
              </Button>
            )}

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* User Menu */}
            {user ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:block text-right">
                  <div className="text-sm font-medium">{user.name}</div>
                  <div className="text-xs text-primary-foreground/70">Level {user.level}</div>
                </div>
                <Button
                  onClick={() => {
                    const ok = window.confirm('Are you sure you want to logout?');
                    if (ok) handleLogout();
                  }}
                  variant="ghost"
                  size="sm"
                  className={`hover:bg-white/10 ${theme === 'dark' ? 'text-white border border-white/20 rounded-full' : 'text-primary-foreground'}`}
                >
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Link to="/">
                <Button variant="secondary" size="sm">
                  Login
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Navigation */}
        {showNavigation && (
          <nav className="md:hidden mt-4 pt-4 border-t border-white/20">
            <div className="flex flex-wrap gap-2">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentPage === item.path;
                
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                      isActive 
                        ? 'bg-white/20 text-white' 
                        : 'text-primary-foreground/80 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
};