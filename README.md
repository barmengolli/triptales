# TripTales

Transform your travel photos and reflections into AI-generated narrative storybooks.

## Quick Start

### 1. Set up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to the SQL Editor and run the contents of `supabase-schema.sql`
3. Create a storage bucket called "photos":
   - Go to Storage > New Bucket
   - Name: `photos`
   - Public bucket: Yes
   - File size limit: 10MB
   - Allowed MIME types: `image/jpeg, image/png, image/heic, image/webp`
4. Set up storage policies by running the commented-out storage policies at the bottom of `supabase-schema.sql`

### 2. Configure Environment Variables

Update `.env.local` with your credentials:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
ANTHROPIC_API_KEY=your-anthropic-api-key
```

- Get Supabase credentials from: Settings > API
- Get Anthropic API key from: [console.anthropic.com](https://console.anthropic.com)

### 3. Run the App

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Features

- **Photo Upload**: Drag & drop photos with automatic EXIF metadata extraction (date, location)
- **Day Organization**: Photos automatically grouped by date
- **Reflections**: Add personal notes and descriptions per day and per photo
- **AI Story Generation**: Claude transforms your inputs into a narrative memoir
- **Print Ready**: Print or copy your story for keepsakes or book creation

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Supabase (Auth, Database, Storage)
- Anthropic Claude API

## Project Structure

```
triptales/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes (story generation, geocoding)
│   ├── dashboard/         # Trip list
│   ├── login/             # Authentication
│   ├── signup/
│   └── trip/              # Trip management
├── components/            # React components
├── lib/                   # Utilities & Supabase clients
└── supabase-schema.sql   # Database setup script
```

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new).

Make sure to add your environment variables in Vercel's project settings.
