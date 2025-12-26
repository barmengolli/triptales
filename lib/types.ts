export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
}

// Wizard step types (new day-by-day flow)
export type WizardStep = 'upload' | 'dashboard' | 'day-flow' | 'complete';

// Legacy wizard step types (for backward compatibility)
export type LegacyWizardStep = 'upload' | 'curate' | 'describe' | 'generate' | 'complete';

// Day status for tracking completion
export type DayStatus = 'not_started' | 'in_progress' | 'complete' | 'skipped';

// Sub-steps within a day's workflow
export type DayStep = 'preview' | 'select' | 'summary' | 'details' | 'complete';

export interface Trip {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  destination_country: string | null;
  start_date: string | null;
  end_date: string | null;
  cover_photo_url: string | null;
  wizard_step: WizardStep | null;
  wizard_current_day: number | null; // Legacy - kept for compatibility
  wizard_current_day_id: string | null; // Reference to current trip_day in day-flow
  wizard_completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Photo {
  id: string;
  trip_id: string;
  user_id: string;
  storage_path: string;
  public_url: string;
  filename: string | null;
  taken_at: string | null;
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  country: string | null;
  user_description: string | null;
  sort_order: number | null;
  width: number | null;
  height: number | null;
  is_selected: boolean;
  keywords: string[] | null; // Photo tags/keywords
  created_at: string;
}

export interface TripDay {
  id: string;
  trip_id: string;
  date: string;
  day_number: number | null;
  title: string | null;
  summary: string | null;
  city: string | null;
  user_reflection: string | null;
  status: DayStatus; // Day workflow status
  day_step: DayStep; // Current sub-step within day
  current_photo_index: number; // For resuming photo details step
  created_at: string;
}

// Helper type for day with computed data
export interface DayWithPhotos {
  day: TripDay;
  photos: Photo[];
  selectedPhotos: Photo[];
  completionPercent: number;
}

// Trip progress summary
export interface TripProgress {
  totalDays: number;
  completedDays: number;
  skippedDays: number;
  inProgressDays: number;
  notStartedDays: number;
  totalPhotos: number;
  selectedPhotos: number;
  describedPhotos: number;
}

// Layout types for story pages
export type PageLayout =
  | 'standard'        // Photo on top, text below - universal layout
  | 'full-portrait'   // Optimized for tall portrait photos
  | 'photo-spread'    // Wide panoramic photo with text below
  | 'side-by-side'    // Photo and text side by side
  | 'photo-only'      // Full photo, no text (pairs with text-heavy)
  | 'text-heavy'      // Full text, no photo (pairs with photo-only)
  | 'chapter-opener'; // Date header, large photo, brief text

export interface StoryPage {
  photo_id: string;
  narrative: string;
  order: number;
  layout?: PageLayout;
}

export interface Story {
  id: string;
  trip_id: string;
  user_id: string;
  title: string | null;
  narrative_content: string;
  story_style: string;
  word_count: number | null;
  pages: StoryPage[] | null;
  generated_at: string;
}

export interface TripWithPhotos extends Trip {
  photos: Photo[];
  trip_days: TripDay[];
}
