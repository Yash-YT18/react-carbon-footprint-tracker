-- Carbon Footprint Tracker - Supabase Database Setup
-- Run these SQL commands in your Supabase SQL editor

-- 1. Create carbon_data table (if not exists)
CREATE TABLE IF NOT EXISTS carbon_data (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    travel_co2 DECIMAL(10,2) NOT NULL DEFAULT 0,
    electricity_co2 DECIMAL(10,2) NOT NULL DEFAULT 0,
    food_co2 DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_co2 DECIMAL(10,2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create user_settings table (if not exists)
CREATE TABLE IF NOT EXISTS user_settings (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    threshold_limit DECIMAL(10,2) DEFAULT 100,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create challenges table
CREATE TABLE IF NOT EXISTS challenges (
    id BIGSERIAL PRIMARY KEY,
    creator_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    target DECIMAL(10,2) NOT NULL DEFAULT 0,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    category VARCHAR(50) DEFAULT 'lifestyle',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create posts table
CREATE TABLE IF NOT EXISTS posts (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    author VARCHAR(255),
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure image_url column exists for older deployments
ALTER TABLE posts ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Storage: create a public bucket for post images (run once)
DO $$ BEGIN
  INSERT INTO storage.buckets (id, name, public)
  VALUES ('posts', 'posts', true)
  ON CONFLICT (id) DO NOTHING;
END $$;

-- Storage RLS policies for 'posts' bucket
-- Allow anyone to read; only authenticated users can upload/delete their own paths
DROP POLICY IF EXISTS "Public read access" ON storage.objects;
CREATE POLICY "Public read access" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'posts');

DROP POLICY IF EXISTS "User can upload to own folder" ON storage.objects;
CREATE POLICY "User can upload to own folder" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'posts' AND (auth.uid()::text = (storage.foldername(name))[1]));

DROP POLICY IF EXISTS "User can update own objects" ON storage.objects;
CREATE POLICY "User can update own objects" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'posts' AND (auth.uid()::text = (storage.foldername(name))[1]));

DROP POLICY IF EXISTS "User can delete own objects" ON storage.objects;
CREATE POLICY "User can delete own objects" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'posts' AND (auth.uid()::text = (storage.foldername(name))[1]));

-- 5. Create challenge_participants table (for future use)
CREATE TABLE IF NOT EXISTS challenge_participants (
    id BIGSERIAL PRIMARY KEY,
    challenge_id BIGINT REFERENCES challenges(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(challenge_id, user_id)
);

-- 6. Create post_likes table (unique like per user per post)
CREATE TABLE IF NOT EXISTS post_likes (
    id BIGSERIAL PRIMARY KEY,
    post_id BIGINT REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(post_id, user_id)
);

-- 7. Create post_comments table
CREATE TABLE IF NOT EXISTS post_comments (
    id BIGSERIAL PRIMARY KEY,
    post_id BIGINT REFERENCES posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security (RLS) on all tables
ALTER TABLE carbon_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE post_comments ENABLE ROW LEVEL SECURITY;

-- RLS Policies for carbon_data (drop/create for idempotency)
DROP POLICY IF EXISTS "Users can view own carbon data" ON carbon_data;
CREATE POLICY "Users can view own carbon data" ON carbon_data
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own carbon data" ON carbon_data;
CREATE POLICY "Users can insert own carbon data" ON carbon_data
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own carbon data" ON carbon_data;
CREATE POLICY "Users can update own carbon data" ON carbon_data
    FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own carbon data" ON carbon_data;
CREATE POLICY "Users can delete own carbon data" ON carbon_data
    FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for user_settings
DROP POLICY IF EXISTS "Users can view own settings" ON user_settings;
CREATE POLICY "Users can view own settings" ON user_settings
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own settings" ON user_settings;
CREATE POLICY "Users can insert own settings" ON user_settings
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own settings" ON user_settings;
CREATE POLICY "Users can update own settings" ON user_settings
    FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for challenges (public read; owner write)
DROP POLICY IF EXISTS "Anyone can view challenges" ON challenges;
CREATE POLICY "Anyone can view challenges" ON challenges
    FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "Users can create challenges" ON challenges;
CREATE POLICY "Users can create challenges" ON challenges
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Users can update own challenges" ON challenges;
CREATE POLICY "Users can update own challenges" ON challenges
    FOR UPDATE TO authenticated USING (auth.uid() = creator_id);

DROP POLICY IF EXISTS "Users can delete own challenges" ON challenges;
CREATE POLICY "Users can delete own challenges" ON challenges
    FOR DELETE TO authenticated USING (auth.uid() = creator_id);

-- RLS Policies for posts
DROP POLICY IF EXISTS "Anyone can view posts" ON posts;
CREATE POLICY "Anyone can view posts" ON posts
    FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "Users can create posts" ON posts;
CREATE POLICY "Users can create posts" ON posts
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own posts" ON posts;
CREATE POLICY "Users can update own posts" ON posts
    FOR UPDATE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own posts" ON posts;
CREATE POLICY "Users can delete own posts" ON posts
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for post_likes
DROP POLICY IF EXISTS "Anyone can view likes" ON post_likes;
CREATE POLICY "Anyone can view likes" ON post_likes
    FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "Users can like posts" ON post_likes;
CREATE POLICY "Users can like posts" ON post_likes
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can unlike own likes" ON post_likes;
CREATE POLICY "Users can unlike own likes" ON post_likes
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for post_comments
DROP POLICY IF EXISTS "Anyone can view comments" ON post_comments;
CREATE POLICY "Anyone can view comments" ON post_comments
    FOR SELECT TO authenticated, anon USING (true);

DROP POLICY IF EXISTS "Users can comment" ON post_comments;
CREATE POLICY "Users can comment" ON post_comments
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can edit own comments" ON post_comments;
CREATE POLICY "Users can edit own comments" ON post_comments
    FOR UPDATE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own comments" ON post_comments;
CREATE POLICY "Users can delete own comments" ON post_comments
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for challenge_participants
DROP POLICY IF EXISTS "Users can view challenge participants" ON challenge_participants;
CREATE POLICY "Users can view challenge participants" ON challenge_participants
    FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can join challenges" ON challenge_participants;
CREATE POLICY "Users can join challenges" ON challenge_participants
    FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can leave challenges" ON challenge_participants;
CREATE POLICY "Users can leave challenges" ON challenge_participants
    FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_carbon_data_user_id ON carbon_data(user_id);
CREATE INDEX IF NOT EXISTS idx_carbon_data_created_at ON carbon_data(created_at);
CREATE INDEX IF NOT EXISTS idx_challenges_creator_id ON challenges(creator_id);
CREATE INDEX IF NOT EXISTS idx_challenges_dates ON challenges(start_date, end_date);
CREATE INDEX IF NOT EXISTS idx_posts_user_id ON posts(user_id);
CREATE INDEX IF NOT EXISTS idx_posts_created_at ON posts(created_at);
CREATE INDEX IF NOT EXISTS idx_post_likes_post_id ON post_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_post_likes_user_id ON post_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_post_comments_post_id ON post_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_post_comments_user_id ON post_comments(user_id);

-- Trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_user_settings_updated_at ON user_settings;
CREATE TRIGGER update_user_settings_updated_at BEFORE UPDATE ON user_settings 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_challenges_updated_at ON challenges;
CREATE TRIGGER update_challenges_updated_at BEFORE UPDATE ON challenges 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_posts_updated_at ON posts;
CREATE TRIGGER update_posts_updated_at BEFORE UPDATE ON posts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Optional: Create a trigger to automatically calculate challenge savings
-- This would credit CO2 savings to active challenges when users add carbon_data
CREATE OR REPLACE FUNCTION apply_challenge_savings()
RETURNS TRIGGER AS $$
BEGIN
    -- This is a placeholder for challenge savings logic
    -- You can implement the business logic here based on your requirements
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_apply_challenge_savings ON carbon_data;
CREATE TRIGGER trigger_apply_challenge_savings
    AFTER INSERT ON carbon_data
    FOR EACH ROW EXECUTE FUNCTION apply_challenge_savings();

-- Leaderboard RPC: aggregate total CO2 per user for the current month or all-time
CREATE OR REPLACE FUNCTION public.get_leaderboard(period text DEFAULT 'month')
RETURNS TABLE(
    user_id uuid,
    total_co2 numeric,
    entry_count integer
) AS $$
BEGIN
  RETURN QUERY
    SELECT cd.user_id,
           COALESCE(SUM(cd.total_co2), 0) AS total_co2,
           COUNT(*) AS entry_count
    FROM carbon_data cd
    WHERE (
      CASE
        WHEN lower(period) = 'month' THEN date_trunc('month', cd.created_at) = date_trunc('month', now())
        WHEN lower(period) = 'all' THEN TRUE
        ELSE date_trunc('month', cd.created_at) = date_trunc('month', now())
      END
    )
    GROUP BY cd.user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Allow anon/auth to execute the function for reading aggregate leaderboard
REVOKE ALL ON FUNCTION public.get_leaderboard(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_leaderboard(text) TO anon, authenticated;

-- RPC: get participant names for a challenge (owner-only)
DROP FUNCTION IF EXISTS public.get_challenge_participants(bigint);
CREATE OR REPLACE FUNCTION public.get_challenge_participants(chal_id bigint)
RETURNS TABLE(
  user_id uuid,
  display_name text,
  email text
) AS $$
BEGIN
  RETURN QUERY
    SELECT u.id::uuid AS user_id,
           COALESCE((u.raw_user_meta_data->>'username'), split_part(u.email::text, '@', 1))::text AS display_name,
           (u.email::text) AS email
    FROM challenge_participants cp
    JOIN challenges c ON c.id = cp.challenge_id
    JOIN auth.users u ON u.id = cp.user_id
    WHERE cp.challenge_id = chal_id
      AND c.creator_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.get_challenge_participants(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_challenge_participants(bigint) TO authenticated;