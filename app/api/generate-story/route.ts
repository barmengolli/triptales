import Anthropic from '@anthropic-ai/sdk';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { StoryPage, Photo } from '@/lib/types';
import { fetchImageAsBase64 } from '@/lib/imageUtils';
import { addLayoutsToPages } from '@/lib/layoutUtils';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

type ImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';

interface PhotoWithImage {
  id: string;
  description: string | null;
  city: string | null;
  country: string | null;
  date: string | null;
  dayReflection: string | null;
  imageData: { base64: string; mediaType: string } | null;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { tripId } = await request.json();

    const { data: trip, error: tripError } = await supabase
      .from('trips')
      .select('*')
      .eq('id', tripId)
      .eq('user_id', user.id)
      .single();

    if (tripError || !trip) {
      return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
    }

    const { data: days } = await supabase
      .from('trip_days')
      .select('*')
      .eq('trip_id', tripId)
      .order('date', { ascending: true });

    const { data: photos } = await supabase
      .from('photos')
      .select('*')
      .eq('trip_id', tripId)
      .order('taken_at', { ascending: true });

    if (!photos || photos.length === 0) {
      return NextResponse.json(
        { error: 'No photos found for this trip' },
        { status: 400 }
      );
    }

    // Fetch images in parallel (with concurrency limit)
    console.log(`Fetching ${photos.length} images for vision processing...`);
    const imagePromises = photos.map(async (photo) => {
      const imageData = await fetchImageAsBase64(photo.public_url);
      return { photoId: photo.id, imageData };
    });

    const imageResults = await Promise.all(imagePromises);
    const imageMap = new Map(imageResults.map((r) => [r.photoId, r.imageData]));

    // Build photo data with day context and images
    const photosWithImages: PhotoWithImage[] = photos.map((photo) => {
      const photoDate = photo.taken_at ? new Date(photo.taken_at).toDateString() : null;
      const matchingDay = (days || []).find(
        (d) => new Date(d.date).toDateString() === photoDate
      );

      return {
        id: photo.id,
        description: photo.user_description,
        city: photo.city,
        country: photo.country,
        date: photo.taken_at,
        dayReflection: matchingDay?.user_reflection || null,
        imageData: imageMap.get(photo.id) || null,
      };
    });

    // Build daily reflections context
    const reflectionsContext = (days || [])
      .filter((d) => d.user_reflection)
      .map((d) => `- ${d.date}: ${d.user_reflection}`)
      .join('\n');

    // Build the message content with images
    const messageContent: Anthropic.MessageCreateParams['messages'][0]['content'] = [];

    // System context as first text block
    messageContent.push({
      type: 'text',
      text: `You are creating a picture book narrative for a travel storybook. You will be shown ${photos.length} photos in chronological order.

## Trip Information
- Title: ${trip.title}
- Destination: ${trip.destination_country || 'Not specified'}
- Description: ${trip.description || 'Not provided'}

## Daily Reflections from the Traveler
${reflectionsContext || 'No reflections provided'}

## Your Task
Write a continuous narrative across discrete pages, where each page corresponds to one photo. You will see each photo and should write narrative that matches what you actually observe.

## Instructions for Using the Photos
1. LOOK at each photo carefully—describe what you actually see, not what you imagine
2. Use visual details from the photo to ground your narrative (setting, people, activities, mood)
3. If the user provided a description, incorporate their personal context and emotions
4. If no description is provided, write narrative based on what you observe in the image
5. Never describe something that contradicts what's visible in the photo
6. Use visual transitions between photos (lighting changes, location shifts, etc.)

## Narrative Rules
1. Write exactly ${photos.length} pages - one for each photo
2. Write 2-4 sentences per page (40-80 words)
3. First person, warm and reflective memoir tone
4. Create forward momentum—each page should invite the reader to continue
5. The first page should establish the journey; the final page should provide closure
6. Do NOT use "Day 1", "Day 2" headers - let time flow naturally
7. If you see people, refer to companions naturally (don't name unknown people)

Now I'll show you each photo with its metadata. After all photos, provide your response.

---`,
    });

    // Add each photo with its metadata
    photosWithImages.forEach((photo, index) => {
      // Add the image if available
      if (photo.imageData) {
        messageContent.push({
          type: 'image',
          source: {
            type: 'base64',
            media_type: photo.imageData.mediaType as ImageMediaType,
            data: photo.imageData.base64,
          },
        });
      }

      // Add metadata text for this photo
      const photoContext = [
        `**Photo ${index + 1} of ${photos.length}**`,
        `- Photo ID: ${photo.id}`,
        photo.date ? `- Taken: ${new Date(photo.date).toLocaleString()}` : '- Date: Unknown',
        photo.city ? `- Location: ${photo.city}${photo.country ? `, ${photo.country}` : ''}` : null,
        photo.description ? `- User's description: "${photo.description}"` : '- User description: (none provided)',
        photo.dayReflection ? `- Day reflection: "${photo.dayReflection}"` : null,
        '---',
      ].filter(Boolean).join('\n');

      messageContent.push({
        type: 'text',
        text: photoContext,
      });
    });

    // Final instruction
    messageContent.push({
      type: 'text',
      text: `Now generate the narrative. Return ONLY a JSON array with no markdown formatting, no code blocks, no explanation. Just the raw JSON array:

[
  {"photo_id": "actual-uuid-from-above", "narrative": "Your narrative text..."},
  ...
]

Generate exactly ${photos.length} entries, one for each photo shown above, in the same order.`,
    });

    console.log('Sending request to Claude with vision...');
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 8192,
      messages: [{ role: 'user', content: messageContent }],
    });

    const responseText =
      message.content[0].type === 'text' ? message.content[0].text : '';

    // Parse the JSON response
    let parsedPages: { photo_id: string; narrative: string }[];
    try {
      // Clean up response - remove any markdown code blocks if present
      const cleanedResponse = responseText
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      parsedPages = JSON.parse(cleanedResponse);
    } catch {
      console.error('Failed to parse AI response:', responseText);
      return NextResponse.json(
        { error: 'Failed to parse story response' },
        { status: 500 }
      );
    }

    // Validate and structure the pages
    const pagesWithoutLayouts: StoryPage[] = parsedPages.map((page, index) => ({
      photo_id: page.photo_id,
      narrative: page.narrative,
      order: index,
    }));

    // Add layouts based on photo aspect ratios and rhythm rules
    const pages = addLayoutsToPages(
      pagesWithoutLayouts,
      photos as Photo[],
      days || []
    );

    // Build narrative_content for backward compatibility
    const narrativeContent = pages.map((p) => p.narrative).join('\n\n');
    const wordCount = narrativeContent.split(/\s+/).length;

    const { data: story, error: storyError } = await supabase
      .from('stories')
      .upsert(
        {
          trip_id: tripId,
          user_id: user.id,
          title: trip.title,
          narrative_content: narrativeContent,
          story_style: 'memoir',
          word_count: wordCount,
          pages: pages,
          generated_at: new Date().toISOString(),
        },
        {
          onConflict: 'trip_id',
        }
      )
      .select()
      .single();

    if (storyError) {
      console.error('Error saving story:', storyError);
    }

    return NextResponse.json({
      narrative: narrativeContent,
      pages,
      wordCount,
      storyId: story?.id,
    });
  } catch (error) {
    console.error('Error generating story:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to generate story';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
