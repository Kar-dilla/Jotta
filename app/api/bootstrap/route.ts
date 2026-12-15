import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from '@/lib/db';
import { getJottaDayKey, getNextJottaResetIso } from '@/lib/jottaDay';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const dayKey = getJottaDayKey();
    const cookieStore = cookies();
    const voterKey = cookieStore.get('jotta_voter')?.value;
    let blitzState = { playedIds: [] as string[], correctIds: [] as string[] };
    const blitzCookie = cookieStore.get('jotta_blitz')?.value;
    if (blitzCookie) {
      try {
        const parsed: unknown = JSON.parse(blitzCookie);
        if (
          parsed &&
          typeof parsed === 'object' &&
          'dayKey' in parsed &&
          parsed.dayKey === dayKey &&
          'playedIds' in parsed &&
          Array.isArray(parsed.playedIds) &&
          parsed.playedIds.every((id) => typeof id === 'string')
        ) {
          blitzState = {
            playedIds: parsed.playedIds,
            correctIds:
              'correctIds' in parsed &&
              Array.isArray(parsed.correctIds) &&
              parsed.correctIds.every((id) => typeof id === 'string')
                ? parsed.correctIds
                : [],
          };
        }
      } catch {
        // Ignore malformed cookie data and report no plays for today.
      }
    }

    const [schools, courses, messages, blitzCards, confirmedSeats, poll] = await Promise.all([
      db.school.findMany({ where: { isActive: true }, orderBy: { points: 'desc' } }),
      db.course.findMany({
        orderBy: { code: 'asc' },
        include: { topics: { select: { isFreePreview: true } } },
      }),
      db.yardMessage.findMany({
        where: { isDeleted: false, topicId: null },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      db.blitzCard.findMany({ where: { isActive: true }, take: 10 }),
      db.foundingOfferSeat.count({
        where: { OR: [{ confirmed: true }, { expiresAt: { gt: new Date() } }] },
      }),
      db.campusPoll.findUnique({ where: { jottaDayKey: dayKey } }).then(async (p) => {
        if (p) return p;
        return db.campusPoll.findFirst({ orderBy: { createdAt: 'desc' } });
      }),
    ]);

    let pollWithVotes = null;
    if (poll) {
      const [realVotes, userVoteRecord] = await Promise.all([
        db.pollVote.groupBy({
          by: ['optionIndex'],
          where: { pollId: poll.id },
          _count: { optionIndex: true },
        }),
        voterKey
          ? db.pollVote.findUnique({
              where: { pollId_voterKey: { pollId: poll.id, voterKey } },
              select: { optionIndex: true },
            })
          : Promise.resolve(null),
      ]);
      const rawOptions = poll.options as Array<{ label: string; baseVotes?: number }>;
      const mergedOptions = rawOptions.map((opt, idx) => {
        const extra = realVotes.find((v) => v.optionIndex === idx)?._count.optionIndex ?? 0;
        return { label: opt.label, votes: (opt.baseVotes ?? 0) + extra };
      });
      pollWithVotes = {
        id: poll.id,
        question: poll.question,
        options: mergedOptions,
        userVote: userVoteRecord?.optionIndex ?? null,
      };
    }

    return NextResponse.json({
      schools,
      courses,
      messages,
      blitzCards,
      poll: pollWithVotes,
      foundingSeatsLeft: Math.max(0, 100 - confirmedSeats),
      blitzState,
      nextResetIso: getNextJottaResetIso(),
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    return NextResponse.json({ error: 'Database unavailable' }, { status: 500 });
  }
}
