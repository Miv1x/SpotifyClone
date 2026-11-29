-- Auto-create profile on user signup (avoids RLS permission issues)
-- Run this in Supabase SQL Editor

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  new_short_id TEXT;
  username_val TEXT;
BEGIN
  -- Generate short ID
  new_short_id := upper(substr(md5(random()::text), 1, 6));
  
  -- Get username from metadata or use email prefix
  username_val := COALESCE(
    NEW.raw_user_meta_data->>'username',
    split_part(NEW.email, '@', 1)
  );
  
  -- Ensure username is unique
  WHILE EXISTS (SELECT 1 FROM profiles WHERE username = username_val) LOOP
    username_val := username_val || floor(random() * 100)::text;
  END LOOP;
  
  -- Create profile
  INSERT INTO profiles (id, username, email, display_name, short_id, bio, stats_visible)
  VALUES (
    NEW.id,
    username_val,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'display_name', username_val),
    new_short_id,
    '',
    true
  );
  
  -- Create user settings
  INSERT INTO user_settings (user_id, stats_visible, profile_visible)
  VALUES (NEW.id, true, true);
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Allow users to read their own profile (already exists, but ensure)
-- The "Profiles are viewable by everyone" policy already covers SELECT