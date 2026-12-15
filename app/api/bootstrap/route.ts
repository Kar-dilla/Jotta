import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getJottaDayKey } from '@/lib/jottaDay';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const dayKey = getJottaDayKey();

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
      const realVotes = await db.pollVote.groupBy({
        by: ['optionIndex'],
        where: { pollId: poll.id },
        _count: { optionIndex: true },
      });
      const rawOptions = poll.options as Array<{ label: string; baseVotes?: number }>;
      const mergedOptions = rawOptions.map((opt, idx) => {
        const extra = realVotes.find((v) => v.optionIndex === idx)?._count.optionIndex ?? 0;
        return { label: opt.label, votes: (opt.baseVotes ?? 0) + extra };
      });
      pollWithVotes = { id: poll.id, question: poll.question, options: mergedOptions };
    }

    return NextResponse.json({
      schools,
      courses,
      messages,
      blitzCards,
      poll: pollWithVotes,
      foundingSeatsLeft: Math.max(0, 100 - confirmedSeats),
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    return NextResponse.json({ error: 'Database unavailable' }, { status: 500 });
  }
}
