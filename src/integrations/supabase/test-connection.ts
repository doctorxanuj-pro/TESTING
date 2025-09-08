// Supabase connection test utility
import { supabase } from './client';

/**
 * Test the Supabase connection and return the status
 * @returns Promise with connection status
 */
export async function testSupabaseConnection() {
  try {
    // Try to fetch a single row from the subjects table
    const { data, error } = await supabase
      .from('subjects')
      .select('id')
      .limit(1);
    
    if (error) {
      console.error('Supabase connection error:', error);
      return {
        success: false,
        message: `कनेक्शन विफल: ${error.message}`,
        error
      };
    }
    
    return {
      success: true,
      message: 'Supabase से सफलतापूर्वक कनेक्ट हो गया!',
      data
    };
  } catch (err) {
    console.error('Unexpected error testing Supabase connection:', err);
    return {
      success: false,
      message: 'अनपेक्षित त्रुटि हुई',
      error: err
    };
  }
}