import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const course = await db.course.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        code: true,
        title: true,
        topics: {
          where: { status: 'PUBLISHED' },
          orderBy: { order: 'asc' },
          select: {
            id: true,
            chapter: true,
            title: true,
            order: true,
            isFreePreview: true,
            verifiedBy: true,
            sizeBytes: true,
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
    }

    return NextResponse.json(course);
  } catch (error) {
    console.error('Course lookup error:', error);
    return NextResponse.json({ error: 'Could not load course.' }, { status: 500 });
  }
}
