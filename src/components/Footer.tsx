import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Instagram, Send, Youtube, Globe, Heart, Sparkles, Zap, Code, Coffee, MessageCircle } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";

export const Footer = () => {
  const { theme } = useTheme();
  // External links (override via Vite env if present)
  const IG_URL = (import.meta as any).env?.VITE_INSTAGRAM_URL || "https://instagram.com/anujkumar_official";
  const TG_URL = (import.meta as any).env?.VITE_TELEGRAM_CHANNEL_URL || "https://t.me/anujkumar_official";
  const YT_URL = (import.meta as any).env?.VITE_YOUTUBE_URL || "https://youtube.com/@anujkumar_tech";
  const SITE_URL = (import.meta as any).env?.VITE_PORTFOLIO_URL || "https://anujkumar.tech";
  const WA_URL = (import.meta as any).env?.VITE_WHATSAPP_CHANNEL_URL || "https://whatsapp.com";

  return (
    <footer className={`relative overflow-hidden transition-all duration-500 ${
      theme === 'dark'
        ? 'bg-gradient-to-r from-gray-900 via-purple-900 to-gray-900 text-white'
        : 'bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 text-white'
    }`}>
      {/* Enhanced Background Effects */}
      <div className={`absolute inset-0 ${
        theme === 'dark'
          ? "bg-[url('data:image/svg+xml,%3Csvg%20width=%2760%27%20height=%2760%27%20viewBox=%270%200%2060%2060%27%20xmlns=%27http://www.w3.org/2000/svg%27%3E%3Cg%20fill=%27none%27%20fill-rule=%27evenodd%27%3E%3Cg%20fill=%27%239C92AC%27%20fill-opacity=%270.15%27%3E%3Ccircle%20cx=%2730%27%20cy=%2730%27%20r=%271%27/%3E%3C/g%3E%3C/g%3E%3C/svg%3E' )] opacity-30"
          : "bg-[url('data:image/svg+xml,%3Csvg%20width=%2760%27%20height=%2760%27%20viewBox=%270%200%2060%2060%27%20xmlns=%27http://www.w3.org/2000/svg%27%3E%3Cg%20fill=%27none%27%20fill-rule=%27evenodd%27%3E%3Cg%20fill=%27%236366F1%27%20fill-opacity=%270.1%27%3E%3Ccircle%20cx=%2730%27%20cy=%2730%27%20r=%271%27/%3E%3C/g%3E%3C/g%3E%3C/svg%3E' )] opacity-20"
      }`}></div>
      
      {/* Floating Science Elements for Dark Mode */}
      {theme === 'dark' && (
        <>
          <div className="absolute top-1/4 left-1/4 text-4xl opacity-20 animate-float-0 physics-element">⚛️</div>
          <div className="absolute top-1/3 right-1/4 text-3xl opacity-15 animate-float-1 chemistry-element">🧪</div>
          <div className="absolute bottom-1/3 left-1/3 text-5xl opacity-10 animate-float-2 biology-element">🧬</div>
          <div className="absolute top-1/2 right-1/3 text-2xl opacity-25 math-element">∞</div>
        </>
      )}

      {/* Aurora gradient overlays */}
      <div className="pointer-events-none absolute -inset-24 bg-gradient-to-r from-fuchsia-500/10 via-indigo-500/10 to-cyan-500/10 blur-3xl animate-gradient" />
      {/* Glow orbs */}
      <div className="pointer-events-none absolute -top-10 left-20 w-64 h-64 bg-purple-500/15 rounded-full blur-3xl animate-float-0" />
      <div className="pointer-events-none absolute bottom-10 right-28 w-72 h-72 bg-blue-500/15 rounded-full blur-3xl animate-float-1" />
      <div className="pointer-events-none absolute top-24 right-1/3 w-48 h-48 bg-pink-500/15 rounded-full blur-3xl animate-float-2" />
      {/* Twinkle stars */}
      <div className="pointer-events-none absolute top-8 left-8 w-1 h-1 bg-white/60 rounded-full animate-pulse" />
      <div className="pointer-events-none absolute top-16 left-1/2 w-1 h-1 bg-white/60 rounded-full animate-pulse animation-delay-300" />
      <div className="pointer-events-none absolute top-1/3 right-10 w-1 h-1 bg-white/60 rounded-full animate-pulse animation-delay-500" />

      <div className="relative container mx-auto px-6 py-16">
        {/* Main Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-12">
          {/* Brand Section */}
          <div className="text-center md:text-left group">
            <div className="flex items-center justify-center md:justify-start gap-4 mb-6">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-2xl transition-all duration-500 group-hover:scale-110 group-hover:rotate-12 ${
                theme === 'dark'
                  ? 'bg-gradient-to-br from-purple-500 via-blue-500 to-purple-600 shadow-purple-500/30'
                  : 'bg-gradient-to-br from-blue-500 via-indigo-600 to-purple-600 shadow-blue-500/30'
              }`}>
                {theme === 'dark' ? '⚗️' : '🎓'}
              </div>
              <div>
                <h3 className={`text-3xl font-black tracking-wide transition-all duration-300 ${
                  theme === 'dark'
                    ? 'hologram-text'
                    : 'bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent'
                }`}>
                  TESTER
                </h3>
                <p className={`text-sm font-semibold tracking-wider ${
                  theme === 'dark' ? 'text-purple-300' : 'text-blue-200'
                }`}>
                  {theme === 'dark' ? 'Quantum Learning Laboratory' : 'Professional Testing Platform'}
                </p>
              </div>
            </div>
            <p className={`leading-relaxed max-w-sm mx-auto md:mx-0 text-lg ${
              theme === 'dark' ? 'text-white/70' : 'text-gray-200'
            }`}>
              {theme === 'dark'
                ? 'Pioneering the future of education through quantum-enhanced learning protocols and neural assessment matrices.'
                : 'Empowering students with comprehensive test preparation, interactive learning, and progress tracking for academic success.'
              }
            </p>
          </div>

          {/* Owner Section - Ultra Pro Level */}
          <div className="text-center group">
            <div className="relative inline-block mb-6">
              {/* Subtle glow behind avatar */}
              <div className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr from-amber-400/20 via-orange-500/10 to-red-500/20 blur-2xl"></div>
              {/* Main Avatar */}
              <div className={`relative w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black shadow-2xl transition-all duration-700 group-hover:scale-125 group-hover:rotate-12 logo-3d ${
                theme === 'dark'
                  ? 'bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 shadow-orange-500/50'
                  : 'bg-gradient-to-br from-amber-400 via-orange-500 to-red-500 shadow-orange-500/40'
              }`}>
                {/* Brand logo inside the avatar (transparent) */}
                <img
                  src="https://imgvb.com/images/2025/09/07/4d396afcf420fb8b058443c82e62c305.png"
                  alt="TESTER logo"
                  className="relative z-10 w-14 h-14 object-contain"
                  referrerPolicy="no-referrer"
                />
                {/* Rotating Ring */}
                <div className={`absolute inset-0 rounded-full border-2 border-dashed animate-spin-slow ${
                  theme === 'dark' ? 'border-yellow-400/60' : 'border-yellow-400/60'
                }`} style={{ animationDuration: '20s' }}></div>
              </div>
              
              {/* Floating Icons */}
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center shadow-lg animate-bounce" style={{ animationDelay: '0.5s' }}>
                <Code className="w-4 h-4 text-white" />
              </div>
              <div className="absolute -bottom-2 -left-2 w-8 h-8 bg-gradient-to-br from-green-500 to-teal-500 rounded-full flex items-center justify-center shadow-lg animate-bounce" style={{ animationDelay: '1s' }}>
                <Coffee className="w-4 h-4 text-white" />
              </div>
              <div className="absolute top-2 -left-3 w-6 h-6 bg-gradient-to-br from-pink-500 to-rose-500 rounded-full flex items-center justify-center shadow-lg animate-bounce" style={{ animationDelay: '1.5s' }}>
                <Sparkles className="w-3 h-3 text-white" />
              </div>
            </div>
            
            <div className="space-y-4">
              <h4 className={`text-2xl font-black mb-3 transition-all duration-500 group-hover:scale-110 ${
                theme === 'dark'
                  ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 bg-clip-text text-transparent'
                  : 'bg-gradient-to-r from-amber-400 via-orange-500 to-red-500 bg-clip-text text-transparent'
              }`}>
                Created by Anuj Kumar
              </h4>
              {/* Founder badge */}
              <div className="flex justify-center">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r from-amber-400/20 to-red-500/20 border border-amber-400/40 text-amber-200 backdrop-blur-sm">
                  Founder
                </span>
              </div>
              
              <div className={`inline-block px-4 py-2 rounded-full backdrop-blur-sm border transition-all duration-300 ${
                theme === 'dark'
                  ? 'bg-white/10 border-white/20 text-white/90'
                  : 'bg-white/20 border-white/30 text-white'
              }`}>
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Zap className="w-4 h-4 text-yellow-400 animate-pulse" />
                  <span>{theme === 'dark' ? 'Quantum Engineer & Code Alchemist' : 'Platform Developer & Educator'}</span>
                </div>
              </div>
              
              <div className="flex items-center justify-center gap-2 text-base font-medium">
                <span className={theme === 'dark' ? 'text-purple-300' : 'text-purple-200'}>Crafted with</span>
                <div className="flex items-center gap-1">
                  <Heart className="h-5 w-5 text-red-400 animate-pulse" />
                  <Heart className="h-4 w-4 text-pink-400 animate-pulse" style={{ animationDelay: '0.2s' }} />
                  <Heart className="h-3 w-3 text-rose-400 animate-pulse" style={{ animationDelay: '0.4s' }} />
                </div>
                <span className={theme === 'dark' ? 'text-purple-300' : 'text-purple-200'}>& endless</span>
                <Coffee className="h-5 w-5 text-amber-400 animate-bounce" />
              </div>
            </div>
          </div>

          {/* Connect Section - Ultra Pro Level */}
          <div className="text-center md:text-right">
            <h4 className={`text-2xl font-bold mb-6 transition-all duration-300 ${
              theme === 'dark'
                ? 'bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent'
                : 'text-white'
            }`}>
              {theme === 'dark' ? '🌐 Neural Networks' : 'Connect With Us'}
            </h4>
            
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
              {/* Instagram */}
              <Button
                asChild
                className={`group relative overflow-hidden rounded-2xl h-14 transition-all duration-500 hover:scale-110 hover:rotate-3 ${
                  theme === 'dark'
                    ? 'bg-gradient-to-br from-pink-500 to-purple-600 text-white ring-1 ring-pink-300/40 hover:from-pink-600 hover:to-purple-700'
                    : 'bg-gradient-to-br from-pink-500 to-purple-600 text-white hover:from-pink-600 hover:to-purple-700'
                } shadow-2xl hover:shadow-pink-500/50`}
              >
                <a
                  href={IG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 h-full"
                >
                  <Instagram className="h-6 w-6 group-hover:animate-spin" />
                  <span className="font-bold">Instagram</span>
                  {/* Shine Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
                </a>
              </Button>

              {/* Telegram */}
              <Button
                asChild
                className={`group relative overflow-hidden rounded-2xl h-14 transition-all duration-500 hover:scale-110 hover:-rotate-3 ${
                  theme === 'dark'
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white ring-1 ring-blue-300/40 hover:from-blue-600 hover:to-cyan-600'
                    : 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white hover:from-blue-600 hover:to-cyan-600'
                } shadow-2xl hover:shadow-blue-500/50`}
              >
                <a
                  href={TG_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 h-full"
                >
                  <Send className="h-6 w-6 group-hover:animate-pulse" />
                  <span className="font-bold">Telegram</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
                </a>
              </Button>

              {/* WhatsApp */}
              <Button
                asChild
                className={`group relative overflow-hidden rounded-2xl h-14 transition-all duration-500 hover:scale-110 hover:rotate-2 ${
                  theme === 'dark'
                    ? 'bg-gradient-to-br from-green-500 to-emerald-600 text-white ring-1 ring-green-300/40 hover:from-green-600 hover:to-emerald-700'
                    : 'bg-gradient-to-br from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700'
                } shadow-2xl hover:shadow-green-500/50`}
              >
                <a
                  href={WA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 h-full"
                >
                  <MessageCircle className="h-6 w-6 group-hover:animate-pulse" />
                  <span className="font-bold">WhatsApp</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
                </a>
              </Button>

              {/* YouTube */}
              <Button
                asChild
                className={`group relative overflow-hidden rounded-2xl h-14 transition-all duration-500 hover:scale-110 hover:rotate-2 ${
                  theme === 'dark'
                    ? 'bg-gradient-to-br from-red-500 to-orange-500 text-white ring-1 ring-red-300/40 hover:from-red-600 hover:to-orange-600'
                    : 'bg-gradient-to-br from-red-500 to-orange-500 text-white hover:from-red-600 hover:to-orange-600'
                } shadow-2xl hover:shadow-red-500/50`}
              >
                <a
                  href={YT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 h-full"
                >
                  <Youtube className="h-6 w-6 group-hover:animate-bounce" />
                  <span className="font-bold">YouTube</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
                </a>
              </Button>

              {/* Website */}
              <Button
                asChild
                className={`group relative overflow-hidden rounded-2xl h-14 transition-all duration-500 hover:scale-110 hover:-rotate-2 ${
                  theme === 'dark'
                    ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white ring-1 ring-purple-300/40 hover:from-indigo-600 hover:to-purple-700'
                    : 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white hover:from-indigo-600 hover:to-purple-700'
                } shadow-2xl hover:shadow-purple-500/50`}
              >
                <a
                  href={SITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-3 h-full"
                >
                  <Globe className="h-6 w-6 group-hover:animate-spin" />
                  <span className="font-bold">Portfolio</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 translate-x-[-200%] group-hover:translate-x-[200%] transition-transform duration-1000"></div>
                </a>
              </Button>
            </div>
            
            {/* Call to Action */}
            <div className={`text-center p-4 rounded-2xl backdrop-blur-sm border transition-all duration-300 ${
              theme === 'dark'
                ? 'bg-white/5 border-white/20'
                : 'bg-white/20 border-white/30'
            }`}>
              <p className={`text-sm font-medium ${
                theme === 'dark' ? 'text-white/80' : 'text-white'
              }`}>
                {theme === 'dark'
                  ? '🚀 Join the quantum revolution in education!'
                  : '🚀 Follow for updates, tutorials & more!'
                }
              </p>
            </div>
          </div>
        </div>

        {/* 3D Neon Divider */}
        <div className="relative my-8 h-4">
          {/* Core neon rail */}
          <div className={`absolute inset-x-0 top-1/2 -translate-y-1/2 h-[4px] rounded-full shadow-2xl ${
            theme === 'dark'
              ? 'bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 shadow-[0_0_18px_rgba(168,85,247,0.55)]'
              : 'bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 shadow-[0_0_16px_rgba(99,102,241,0.45)]'
          }`} />
          {/* Inner highlight */}
          <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 h-[2px] rounded-full bg-white/70 opacity-70" />
          {/* Subtle bottom falloff shadow for 3D depth */}
          <div className={`absolute inset-x-0 top-[calc(50%+3px)] h-3 blur-md ${
            theme === 'dark' ? 'bg-black/40' : 'bg-black/20'
          }`} />
        </div>

        {/* Enhanced Bottom Section */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left space-y-2">
            <p className={`font-semibold ${
              theme === 'dark'
                ? 'bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent'
                : 'text-white'
            }`}>
              © 2025 TESTER Platform. All rights reserved.
            </p>
            <p className={`text-sm flex items-center justify-center md:justify-start gap-2 ${
              theme === 'dark' ? 'text-purple-200' : 'text-gray-200'
            }`}>
              <span>Crafted with quantum precision by</span>
              <span className={`font-bold ${
                theme === 'dark'
                  ? 'bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent'
                  : 'text-yellow-300'
              }`}>Anuj Kumar</span>
              <Sparkles className="w-4 h-4 text-yellow-400 animate-pulse" />
            </p>
          </div>

          <div className={`flex items-center gap-6 text-sm ${
            theme === 'dark' ? 'text-white/70' : 'text-gray-300'
          }`}>
            <button className="hover:text-white transition-colors cursor-pointer">Privacy Policy</button>
            <div className="w-1 h-1 bg-current rounded-full"></div>
            <button className="hover:text-white transition-colors cursor-pointer">Terms of Service</button>
            <div className="w-1 h-1 bg-current rounded-full"></div>
            <button className="hover:text-white transition-colors cursor-pointer">Support</button>
          </div>
        </div>
      </div>

      {/* Enhanced Decorative Elements - 3D rail at top */}
      <div className="absolute top-0 left-0 w-full h-3">
        <div className={`absolute inset-x-0 top-0 h-[2px] rounded-lg ${
          theme === 'dark'
            ? 'bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 shadow-[0_0_14px_rgba(147,51,234,0.5)]'
            : 'bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 shadow-[0_0_12px_rgba(99,102,241,0.45)]'
        }`} />
        <div className="absolute inset-x-0 top-[2px] h-px bg-white/30" />
      </div>
      
      {/* Animated Bottom Accent */}
      <div className={`absolute bottom-0 left-0 w-full h-1 animate-pulse ${
        theme === 'dark'
          ? 'bg-gradient-to-r from-transparent via-purple-400/40 to-transparent'
          : 'bg-gradient-to-r from-transparent via-white/30 to-transparent'
      }`} />
    </footer>
  );
};
