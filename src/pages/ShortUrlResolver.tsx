import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, ExternalLink } from "lucide-react";
import { urlShortenerService } from "@/services/urlShortener";

const ShortUrlResolver = () => {
  const { shortCode } = useParams<{ shortCode: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const resolveUrl = async () => {
      if (!shortCode) {
        setError("Invalid short URL");
        setLoading(false);
        return;
      }

      try {
        const originalUrl = await urlShortenerService.resolveShortUrl(shortCode);
        
        if (originalUrl) {
          // Redirect to the original URL
          window.location.href = originalUrl;
        } else {
          setError("Short URL not found or expired");
        }
      } catch (err) {
        console.error("Error resolving short URL:", err);
        setError("Failed to resolve short URL");
      } finally {
        setLoading(false);
      }
    };

    resolveUrl();
  }, [shortCode]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Loader2 className="h-8 w-8 text-white animate-spin" />
            </div>
            <CardTitle className="text-2xl">Redirecting...</CardTitle>
            <p className="text-muted-foreground">
              Please wait while we redirect you to your destination.
            </p>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-hero flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-red-400 to-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="h-8 w-8 text-white" />
            </div>
            <CardTitle className="text-2xl">Link Not Found</CardTitle>
            <p className="text-muted-foreground">
              The short link you're looking for doesn't exist or has expired.
            </p>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <div className="mt-4 text-center">
              <button
                onClick={() => window.location.href = '/'}
                className="text-primary hover:underline flex items-center gap-2 mx-auto"
              >
                <ExternalLink className="h-4 w-4" />
                Go to Homepage
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null; // This should not render as we redirect immediately
};

export default ShortUrlResolver;