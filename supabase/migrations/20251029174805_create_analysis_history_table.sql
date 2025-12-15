/*
  # Create Analysis History Table

  1. New Tables
    - `analysis_history`
      - `id` (uuid, primary key) - Unique identifier for each analysis
      - `user_id` (uuid, foreign key) - References auth.users
      - `question` (text) - The original question submitted
      - `answer` (text) - The AI response being analyzed
      - `factuality_score` (integer) - Score from 0-100 indicating truthfulness
      - `classification` (text) - Classification result (Factual/Contains Hallucinations)
      - `explanation` (text) - Detailed explanation of the analysis
      - `sources` (jsonb) - Array of verification sources
      - `highlights` (jsonb) - Array of text highlights with positions
      - `created_at` (timestamptz) - Timestamp of analysis creation

  2. Security
    - Enable RLS on `analysis_history` table
    - Add policy for authenticated users to read their own analysis history
    - Add policy for authenticated users to insert their own analysis records
    - Add policy for authenticated users to delete their own analysis records
*/

CREATE TABLE IF NOT EXISTS analysis_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  question text NOT NULL,
  answer text NOT NULL,
  factuality_score integer NOT NULL DEFAULT 0,
  classification text NOT NULL DEFAULT 'Unknown',
  explanation text DEFAULT '',
  sources jsonb DEFAULT '[]'::jsonb,
  highlights jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE analysis_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own analysis history"
  ON analysis_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own analysis records"
  ON analysis_history FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own analysis records"
  ON analysis_history FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_analysis_history_user_id ON analysis_history(user_id);
CREATE INDEX IF NOT EXISTS idx_analysis_history_created_at ON analysis_history(created_at DESC);