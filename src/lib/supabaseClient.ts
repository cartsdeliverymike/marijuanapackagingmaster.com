import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const isConfigured =
  Boolean(url) &&
  Boolean(anonKey) &&
  !String(url).includes('your-project.supabase.co') &&
  !String(anonKey).includes('your-supabase-');

export const supabaseClient: SupabaseClient | null = isConfigured
  ? createClient(url!, anonKey!)
  : null;
