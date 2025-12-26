-- TripTales Database Schema
-- Run this SQL in your Supabase SQL Editor to set up the database

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users table (extends Supabase auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Trips table
create table public.trips (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  destination_country text,
  start_date date,
  end_date date,
  cover_photo_url text,
  wizard_step text default 'upload', -- Values: 'upload', 'curate', 'describe', 'generate', 'complete'
  wizard_current_day integer default 1, -- Tracks which day user is on in describe step
  wizard_completed_at timestamp with time zone, -- When wizard was completed
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Photos table
create table public.photos (
  id uuid default uuid_generate_v4() primary key,
  trip_id uuid references public.trips(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  storage_path text not null,
  public_url text not null,
  filename text,
  taken_at timestamp with time zone,
  latitude decimal(10, 8),
  longitude decimal(11, 8),
  city text,
  country text,
  user_description text,
  sort_order integer,
  width integer,
  height integer,
  is_selected boolean default false, -- Whether photo is selected for the book (set in curate step)
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Migration for existing databases (run separately if table already exists):
-- ALTER TABLE public.photos ADD COLUMN IF NOT EXISTS width integer;
-- ALTER TABLE public.photos ADD COLUMN IF NOT EXISTS height integer;
-- ALTER TABLE public.photos ADD COLUMN IF NOT EXISTS is_selected boolean default false;
-- ALTER TABLE public.trips ADD COLUMN IF NOT EXISTS wizard_step text default 'upload';
-- ALTER TABLE public.trips ADD COLUMN IF NOT EXISTS wizard_current_day integer default 1;
-- ALTER TABLE public.trips ADD COLUMN IF NOT EXISTS wizard_completed_at timestamp with time zone;

-- ============================================
-- DAY-BY-DAY WIZARD FLOW MIGRATION
-- ============================================
-- New wizard_step values: 'upload' | 'dashboard' | 'day-flow' | 'complete'
-- Run these migrations to upgrade existing databases:

-- Add day status and workflow tracking to trip_days
ALTER TABLE public.trip_days
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'not_started'
    CHECK (status IN ('not_started', 'in_progress', 'complete', 'skipped'));
ALTER TABLE public.trip_days
  ADD COLUMN IF NOT EXISTS day_step text DEFAULT 'preview'
    CHECK (day_step IN ('preview', 'select', 'summary', 'details', 'complete'));
ALTER TABLE public.trip_days
  ADD COLUMN IF NOT EXISTS current_photo_index integer DEFAULT 0;

-- Add keywords to photos table
ALTER TABLE public.photos
  ADD COLUMN IF NOT EXISTS keywords text[] DEFAULT NULL;

-- Add current day reference to trips
ALTER TABLE public.trips
  ADD COLUMN IF NOT EXISTS wizard_current_day_id uuid REFERENCES public.trip_days(id) ON DELETE SET NULL;

-- Index for faster day lookups
CREATE INDEX IF NOT EXISTS idx_trip_days_trip_status
  ON public.trip_days(trip_id, status);

-- Days table (groups photos by day for easier organization)
create table public.trip_days (
  id uuid default uuid_generate_v4() primary key,
  trip_id uuid references public.trips(id) on delete cascade not null,
  date date not null,
  day_number integer,
  title text,
  summary text,
  city text,
  user_reflection text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique(trip_id, date)
);

-- Generated stories table
create table public.stories (
  id uuid default uuid_generate_v4() primary key,
  trip_id uuid references public.trips(id) on delete cascade not null unique,
  user_id uuid references public.profiles(id) on delete cascade not null,
  title text,
  narrative_content text not null,
  story_style text default 'memoir',
  word_count integer,
  pages jsonb, -- Structured page data: [{photo_id, narrative, order}]
  generated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Migration for existing databases (run separately if table already exists):
-- ALTER TABLE public.stories ADD COLUMN IF NOT EXISTS pages jsonb;

-- Row Level Security Policies
alter table public.profiles enable row level security;
alter table public.trips enable row level security;
alter table public.photos enable row level security;
alter table public.trip_days enable row level security;
alter table public.stories enable row level security;

-- Profiles: users can only see/edit their own profile
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- Trips: users can only CRUD their own trips
create policy "Users can view own trips" on public.trips for select using (auth.uid() = user_id);
create policy "Users can create own trips" on public.trips for insert with check (auth.uid() = user_id);
create policy "Users can update own trips" on public.trips for update using (auth.uid() = user_id);
create policy "Users can delete own trips" on public.trips for delete using (auth.uid() = user_id);

-- Photos: users can only CRUD their own photos
create policy "Users can view own photos" on public.photos for select using (auth.uid() = user_id);
create policy "Users can create own photos" on public.photos for insert with check (auth.uid() = user_id);
create policy "Users can update own photos" on public.photos for update using (auth.uid() = user_id);
create policy "Users can delete own photos" on public.photos for delete using (auth.uid() = user_id);

-- Trip days: users can CRUD days for their own trips
create policy "Users can view own trip days" on public.trip_days for select using (
  exists (select 1 from public.trips where trips.id = trip_days.trip_id and trips.user_id = auth.uid())
);
create policy "Users can create own trip days" on public.trip_days for insert with check (
  exists (select 1 from public.trips where trips.id = trip_days.trip_id and trips.user_id = auth.uid())
);
create policy "Users can update own trip days" on public.trip_days for update using (
  exists (select 1 from public.trips where trips.id = trip_days.trip_id and trips.user_id = auth.uid())
);
create policy "Users can delete own trip days" on public.trip_days for delete using (
  exists (select 1 from public.trips where trips.id = trip_days.trip_id and trips.user_id = auth.uid())
);

-- Stories: users can only CRUD their own stories
create policy "Users can view own stories" on public.stories for select using (auth.uid() = user_id);
create policy "Users can create own stories" on public.stories for insert with check (auth.uid() = user_id);
create policy "Users can update own stories" on public.stories for update using (auth.uid() = user_id);
create policy "Users can delete own stories" on public.stories for delete using (auth.uid() = user_id);

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data->>'full_name');
  return new;
end;
$$ language plpgsql security definer;

-- Trigger for new user signup
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================
-- STORAGE BUCKET SETUP
-- ============================================
-- After running the SQL above, manually create a storage bucket in Supabase:
-- 1. Go to Storage in your Supabase dashboard
-- 2. Create a new bucket called "photos"
-- 3. Make it public
-- 4. Set file size limit to 10MB
-- 5. Allow MIME types: image/jpeg, image/png, image/heic, image/webp
--
-- Then run these storage policies:

-- Allow authenticated users to upload to their own folder
-- create policy "Users can upload own photos"
-- on storage.objects for insert
-- to authenticated
-- with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Allow public read access
-- create policy "Public read access"
-- on storage.objects for select
-- to public
-- using (bucket_id = 'photos');

-- Allow users to delete their own photos
-- create policy "Users can delete own photos"
-- on storage.objects for delete
-- to authenticated
-- using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
