import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { X, Send, ExternalLink, MessageCircle, Minimize2 } from "lucide-react";

// Channel URLs (override with env vars if available)
const TELEGRAM_CHANNEL_URL = (import.meta as any).env?.VITE_TELEGRAM_CHANNEL_URL || "https://t.me/TESTERANUJ";
const WHATSAPP_CHANNEL_URL = (import.meta as any).env?.VITE_WHATSAPP_CHANNEL_URL || "https://whatsapp.com";

export const TelegramPopup = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    // Respect snooze interval
    try {
      const untilStr = localStorage.getItem("promoPopupHiddenUntil");
      if (untilStr) {
        const until = Number(untilStr);
        if (Number.isFinite(until) && Date.now() < until) {
          return; // still snoozed
        }
      }
    } catch {}

    // Show popup after 3 seconds on page load
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  const snooze = (hours = 12) => {
    try {
      const until = Date.now() + hours * 60 * 60 * 1000;
      localStorage.setItem("promoPopupHiddenUntil", String(until));
    } catch {}
  };

  const handleClose = () => {
    setIsVisible(false);
    snooze(12);
  };

  const handleMinimize = () => {
    setIsMinimized(true);
  };

  const handleJoinTelegram = () => {
    window.open(TELEGRAM_CHANNEL_URL, '_blank', 'noopener');
    snooze(24);
    setIsVisible(false);
  };

  const handleJoinWhatsApp = () => {
    window.open(WHATSAPP_CHANNEL_URL, '_blank', 'noopener');
    snooze(24);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <>
      {/* Minimized State */}
      {isMinimized && (
        <div className="fixed bottom-4 right-4 z-50">
          <Button
            onClick={() => setIsMinimized(false)}
            className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-300 animate-bounce"
          >
            <Send className="h-6 w-6 text-white" />
          </Button>
        </div>
      )}

      {/* Full Popup */}
      {!isMinimized && (
        <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-4 duration-500">
          <Card className="w-[320px] shadow-2xl border-0 overflow-hidden rounded-3xl">
            <CardContent className="p-0">
              {/* Header */}
              <div className="relative text-white p-4">
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 animate-gradient" />
                <div className="relative flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur">
                      <Send className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-lg leading-tight">Join Our Community</h3>
                      <p className="text-white/80 text-xs">Instant updates • Tips • Exclusives</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      onClick={handleMinimize}
                      variant="ghost"
                      size="sm"
                      className="text-white hover:bg-white/20 w-8 h-8 p-0"
                      aria-label="Minimize"
                    >
                      <Minimize2 className="h-4 w-4" />
                    </Button>
                    <Button
                      onClick={handleClose}
                      variant="ghost"
                      size="sm"
                      className="text-white hover:bg-white/20 w-8 h-8 p-0"
                      aria-label="Close"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="p-5 bg-gradient-to-br from-slate-50 to-indigo-50">
                <div className="text-center mb-5">
                  <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
                    <Send className="h-7 w-7 text-indigo-600" />
                  </div>
                  <h4 className="font-extrabold text-slate-900 text-lg">Stay Connected!</h4>
                  <p className="text-slate-600 text-xs leading-relaxed">
                    Get instant notifications about new test papers, study tips, and exclusive content.
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <span>New test papers notifications</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <span>Study tips and strategies</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <span>Exclusive learning content</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 mt-5">
                  <Button
                    onClick={handleJoinTelegram}
                    className="justify-between bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-600 hover:to-blue-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 h-10 text-sm"
                  >
                    <span className="flex items-center gap-2"><Send className="h-4 w-4" /> Join Telegram</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    onClick={handleJoinWhatsApp}
                    className="justify-between bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 h-10 text-sm"
                  >
                    <span className="flex items-center gap-2"><MessageCircle className="h-4 w-4" /> Join WhatsApp</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Button>

                  <Button
                    onClick={handleClose}
                    variant="outline"
                    className="h-10 text-sm"
                  >
                    Later
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
};
