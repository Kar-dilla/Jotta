import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

const MAX_TRACKED_CARDS = 60;

export async function POST(req: Request) {
  try {
    const body: unknown = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid answer.' }, { status: 400 });
    }

    const input = body as Record<string, unknown>;
    const { cardId, pickedFact, schoolShort } = input;
    if (
      typeof cardId !== 'string' ||
      cardId.length > 64 ||
      typeof pickedFact !== 'boolean' ||
      typeof schoolShort !== 'string' ||
      schoolShort.length > 16
    ) {
      return NextResponse.json({ error: 'Invalid answer.' }, { status: 400 });
    }

    const card = await db.blitzCard.findUnique({ where: { id: cardId } });
    if (!card || !card.isActive) {
      return NextResponse.json({ error: 'Card not found' }, { status: 404 });
    }

    const cookieStore = cookies();
    const playedCookie = cookieStore.get('jotta_blitz_played')?.value;
    let playedCardIds: string[] = [];
    if (playedCookie) {
      try {
        const parsed: unknown = JSON.parse(playedCookie);
        if (!Array.isArray(parsed) || !parsed.every((id) => typeof id === 'string')) {
          return NextResponse.json({ error: 'Invalid played-card cookie.' }, { status: 400 });
        }
        playedCardIds = parsed;
      } catch {
        return NextResponse.json({ error: 'Invalid played-card cookie.' }, { status: 400 });
      }
    }

    const alreadyPlayed = playedCardIds.includes(cardId);
    if (!alreadyPlayed && playedCardIds.length >= MAX_TRACKED_CARDS) {
      return NextResponse.json({ error: 'Play limit reached for this browser.' }, { status: 429 });
    }

    const isCorrect = pickedFact === card.isFact;
    let pointsAwarded = 0;
    if (!alreadyPlayed && isCorrect) {
      const schoolUpdate = await db.school.updateMany({
        where: { shortName: schoolShort, isActive: true },
        data: { points: { increment: 15 } },
      });
      if (schoolUpdate.count > 0) pointsAwarded = 15;
    }

    const playedIds = alreadyPlayed ? playedCardIds : [...playedCardIds, cardId];
    const res = NextResponse.json({
      correct: isCorrect,
      msg: isCorrect ? card.rightMsg : card.wrongMsg,
      pointsAwarded,
    });
    if (!alreadyPlayed) {
      res.cookies.set('jotta_blitz_played', JSON.stringify(playedIds), {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30,
        secure: process.env.NODE_ENV === 'production',
        path: '/',
      });
    }
    return res;
  } catch (error) {
    console.error('Blitz error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
