import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid message.' }, { status: 400 });
    }

    const input = body as Record<string, unknown>;
    const content = String(input.content || '').trim();
    const schoolShort = String(input.schoolShort || 'UNILAG').slice(0, 16);
    const level = String(input.level || '100L').slice(0, 10);
    const nickname = String(input.nickname || 'fresh_student').slice(0, 20);

    if (!content || content.length > 300) {
      return NextResponse.json({ error: 'Message must be 1 to 300 characters.' }, { status: 400 });
    }
    if (/(http|https|\.com|\.ng|wa\.me|\d{10,11})/i.test(content)) {
      return NextResponse.json(
        { error: 'Links and phone numbers are blocked to keep scammers out of The Yard.' },
        { status: 400 }
      );
    }

    const msg = await db.yardMessage.create({
      data: { schoolShort, level, nickname, content, isFounding: false },
    });

    return NextResponse.json({ message: msg });
  } catch (error) {
    console.error('Yard POST error:', error);
    return NextResponse.json({ error: 'Could not send message' }, { status: 500 });
  }
}
