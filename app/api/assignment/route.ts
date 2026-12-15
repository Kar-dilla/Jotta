import { NextResponse } from 'next/server';
import { generateAiAnswer } from '@/lib/ai/aiService';

export const dynamic = 'force-dynamic';

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic']);

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const question = formData.get('question');
    const imageEntry = formData.get('image');

    if (typeof question !== 'string' || question.length > 10_000) {
      return NextResponse.json({ error: 'Enter an assignment question under 10,000 characters.' }, { status: 400 });
    }

    let image: { data: string; mimeType: string } | undefined;
    if (imageEntry instanceof File && imageEntry.size > 0) {
      if (!ALLOWED_IMAGE_TYPES.has(imageEntry.type)) {
        return NextResponse.json({ error: 'Upload a JPEG, PNG, WebP, or HEIC image.' }, { status: 400 });
      }
      if (imageEntry.size > MAX_IMAGE_BYTES) {
        return NextResponse.json({ error: 'Image must be 8 MB or smaller.' }, { status: 413 });
      }
      image = {
        data: Buffer.from(await imageEntry.arrayBuffer()).toString('base64'),
        mimeType: imageEntry.type,
      };
    }

    if (!question.trim() && !image) {
      return NextResponse.json({ error: 'Enter a question or attach an assignment image.' }, { status: 400 });
    }

    const prompt = [
      'Act as a clear, supportive Nigerian university study coach.',
      'Explain the assignment step by step, state assumptions, and highlight the key points a lecturer expects.',
      'If the image is unclear, say what cannot be read instead of guessing.',
      question.trim() ? `Student question:\n${question.trim()}` : 'Explain the assignment shown in the attached image.',
    ].join('\n\n');

    const answer = await generateAiAnswer(prompt, image);
    return NextResponse.json({ answer });
  } catch (error) {
    console.error('Assignment coach error:', error);
    return NextResponse.json({ error: 'Assignment Coach is temporarily unavailable. Please try again.' }, { status: 500 });
  }
}
