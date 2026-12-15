import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const topic = await db.topic.findFirst({
      where: { id: params.id, status: 'PUBLISHED' },
      select: {
        id: true,
        title: true,
        chapter: true,
        order: true,
        isFreePreview: true,
        verifiedBy: true,
        sizeBytes: true,
        content: true,
        gistSummary: true,
        sources: true,
        course: { select: { code: true, title: true } },
      },
    });

    if (!topic) {
      return NextResponse.json({ error: 'Topic not found.' }, { status: 404 });
    }

    if (!topic.isFreePreview) {
      return NextResponse.json({
        locked: true,
        id: topic.id,
        title: topic.title,
        chapter: topic.chapter,
        isFreePreview: false,
        verifiedBy: topic.verifiedBy,
        course: topic.course,
      });
    }

    return NextResponse.json({ locked: false, ...topic });
  } catch (error) {
    console.error('Topic lookup error:', error);
    return NextResponse.json({ error: 'Could not load topic.' }, { status: 500 });
  }
}
