import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    BookOpen,
    Target,
    TrendingUp,
    Users,
    FileText,
    Clock,
    CheckCircle,
    BarChart3,
    Zap,
    Shield,
    Smartphone,
    Globe,
    ArrowLeft,
    Star
} from "lucide-react";
import { Link } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { useTheme } from "@/contexts/ThemeContext";

const Features = () => {
    const { theme } = useTheme();
    const features = [
        {
            icon: BookOpen,
            title: "Subject Management",
            description: "Organize your content with custom subjects and intuitive icons. Easy categorization for better learning structure.",
            benefits: ["Custom subject icons", "Hierarchical organization", "Quick navigation"]
        },
        {
            icon: FileText,
            title: "Test Paper Management",
            description: "Create and manage different types of tests: Practice, Mock, and Previous Year papers with full control.",
            benefits: ["Multiple test types", "PDF integration", "Permission control"]
        },
        {
            icon: Target,
            title: "Professional Testing Interface",
            description: "Full-screen immersive testing experience with advanced navigation and progress tracking.",
            benefits: ["Question navigation", "Progress indicators", "Skip functionality"]
        },
        {
            icon: Clock,
            title: "Smart Timer Management",
            description: "Real-time countdown with automatic stop on completion. Track time spent on each test accurately.",
            benefits: ["Real-time countdown", "Auto-stop on completion", "Time analytics"]
        },
        {
            icon: CheckCircle,
            title: "Detailed Results & Analytics",
            description: "Comprehensive scoring with question-by-question review and performance metrics.",
            benefits: ["Score breakdown", "Question review", "Performance insights"]
        },
        {
            icon: BarChart3,
            title: "Progress Tracking",
            description: "Monitor learning progress with visual indicators and achievement system.",
            benefits: ["Visual progress", "Achievement badges", "Learning analytics"]
        },
        {
            icon: Shield,
            title: "Admin Control Panel",
            description: "Secure admin interface with password protection for complete platform management.",
            benefits: ["Password protected", "Full control", "User management"]
        },
        {
            icon: Smartphone,
            title: "Responsive Design",
            description: "Perfect experience across all devices - desktop, tablet, and mobile.",
            benefits: ["Mobile-first", "Touch-friendly", "Cross-platform"]
        },
        {
            icon: Zap,
            title: "Modern Technology Stack",
            description: "Built with React 18, TypeScript, and Supabase for performance and scalability.",
            benefits: ["React 18", "TypeScript", "Supabase backend"]
        }
    ];

    const stats = [
        { label: "Test Types", value: "3", description: "Practice, Mock, Previous Year" },
        { label: "Question Types", value: "Multiple Choice", description: "With explanations" },
        { label: "Navigation", value: "Visual", description: "Numbered question system" },
        { label: "Results Export", value: "New Tab", description: "Shareable format" }
    ];

    return (
        <div className={`min-h-screen transition-all duration-300 ${
            theme === 'dark' 
              ? 'bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900' 
              : 'bg-gradient-to-br from-blue-50 to-indigo-100'
        }`}>
            {/* Header */}
            <div className={`${theme === 'dark' ? 'bg-gradient-to-r from-gray-900 via-purple-900 to-gray-900 text-white' : 'bg-gradient-hero text-white'}`}>
                <div className="container mx-auto px-4 py-8">
                    <div className="text-center">
                        <Link to="/">
                            <Button variant="secondary" size="sm" className="mb-6">
                                <ArrowLeft className="h-4 w-4 mr-2" />
                                Back to Home
                            </Button>
                        </Link>
                        <h1 className={`text-5xl md:text-6xl font-bold mb-6 ${theme === 'dark' ? 'hologram-text' : ''}`}>
                            Platform Features
                        </h1>
                        <p className={`text-xl md:text-2xl max-w-3xl mx-auto ${theme === 'dark' ? 'text-white/80' : 'text-white/90'}`}>
                            Discover the powerful capabilities that make TESTER the ultimate testing platform
                        </p>
                    </div>
                </div>
            </div>

            {/* Stats Section */}
            <div className="container mx-auto px-4 py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-16">
                    {stats.map((stat, index) => (
                        <Card key={index} className={`text-center border-0 shadow-lg backdrop-blur-sm transition-all duration-300 ${
                            theme === 'dark' ? 'futuristic-card bg-white/5' : 'bg-white/80'
                        }`}>
                            <CardContent className="p-6">
                                <div className={`text-3xl font-bold mb-2 ${theme === 'dark' ? 'text-purple-300' : 'text-primary'}`}>{stat.value}</div>
                                <div className={`text-lg font-semibold mb-1 ${theme === 'dark' ? 'text-white' : 'text-gray-800'}`}>{stat.label}</div>
                                <div className={`${theme === 'dark' ? 'text-white/70' : 'text-gray-600'}`}>{stat.description}</div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Features Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
                    {features.map((feature, index) => (
                        <Card key={index} className={`border-0 shadow-lg hover:shadow-2xl transition-all duration-300 backdrop-blur-sm ${
                            theme === 'dark' ? 'futuristic-card bg-white/5' : 'bg-white/90'
                        }`}>
                            <CardHeader className="text-center pb-4">
                                <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${theme === 'dark' ? 'bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-purple-400/30' : 'bg-primary/10'}`}>
                                    <feature.icon className={`h-8 w-8 ${theme === 'dark' ? 'text-purple-300' : 'text-primary'}`} />
                                </div>
                                <CardTitle className={`${theme === 'dark' ? 'text-white' : 'text-gray-900'} text-xl font-bold`}>{feature.title}</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <p className={`${theme === 'dark' ? 'text-white/70' : 'text-gray-600'} text-center`}>{feature.description}</p>
                                <div className="space-y-2">
                                    {feature.benefits.map((benefit, idx) => (
                                        <div key={idx} className="flex items-center gap-2 text-sm">
                                            <Star className={`h-4 w-4 ${theme === 'dark' ? 'text-purple-300' : 'text-primary'}`} />
                                            <span className={`${theme === 'dark' ? 'text-white/80' : 'text-gray-700'}`}>{benefit}</span>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* CTA Section */}
                <div className="text-center">
                    <Card className={`border-0 shadow-xl ${theme === 'dark' ? 'bg-gradient-to-r from-purple-600/40 via-indigo-600/40 to-blue-600/40 text-white backdrop-blur-md' : 'bg-gradient-to-r from-primary to-blue-600 text-white'}`}>
                        <CardContent className="p-12">
                            <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
                            <p className={`text-xl mb-8 ${theme === 'dark' ? 'text-white/80' : 'text-white/90'}`}>
                                Experience the power of professional testing with TESTER
                            </p>
                            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                <Link to="/dashboard">
                                    <Button variant={theme === 'dark' ? 'outline' : 'secondary'} size="lg" className="text-lg px-8 py-4">
                                        <BookOpen className="h-5 w-5 mr-2" />
                                        Start Learning
                                    </Button>
                                </Link>
                                <Link to="/admin">
                                    <Button
                                        variant="outline"
                                        size="lg"
                                        className={`text-lg px-8 py-4 ${
                                            theme === 'dark'
                                                ? 'border-white/30 text-white hover:bg-white/20'
                                                : 'bg-white/20 border-white/40 text-white hover:bg-white/30 backdrop-blur-md shadow-[0_8px_24px_rgba(255,255,255,0.18)]'
                                        }`}
                                    >
                                        <Shield className="h-5 w-5 mr-2" />
                                        Admin Panel
                                    </Button>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <Footer />
        </div>
    );
};

export default Features;
