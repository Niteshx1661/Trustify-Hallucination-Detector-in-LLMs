import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface AnalysisHistory {
  id: string;   
  user_id: string;
  question: string;
  answer: string;
  factuality_score: number;
  classification: string;
  explanation: string;
  sources: Array<string | { url: string; title?: string; description?: string }>;
  highlights: Array<{ start: number; end: number; type: string }>;
  created_at: string;
}

