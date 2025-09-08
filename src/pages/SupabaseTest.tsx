import { SupabaseConnectionTest } from '@/components/SupabaseConnectionTest';

export default function SupabaseTest() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-background">
      <h1 className="text-3xl font-bold mb-8 text-center">Supabase कनेक्शन टेस्ट</h1>
      <SupabaseConnectionTest />
      
      <div className="mt-8 text-center text-muted-foreground">
        <p>यह पेज Supabase कनेक्शन की जांच करता है और स्थिति दिखाता है।</p>
        <p className="mt-2">
          <a href="/" className="text-primary hover:underline">होम पेज पर वापस जाएं</a>
        </p>
      </div>
    </div>
  );
}