'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Square,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { initSpeechEngine, type SpeechEngine } from '@/lib/reader/listenEngine';
import { paginateTopic, type ReaderPage, type QuizItem } from '@/lib/reader/paginateTopic';

interface ReaderTopic {
  id: string;
  title: string;
  chapter: string;
  order: number;
  isFreePreview: boolean;
  verifiedBy: string | null;
  sizeBytes: number;
  content: string;
  gistSummary: string | null;
  sources: unknown;
  course: { code: string; title: string };
}

interface BookReaderProps {
  topicId: string;
  onBack: () => void;
}

type CalloutKind = 'definition' | 'simple' | 'analogy' | 'example' | 'rule' | 'note' | 'answer';

const CALLOUT_STYLES: Record<CalloutKind, string> = {
  definition: 'border-[#00A99D] bg-[#DFF3EF] text-[#164E4A]',
  simple: 'border-[#D49A2A] bg-[#FBF0D8] text-[#704B12]',
  analogy: 'border-[#38A3D1] bg-[#E4F3FA] text-[#174E6B]',
  example: 'border-[#739BD5] bg-[#E8EFF9] text-[#294B78]',
  rule: 'border-[#355B66] bg-[#DDE9E7] text-[#193A42]',
  note: 'border-[#D49A2A] bg-[#FBF0D8] text-[#704B12]',
  answer: 'border-[#2A9A65] bg-[#E1F4E9] text-[#185A38]',
};

function calloutFor(line: string): { kind: CalloutKind; label: string; text: string } | null {
  const definition = line.match(/^(.+?)\s+["“]?can be defined as["”]?\s*(.*)$/i);
  if (definition) {
    return { kind: 'definition', label: 'Definition', text: `${definition[1]} ${definition[2]}`.trim() };
  }
  const patterns: Array<[CalloutKind, RegExp, string]> = [
    ['simple', /^(?:In simple words|In a nutshell):\s*(.*)$/i, 'In simple words'],
    ['analogy', /^(?:Think of it like|Why it works):\s*(.*)$/i, 'Think of it like'],
    ['example', /^(?:Examples?|Practical context):\s*(.*)$/i, 'Example'],
    ['rule', /^(?:Rule|Pattern):\s*(.*)$/i, 'Rule'],
    ['note', /^(?:NB|Note):\s*(.*)$/i, 'Note'],
    ['answer', /^Answer:\s*(.*)$/i, 'Answer'],
  ];
  for (const [kind, pattern, label] of patterns) {
    const match = line.match(pattern);
    if (match) return { kind, label, text: match[1] };
  }
  return null;
}

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-black/5 px-1 py-0.5">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function BodyContent({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const output: React.ReactNode[] = [];
  let index = 0;
  let key = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line || /^CHECK:/i.test(line)) {
      index += 1;
      continue;
    }
    if (line.startsWith('```')) {
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        if (!/^CHECK:/i.test(lines[index].trim())) code.push(lines[index]);
        index += 1;
      }
      index += 1;
      output.push(
        <pre key={key++} className="my-4 overflow-x-auto rounded-xl bg-[#0F172A] p-4 text-sm leading-6 text-slate-100">
          <code>{code.join('\n')}</code>
        </pre>
      );
      continue;
    }

    const callout = calloutFor(line);
    if (callout) {
      output.push(
        <aside key={key++} className={`my-3 rounded-r-xl border-l-4 px-4 py-3 ${CALLOUT_STYLES[callout.kind]}`}>
          <p className="text-[11px] font-bold uppercase tracking-wide">{callout.label}</p>
          <p className="mt-1 text-sm leading-6">{renderInline(callout.text)}</p>
        </aside>
      );
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      output.push(
        <h3 key={key++} className="my-3 font-heading text-lg font-bold text-[#1E293B]">
          {heading[2]}
        </h3>
      );
      index += 1;
      continue;
    }

    const numbered = line.match(/^(\d+)\.\s+(.+)$/);
    if (numbered) {
      output.push(
        <div key={key++} className="my-2 flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D9ECE8] text-xs font-bold tabular-nums text-[#16645E]">
            {numbered[1]}
          </span>
          <p className="pt-0.5 text-sm leading-6">{renderInline(numbered[2])}</p>
        </div>
      );
      index += 1;
      continue;
    }

    if (/^-\s+/.test(line)) {
      output.push(
        <p key={key++} className="my-1 pl-4 text-sm leading-6 before:mr-2 before:text-[#0D9488] before:content-['•']">
          {renderInline(line.replace(/^-\s+/, ''))}
        </p>
      );
      index += 1;
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^CHECK:/i.test(lines[index].trim()) &&
      !/^```/.test(lines[index].trim()) &&
      !/^(?:#{1,6}\s|\d+\.\s|-\s)/.test(lines[index].trim()) &&
      !calloutFor(lines[index].trim())
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    output.push(
      <p key={key++} className="my-3 text-[15px] leading-7 text-[#334155]">
        {renderInline(paragraph.join(' '))}
      </p>
    );
  }

  return <div>{output}</div>;
}

function quizText(item: QuizItem): string {
  return `${item.question}. ${item.options.map((option, index) => `${String.fromCharCode(65 + index)}: ${option}`).join('. ')}`;
}

export default function BookReader({ topicId, onBack }: BookReaderProps) {
  const [topic, setTopic] = useState<ReaderTopic | null>(null);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pageIndex, setPageIndex] = useState(0);
  const [lowData, setLowData] = useState(false);
  const [gistOpen, setGistOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [speechRate, setSpeechRate] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'next' | 'previous'>('next');
  const speechRef = useRef<SpeechEngine | null>(null);
  const pages = useMemo(() => (topic ? paginateTopic(topic) : []), [topic]);
  const page = pages[pageIndex];

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    fetch(`/api/topics/${encodeURIComponent(topicId)}`)
      .then(async (response) => {
        const result: unknown = await response.json();
        if (!response.ok) {
          const message =
            result && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
              ? result.error
              : 'Could not load this topic.';
          throw new Error(message);
        }
        return result as ReaderTopic & { locked?: boolean };
      })
      .then((result) => {
        if (!active) return;
        if (result.locked) {
          setLocked(true);
          setTopic(null);
          return;
        }
        setLocked(false);
        setTopic(result);
        setPageIndex(0);
        setAnswers({});
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Could not load this topic.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [topicId]);

  useEffect(() => {
    speechRef.current = initSpeechEngine();
    return () => {
      speechRef.current?.stop();
      speechRef.current = null;
    };
  }, []);

  const goToPage = useCallback(
    (nextIndex: number) => {
      const safeIndex = Math.max(0, Math.min(pages.length - 1, nextIndex));
      if (safeIndex === pageIndex) return;
      setFlipDirection(safeIndex > pageIndex ? 'next' : 'previous');
      setPageIndex(safeIndex);
      speechRef.current?.stop();
      setIsSpeaking(false);
      setIsPaused(false);
    },
    [pageIndex, pages.length]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest('input, textarea, select, button, [contenteditable="true"]') &&
        target.tagName !== 'BUTTON'
      ) {
        return;
      }
      if (event.key === 'ArrowLeft') goToPage(pageIndex - 1);
      if (event.key === 'ArrowRight') goToPage(pageIndex + 1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToPage, pageIndex]);

  const currentPageText = useMemo(() => {
    if (!page) return '';
    if (page.type === 'body') return `${page.title}. ${page.content ?? ''}`;
    if (page.type === 'quiz') {
      return (page.quiz ?? []).map(quizText).join('. ');
    }
    if (page.type === 'sources') return `Sources. ${(page.sources ?? []).join('. ')}`;
    return '';
  }, [page]);

  const playPage = () => {
    if (!speechRef.current) {
      setError('Listen Mode is not supported by this browser.');
      return;
    }
    speechRef.current.setRate(speechRate);
    setError('');
    setIsSpeaking(true);
    setIsPaused(false);
    speechRef.current.speak(currentPageText, {
      onEnd: () => {
        setIsSpeaking(false);
        setIsPaused(false);
        setPageIndex((current) => {
          if (current < pages.length - 1) {
            setFlipDirection('next');
            return current + 1;
          }
          return current;
        });
      },
      onError: () => {
        setIsSpeaking(false);
        setIsPaused(false);
        setError('Audio playback stopped. Try again.');
      },
    });
  };

  const stopPage = () => {
    speechRef.current?.stop();
    setIsSpeaking(false);
    setIsPaused(false);
  };

  const onRateChange = (rate: number) => {
    setSpeechRate(rate);
    speechRef.current?.setRate(rate);
  };

  const quiz = page?.type === 'quiz' ? page.quiz ?? [] : [];
  const answeredCount = quiz.filter((_, index) => answers[index] !== undefined).length;
  const quizComplete = quiz.length > 0 && answeredCount === quiz.length;
  const quizScore = quiz.reduce(
    (total, item, index) => total + (answers[index] === item.answer ? 1 : 0),
    0
  );
  const gistItems =
    topic?.gistSummary
      ?.split(/\r?\n/)
      .map((item) => item.replace(/^\s*(?:[-*]|\d+\.)\s*/, '').trim())
      .filter(Boolean) ?? [];

  const shareQuizScore = () => {
    if (!topic) return;
    const text = `I scored ${quizScore}/${quiz.length} on ${topic.title} in Jotta.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return (
      <div className="rounded-3xl bg-[#F4F2EA] p-8 text-center text-[#475569]" role="status">
        Loading your reader…
      </div>
    );
  }

  if (locked) {
    return (
      <div className="rounded-3xl bg-[#F4F2EA] p-8 text-center text-[#1E293B]">
        <BookOpen className="mx-auto h-8 w-8 text-[#0D9488]" strokeWidth={2} />
        <h2 className="mt-3 font-heading text-xl font-bold">This topic needs a Pass</h2>
        <p className="mt-2 text-sm text-slate-600">Free Preview topics can be read without a pass.</p>
        <button type="button" onClick={onBack} className="mt-5 rounded-xl bg-[#0D9488] px-4 py-2 text-sm font-bold text-white">
          Back to topics
        </button>
      </div>
    );
  }

  if (!topic || !page) {
    return (
      <div className="rounded-3xl bg-[#F4F2EA] p-8 text-center text-[#1E293B]" role="alert">
        <p>{error || 'This topic has no reader content yet.'}</p>
        <button type="button" onClick={onBack} className="mt-4 rounded-xl bg-[#1D2028] px-4 py-2 text-sm font-semibold text-white">
          Back to topics
        </button>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-3xl bg-[#F4F2EA] text-[#1E293B] shadow-2xl">
      <div className="border-b border-[#D8D6CD] bg-[#F4F2EA]/95 px-4 py-3">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} aria-label="Back to course topics" className="rounded-lg p-2 text-slate-700 hover:bg-black/5">
            <ArrowLeft className="h-5 w-5" strokeWidth={2} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-slate-600">Page {pageIndex + 1} of {pages.length}</span>
              <button
                type="button"
                onClick={() => setLowData((value) => !value)}
                aria-pressed={lowData}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                  lowData ? 'border-[#0D9488] bg-[#DDF2ED] text-[#12645D]' : 'border-slate-300 text-slate-600'
                }`}
              >
                <WifiOff className="h-3.5 w-3.5" strokeWidth={2} />
                Low-Data Mode
              </button>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#D9D8D1]">
              <div className="h-full rounded-full bg-gradient-to-r from-[#0D9488] to-[#2563EB] transition-[width]" style={{ width: `${((pageIndex + 1) / pages.length) * 100}%` }} />
            </div>
          </div>
        </div>
      </div>

      <div className="relative min-h-[440px] px-5 py-7 sm:px-8" style={{ perspective: 1200 }}>
        <button
          type="button"
          onClick={() => goToPage(pageIndex - 1)}
          disabled={pageIndex === 0}
          aria-label="Previous page"
          className="absolute inset-y-0 left-0 z-10 w-[16%] cursor-w-resize disabled:cursor-default"
        />
        <button
          type="button"
          onClick={() => goToPage(pageIndex + 1)}
          disabled={pageIndex === pages.length - 1}
          aria-label="Next page"
          className="absolute inset-y-0 right-0 z-10 w-[16%] cursor-e-resize disabled:cursor-default"
        />

        <article
          key={pageIndex}
          className="relative z-0 mx-auto max-w-2xl"
          style={{
            transformStyle: 'preserve-3d',
            animation: lowData ? 'none' : `${flipDirection === 'next' ? 'jottaReaderFlipNext' : 'jottaReaderFlipPrevious'} 420ms ease-out`,
          }}
        >
          {page.type === 'cover' && (
            <div className="flex min-h-[390px] flex-col items-center justify-center text-center">
              <span className="rounded-full bg-[#DDF2ED] px-3 py-1 text-xs font-bold tracking-wide text-[#12645D]">
                {topic.course.code}
              </span>
              <h1 className="mt-5 max-w-xl font-heading text-3xl font-extrabold leading-tight text-[#17212B] sm:text-4xl">{topic.title}</h1>
              <p className="mt-4 text-sm text-slate-600">
                {page.readingMinutes} min read <span className="mx-1.5">·</span> {page.totalPages} pages
              </p>
              {page.verifiedBy && (
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" strokeWidth={2} /> Verified by {page.verifiedBy}
                </span>
              )}
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => setGistOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#18242B] px-4 py-3 text-sm font-bold text-white hover:bg-[#24343D]">
                  <Zap className="h-4 w-4 text-[#B6FF55]" strokeWidth={2} /> 60-Second Gist
                </button>
                <button type="button" onClick={() => goToPage(1)} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-4 py-3 text-sm font-bold text-white">
                  <BookOpen className="h-4 w-4" strokeWidth={2} /> Start Reading
                </button>
              </div>
            </div>
          )}

          {page.type === 'body' && (
            <>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0D827B]">{topic.course.code} · {topic.chapter}</p>
              <h2 className="mb-5 font-heading text-2xl font-bold text-[#17212B]">{page.title}</h2>
              <BodyContent content={page.content ?? ''} />
            </>
          )}

          {page.type === 'quiz' && (
            <div>
              <p className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0D827B]">
                <CircleHelp className="h-4 w-4" strokeWidth={2} /> Quick Check
              </p>
              <h2 className="mb-5 font-heading text-2xl font-bold text-[#17212B]">{page.title}</h2>
              <div className="space-y-5">
                {quiz.map((item, questionIndex) => (
                  <section key={`${questionIndex}-${item.question}`} className="rounded-2xl border border-[#D7D7D0] bg-white/70 p-4">
                    <h3 className="font-semibold leading-6">{item.question}</h3>
                    <div className="mt-3 grid gap-2">
                      {item.options.map((option, optionIndex) => {
                        const selected = answers[questionIndex] === optionIndex;
                        const answered = answers[questionIndex] !== undefined;
                        const correct = optionIndex === item.answer;
                        const stateClass = !answered
                          ? 'border-[#D5D8DB] bg-white hover:border-[#0D9488]'
                          : correct
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                            : selected
                              ? 'border-rose-400 bg-rose-50 text-rose-900'
                              : 'border-[#D5D8DB] bg-white text-slate-500';
                        return (
                          <button
                            key={optionIndex}
                            type="button"
                            disabled={answered}
                            onClick={() => setAnswers((previous) => ({ ...previous, [questionIndex]: optionIndex }))}
                            className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${stateClass}`}
                          >
                            <span>{String.fromCharCode(65 + optionIndex)}. {option}</span>
                            {answered && correct && <Check className="h-4 w-4 shrink-0" strokeWidth={2} />}
                            {answered && selected && !correct && <X className="h-4 w-4 shrink-0" strokeWidth={2} />}
                          </button>
                        );
                      })}
                    </div>
                    {answers[questionIndex] !== undefined && item.why && (
                      <p className="mt-3 rounded-lg bg-[#E9F1EF] px-3 py-2 text-sm leading-5 text-[#28534E]">{item.why}</p>
                    )}
                  </section>
                ))}
              </div>
              {quizComplete && (
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                  <p className="font-heading text-lg font-bold text-emerald-900">Quiz complete</p>
                  <p className="mt-1 text-sm text-emerald-800">
                    Score: <span className="font-bold tabular-nums">{Math.round((quizScore / quiz.length) * 100)}%</span> ({quizScore}/{quiz.length})
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setAnswers({})} className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-bold text-white">
                      <RotateCcw className="h-4 w-4" strokeWidth={2} /> Try Again
                    </button>
                    <button type="button" onClick={shareQuizScore} className="inline-flex items-center gap-2 rounded-lg border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-900">
                      <Share2 className="h-4 w-4" strokeWidth={2} /> Share Score on WhatsApp
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {page.type === 'sources' && (
            <>
              <h2 className="mb-5 font-heading text-2xl font-bold text-[#17212B]">{page.title}</h2>
              <ol className="space-y-3">
                {(page.sources ?? []).map((source) => (
                  <li key={source} className="break-all rounded-xl border border-[#D7D7D0] bg-white/70 p-3 text-sm">
                    <a href={source} target="_blank" rel="noreferrer" className="text-[#1767A5] underline underline-offset-2">{source}</a>
                  </li>
                ))}
              </ol>
            </>
          )}
        </article>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8D6CD] px-4 py-3">
        <button
          type="button"
          onClick={() => goToPage(pageIndex - 1)}
          disabled={pageIndex === 0}
          className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={2} /> Prev
        </button>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (isSpeaking && !isPaused) {
                speechRef.current?.pause();
                setIsPaused(true);
              } else if (isPaused) {
                speechRef.current?.resume();
                setIsPaused(false);
              } else {
                playPage();
              }
            }}
            disabled={!currentPageText}
            aria-label={isSpeaking && !isPaused ? 'Pause Listen Mode' : 'Play Listen Mode'}
            className="inline-flex items-center gap-2 rounded-lg bg-[#17212B] px-3 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {isSpeaking && !isPaused ? <Pause className="h-4 w-4" strokeWidth={2} /> : <Play className="h-4 w-4" strokeWidth={2} />}
            {isPaused ? 'Resume' : isSpeaking ? 'Pause' : 'Listen'}
          </button>
          <button type="button" onClick={stopPage} disabled={!isSpeaking} aria-label="Stop Listen Mode" className="rounded-lg p-2 text-slate-600 disabled:opacity-40">
            <Square className="h-4 w-4" strokeWidth={2} />
          </button>
          <label className="sr-only" htmlFor="reader-speed">Listen speed</label>
          <select
            id="reader-speed"
            value={speechRate}
            onChange={(event) => onRateChange(Number(event.target.value))}
            className="rounded-lg border border-[#D0D1CC] bg-white px-2 py-2 text-xs font-semibold tabular-nums text-slate-700"
          >
            {[0.8, 1, 1.2, 1.5].map((rate) => <option key={rate} value={rate}>{rate.toFixed(1)}x</option>)}
          </select>
        </div>
        <button
          type="button"
          onClick={() => goToPage(pageIndex + 1)}
          disabled={pageIndex === pages.length - 1}
          className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
        >
          Next <ChevronRight className="h-4 w-4" strokeWidth={2} />
        </button>
      </div>
      {error && <p role="status" className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-center text-xs text-rose-800">{error}</p>}

      {gistOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" role="presentation" onClick={() => setGistOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="gist-title"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#313743] bg-[#14161B] p-5 text-[#F5F5F7] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B6FF55]">
                  <Zap className="h-4 w-4" strokeWidth={2} /> Last-minute revision
                </p>
                <h2 id="gist-title" className="mt-2 font-heading text-xl font-bold">60-Second Gist</h2>
              </div>
              <button type="button" onClick={() => setGistOpen(false)} aria-label="Close 60-Second Gist" className="rounded-lg p-2 text-slate-400 hover:bg-white/5">
                <X className="h-5 w-5" strokeWidth={2} />
              </button>
            </div>
            <ul className="mt-4 space-y-3">
              {gistItems.length ? gistItems.map((item, index) => (
                <li key={`${index}-${item}`} className="flex gap-3 text-sm leading-6 text-slate-200">
                  <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#00D6C9]" strokeWidth={2} /> {item}
                </li>
              )) : (
                <li className="text-sm leading-6 text-slate-400">A quick revision summary is not available for this topic yet.</li>
              )}
            </ul>
          </section>
        </div>
      )}

      <style jsx global>{`
        @keyframes jottaReaderFlipNext {
          from { opacity: 0.65; transform: rotateY(-7deg) translateX(12px); transform-origin: left center; }
          to { opacity: 1; transform: rotateY(0) translateX(0); }
        }
        @keyframes jottaReaderFlipPrevious {
          from { opacity: 0.65; transform: rotateY(7deg) translateX(-12px); transform-origin: right center; }
          to { opacity: 1; transform: rotateY(0) translateX(0); }
        }
      `}</style>
    </section>
  );
}
