import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { testSupabaseConnection } from '@/integrations/supabase/test-connection';

export function SupabaseConnectionTest() {
  const [status, setStatus] = useState<{
    success?: boolean;
    message?: string;
    loading?: boolean;
    error?: any;
  }>({ loading: false });

  const testConnection = async () => {
    setStatus({ loading: true });
    try {
      const result = await testSupabaseConnection();
      setStatus({
        success: result.success,
        message: result.message,
        loading: false,
        error: result.error
      });
    } catch (error) {
      setStatus({
        success: false,
        message: 'अनपेक्षित त्रुटि हुई',
        loading: false,
        error
      });
    }
  };

  useEffect(() => {
    // Test connection on component mount
    testConnection();
  }, []);

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle>Supabase कनेक्शन स्टेटस</CardTitle>
        <CardDescription>आपके Supabase डेटाबेस से कनेक्शन की स्थिति</CardDescription>
      </CardHeader>
      <CardContent>
        {status.loading ? (
          <div className="flex items-center justify-center p-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="ml-2">कनेक्शन की जांच हो रही है...</span>
          </div>
        ) : status.success ? (
          <div className="bg-success/10 text-success p-4 rounded-md">
            <p className="font-medium">{status.message}</p>
          </div>
        ) : (
          <div className="bg-destructive/10 text-destructive p-4 rounded-md">
            <p className="font-medium">{status.message}</p>
            {status.error && (
              <pre className="mt-2 text-xs overflow-auto max-h-32 p-2 bg-muted rounded">
                {JSON.stringify(status.error, null, 2)}
              </pre>
            )}
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button 
          onClick={testConnection} 
          disabled={status.loading}
          variant={status.success ? "outline" : "default"}
          className="w-full"
        >
          {status.loading ? 'कनेक्शन की जांच हो रही है...' : 'कनेक्शन फिर से टेस्ट करें'}
        </Button>
      </CardFooter>
    </Card>
  );
}