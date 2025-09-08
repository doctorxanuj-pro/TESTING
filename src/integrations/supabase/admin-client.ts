// Supabase admin client for backend operations
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

// Using environment variables for Supabase credentials with service role (no hardcoded fallbacks)
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string);
// Prefer process.env when running in serverless/node, fallback to import.meta.env for SSR builds
const SUPABASE_SERVICE_ROLE_KEY = (typeof process !== 'undefined' ? process.env.SUPABASE_SERVICE_ROLE_KEY : undefined) || (import.meta.env.SUPABASE_SERVICE_ROLE_KEY as string | undefined);

// This client should ONLY be used in secure server environments, never in the browser
// For server-side operations that require elevated privileges
export const supabaseAdmin = SUPABASE_SERVICE_ROLE_KEY 
  ? createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })
  : null;

// Usage example (only in secure server environments):
// import { supabaseAdmin } from "@/integrations/supabase/admin-client";
// 
// if (supabaseAdmin) {
//   const { data, error } = await supabaseAdmin.from('table').select('*');
// }
