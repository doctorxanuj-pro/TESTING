import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { X, Send, ExternalLink, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface VerificationPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (userData: any) => void;
}

export const VerificationPopup = ({ isOpen, onClose, onSuccess }: VerificationPopupProps) => {
  const [step, setStep] = useState<'telegram' | 'token' | 'profile'>('telegram');
  const [token, setToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [userData, setUserData] = useState<any>(null);
  const [profileData, setProfileData] = useState({
    name: '',
    class: '',
    exam: '',
    photo: null as File | null
  });

  // Reset state when popup opens
  useEffect(() => {
    if (isOpen) {
      setStep('telegram');
      setToken('');
      setError('');
      setUserData(null);
      setProfileData({ name: '', class: '', exam: '', photo: null });
    }
  }, [isOpen]);

  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Verify token via secure Netlify Function (server-side)
      const resp = await fetch(`/api/verify-token?token=${encodeURIComponent(token)}`);
      const json = await resp.json();
      if (!json.ok) {
        setError('Invalid or expired token. Please try again.');
        setLoading(false);
        return;
      }

      const verifiedUserId = json.user_id as number;

      // Check if user already exists
      const { data: existingUser, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('telegram_id', verifiedUserId)
        .single();

      if (existingUser) {
        // User exists, login directly
        setUserData(existingUser);
        onSuccess(existingUser);
        onClose();
      } else {
        // New user, need to create profile
        setUserData({ telegram_id: verifiedUserId });
        setStep('profile');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Token verification error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let photoUrl = null;
      
      // Upload photo if provided
      if (profileData.photo) {
        const fileExt = profileData.photo.name.split('.').pop();
        const fileName = `${userData.telegram_id}_${Date.now()}.${fileExt}`;
        
        const { data: uploadData, error: uploadError } = await supabase.storage
          .from('user-photos')
          .upload(fileName, profileData.photo);

        if (uploadError) {
          throw uploadError;
        }

        const { data: { publicUrl } } = supabase.storage
          .from('user-photos')
          .getPublicUrl(fileName);
        
        photoUrl = publicUrl;
      }

      // Create user profile
      const { data: newUser, error: createError } = await supabase
        .from('users')
        .insert([
          {
            telegram_id: userData.telegram_id,
            name: profileData.name,
            class: profileData.class,
            exam: profileData.exam,
            photo_url: photoUrl,
            xp: 0,
            level: 1,
            created_at: new Date().toISOString()
          }
        ])
        .select()
        .single();

      if (createError) {
        throw createError;
      }

      onSuccess(newUser);
      onClose();
    } catch (err) {
      setError('Failed to create profile. Please try again.');
      console.error('Profile creation error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfileData(prev => ({ ...prev, photo: file }));
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="h-5 w-5 text-blue-500" />
            {step === 'telegram' && 'Telegram Verification'}
            {step === 'token' && 'Enter Login Token'}
            {step === 'profile' && 'Complete Your Profile'}
          </DialogTitle>
        </DialogHeader>

        {step === 'telegram' && (
          <div className="space-y-4">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Telegram Verification Required</h3>
              <p className="text-sm text-muted-foreground">
                To access TESTER, you need to verify through our Telegram bot first.
              </p>
            </div>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Steps to verify:</strong>
                <ol className="list-decimal list-inside mt-2 space-y-1 text-sm">
                  <li>Open Telegram and search for our bot</li>
                  <li>Send /start command to the bot</li>
                  <li>Join all required channels</li>
                  <li>Get your login token</li>
                  <li>Enter the token below</li>
                </ol>
              </AlertDescription>
            </Alert>

            <div className="flex gap-2">
              <Button
                onClick={() => setStep('token')}
                className="flex-1"
              >
                I Have My Token
              </Button>
              <Button
                variant="outline"
                onClick={() => window.open('https://t.me/your_bot_username', '_blank')}
              >
                <ExternalLink className="h-4 w-4" />
                Open Bot
              </Button>
            </div>
          </div>
        )}

        {step === 'token' && (
          <form onSubmit={handleTokenSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="token">Login Token</Label>
              <Input
                id="token"
                type="text"
                placeholder="Enter your token here..."
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
              <p className="text-xs text-muted-foreground">
                Get this token from our Telegram bot after verification
              </p>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep('telegram')}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={loading || !token.trim()}
                className="flex-1"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Verify Token
              </Button>
            </div>
          </form>
        )}

        {step === 'profile' && (
          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your full name"
                value={profileData.name}
                onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="class">Class/Grade</Label>
              <Input
                id="class"
                type="text"
                placeholder="e.g., 10th, 12th, B.Tech"
                value={profileData.class}
                onChange={(e) => setProfileData(prev => ({ ...prev, class: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="exam">Target Exam</Label>
              <Input
                id="exam"
                type="text"
                placeholder="e.g., JEE, NEET, UPSC"
                value={profileData.exam}
                onChange={(e) => setProfileData(prev => ({ ...prev, exam: e.target.value }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="photo">Profile Photo (Optional)</Label>
              <Input
                id="photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep('token')}
                className="flex-1"
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={loading || !profileData.name.trim()}
                className="flex-1"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Complete Profile
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};