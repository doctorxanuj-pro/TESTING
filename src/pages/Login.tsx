import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, CheckCircle, AlertCircle, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const Login = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userData, setUserData] = useState<any>(null);

  const token = searchParams.get('token');

  useEffect(() => {
    if (token) {
      verifyToken();
    } else {
      setError('No login token provided. Please use the link from Telegram bot.');
    }
  }, [token]);

  const verifyToken = async () => {
    if (!token) return;

    setLoading(true);
    setError('');

    const callVerify = async (base: string) => {
      const url = `${base}?token=${encodeURIComponent(token)}`;
      const resp = await fetch(url, { headers: { 'accept': 'application/json' } });
      // Try to parse JSON; if HTML (404) throw to fallback
      const text = await resp.text();
      let json: any;
      try { json = JSON.parse(text); } catch { throw new Error(`Non-JSON from ${base}: ${resp.status}`); }
      return json;
    };

    try {
      // Verify via Netlify function — try redirects alias, then direct path
      let json: any | null = null;
      const bases = [
        '/api/verify-token',
        '/.netlify/functions/verify-token',
      ];
      for (const base of bases) {
        try {
          json = await callVerify(base);
          break;
        } catch (e) {
          // try next
          continue;
        }
      }
      if (!json) throw new Error('verify_endpoint_unreachable');

      if (!json.ok) {
        setError('Invalid or expired token. Please get a new token from the Telegram bot.');
        setLoading(false);
        return;
      }

      const verifiedUserId = json.user_id as number;

      // Check if user already exists
      const { data: existingUser, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('telegram_id', verifiedUserId)
        .maybeSingle();

      if (userError && userError.code && userError.code !== 'PGRST116') {
        console.error('Supabase users query error:', userError);
        setError('Database error while checking your account. Please try again later.');
        setLoading(false);
        return;
      }

      if (existingUser) {
        // User exists, login directly
        setUserData(existingUser);
        setSuccess('Login successful! Redirecting to dashboard...');
        localStorage.setItem('user', JSON.stringify(existingUser));
        setTimeout(() => navigate('/dashboard'), 1500);
      } else {
        // Create profile automatically using Telegram details, then show setup screen
        const tgName = decodeURIComponent(searchParams.get('tg_name') || '').trim();
        const tgUsername = decodeURIComponent(searchParams.get('tg_username') || '').trim();
        const defaultName = tgName || (tgUsername ? `@${tgUsername}` : 'Telegram User');

        const { data: newUser, error: insertErr } = await supabase
          .from('users')
          .insert({ telegram_id: verifiedUserId, name: defaultName, level: 1, xp: 0, photo_url: '' })
          .select('*')
          .single();

        if (!insertErr && newUser) {
          setUserData(newUser);
          localStorage.setItem('user', JSON.stringify(newUser));
        } else {
          // Fallback to temp user in case of insert permission issues
          const fallback = { telegram_id: verifiedUserId, name: defaultName };
          localStorage.setItem('temp_user', JSON.stringify(fallback));
          localStorage.setItem('user', JSON.stringify({ id: 0, ...fallback, level: 1, xp: 0 }));
        }

        setSuccess('Token verified! Please complete your profile setup.');
        setTimeout(() => navigate('/profile?setup=true'), 800);
      }
    } catch (err) {
      console.error('Token verification error:', err);
      setError('An error occurred during verification. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Send className="h-8 w-8 text-white" />
          </div>
          <CardTitle className="text-2xl">Telegram Login</CardTitle>
          <p className="text-muted-foreground">
            Verifying your login token...
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          {!loading && error && (
            <div className="space-y-4">
              <div className="text-center text-sm text-muted-foreground">
                <p>To get a new login token:</p>
                <ol className="list-decimal list-inside mt-2 space-y-1">
                  <li>Open Telegram and find our bot</li>
                  <li>Send /start command</li>
                  <li>Join all required channels</li>
                  <li>Get your new login link</li>
                </ol>
              </div>
              <Button onClick={handleRetry} className="w-full">
                Back to Home
              </Button>
            </div>
          )}

          {!loading && success && (
            <div className="text-center text-sm text-muted-foreground">
              <p>You will be redirected automatically...</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;