
import { createClient, SupabaseClient } from '@supabase/supabase-js';
const supabaseUrl = "https://xkrkqkeclxfidzoseubl.supabase.co"
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhrcmtxa2VjbHhmaWR6b3NldWJsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA4MTA1MDIsImV4cCI6MjA4NjM4NjUwMn0.In-goajGCCxCsSB1Im7kyLOpR5e1yfUs-VJ2f5E5QvA"
import { config } from './config';

/**
 * Initialize Supabase client using static configuration.
 * This ensures the app connects even when environment variables 
 * are not injected by the preview environment.
 */
export const supabase: SupabaseClient = createClient(
  config.supabaseUrl,
  config.supabaseAnonKey
);

/**
 * Helper to fetch a user profile along with institute details.
 */
export const getProfile = async (userId: string) => {
  if (!supabase) {
    return { 
      data: null, 
      error: { message: 'Supabase client failed to initialize.' } 
    };
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*, institute:institutes(*)')
    .eq('user_id', userId)
    .single();
  return { data, error };
};
