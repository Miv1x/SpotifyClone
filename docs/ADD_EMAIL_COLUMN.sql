-- Add email column to profiles (run this in Supabase SQL Editor)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email TEXT;

-- Add username change tracking
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS username_changed_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS username_change_count INTEGER DEFAULT 0;

-- Create index for email lookup
CREATE INDEX IF NOT EXISTS idx_profiles_email ON profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);

-- Update RLS for email (users can read own email)
CREATE POLICY IF NOT EXISTS "Users can read own email" ON profiles FOR SELECT USING (auth.uid() = id);

-- Function to check if username change is allowed (max 2 per month)
CREATE OR REPLACE FUNCTION can_change_username(user_id UUID) RETURNS BOOLEAN AS $$
DECLARE
  last_change TIMESTAMPTZ;
  change_count INTEGER;
BEGIN
  SELECT username_changed_at, username_change_count INTO last_change, change_count
  FROM profiles WHERE id = user_id;
  
  IF last_change IS NULL THEN RETURN TRUE; END IF;
  IF change_count >= 2 AND last_change > (now() - interval '30 days') THEN RETURN FALSE; END IF;
  IF last_change < (now() - interval '30 days') THEN
    UPDATE profiles SET username_change_count = 0 WHERE id = user_id;
  END IF;
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;