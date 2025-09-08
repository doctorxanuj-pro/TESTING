// Export all Supabase related functionality

// Client for frontend operations (public)
export { supabase } from './client';

// Admin client for backend operations (private)
export { supabaseAdmin } from './admin-client';

// Connection testing utility
export { testSupabaseConnection } from './test-connection';

// Database types
export type { Database } from './types';