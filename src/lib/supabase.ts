import { createClient } from '@supabase/supabase-js';

// The app can build and its local-only features can run before Supabase is configured.
// Add real values in Bolt's environment settings to enable accounts, chat and shared data.
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-supabase-anon-key';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  realtime: { params: { eventsPerSecond: 20 } },
});
