'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart2,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Home,
  Lightbulb,
  List,
  Maximize2,
  Moon,
  MoreHorizontal,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Share2,
  Square,
  Sun,
  WifiOff,
  X,
  Zap,
} from 'lucide-react';
import { initSpeechEngine, type SpeechEngine } from '@/lib/reader/listenEngine';
import { paginateTopic, type QuizItem } from '@/lib/reader/paginateTopic';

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

type CalloutKind = 'definition' | 'rule' | 'simple' | 'note' | 'analogy' | 'example' | 'answer';
interface Callout {
  kind: CalloutKind;
  label: string;
  text: string;
  bullets: string[];
}

function calloutFor(line: string): Callout | null {
  const definition = line.match(/^(.+?)\s+["“]?can be defined as["”]?\s*(.*)$/i);
  if (definition) {
    return {
      kind: 'definition',
      label: 'Key Definition',
      text: `${definition[1]} ${definition[2]}`.trim(),
      bullets: [],
    };
  }
  const patterns: Array<[CalloutKind, RegExp, string]> = [
    ['simple', /^(?:In simple words|In a nutshell):\s*(.*)$/i, 'In Simple Words'],
    ['note', /^(?:NB|Note):\s*(.*)$/i, 'Quick Note'],
    ['analogy', /^(?:Think of it like|Why it works):\s*(.*)$/i, 'Think of It Like'],
    ['example', /^(?:Examples?|Practical context):\s*(.*)$/i, 'Examples'],
    ['rule', /^(?:Rule|Pattern):\s*(.*)$/i, 'Key Rule'],
    ['answer', /^Answer:\s*(.*)$/i, 'Answer'],
  ];
  for (const [kind, pattern, label] of patterns) {
    const match = line.match(pattern);
    if (match) return { kind, label, text: match[1], bullets: [] };
  }
  return null;
}

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-black/10 px-1 py-0.5">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) return <em key={index}>{part.slice(1, -1)}</em>;
    return part;
  });
}

function sanitizeSvg(source: string): string {
  return source
    .replace(/<script\b[^>]*>[\s\S]*?(?:<\/script\s*>|$)/gi, '')
    .replace(/<(?:iframe|object)\b[^>]*>[\s\S]*?<\/(?:iframe|object)\s*>/gi, '')
    .replace(/<(?:iframe|object)\b[^>]*\/?>/gi, '')
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(?:href|xlink:href)\s*=\s*(["'])\s*javascript:[\s\S]*?\1/gi, '')
    .replace(/javascript:/gi, '');
}

const DAY_CALLOUTS: Record<CalloutKind, string> = {
  definition: 'border-blue-200/80 bg-blue-50 text-slate-800',
  rule: 'border-blue-200/80 bg-blue-50 text-slate-800',
  simple: 'border-amber-200 bg-amber-50/90 text-slate-800',
  note: 'border-amber-200 bg-amber-50/90 text-slate-800',
  analogy: 'border-sky-200 bg-sky-50 text-slate-800',
  example: 'border-sky-200 bg-sky-50 text-slate-800',
  answer: 'border-emerald-200 bg-emerald-50 text-emerald-900',
};

const NIGHT_CALLOUTS: Record<CalloutKind, string> = {
  definition: 'border-[#193842] bg-[#0D1E24] text-slate-100',
  rule: 'border-[#193842] bg-[#0D1E24] text-slate-100',
  simple: 'border-[#343F17] bg-[#1C2111] text-slate-100',
  note: 'border-[#343F17] bg-[#1C2111] text-slate-100',
  analogy: 'border-slate-700 bg-[#151C24] text-slate-100',
  example: 'border-slate-700 bg-[#151C24] text-slate-100',
  answer: 'border-emerald-900 bg-emerald-950/60 text-emerald-100',
};

function BodyContent({
  content,
  dark,
  onZoomSvg,
}: {
  content: string;
  dark: boolean;
  onZoomSvg: (svg: string) => void;
}) {
  const lines = content.split(/\r?\n/);
  const output: ReactNode[] = [];
  let index = 0;
  let key = 0;
  const mutedText = dark ? 'text-slate-300' : 'text-slate-800';
  const sectionAccent = dark ? 'bg-[#00D6C9]' : 'bg-[#2563EB]';
  const calloutTitleColors: Record<CalloutKind, string> = {
    definition: dark ? 'text-[#00D6C9]' : 'text-[#2563EB]',
    rule: dark ? 'text-[#00D6C9]' : 'text-[#2563EB]',
    simple: dark ? 'text-[#B6FF55]' : 'text-[#D97706]',
    note: dark ? 'text-[#B6FF55]' : 'text-[#D97706]',
    analogy: dark ? 'text-sky-300' : 'text-sky-700',
    example: dark ? 'text-sky-300' : 'text-sky-700',
    answer: dark ? 'text-emerald-300' : 'text-emerald-700',
  };
  const calloutIcons: Record<CalloutKind, typeof Lightbulb> = {
    definition: Lightbulb,
    rule: Bookmark,
    simple: BarChart2,
    note: AlertTriangle,
    analogy: Lightbulb,
    example: BarChart2,
    answer: CheckCircle2,
  };

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line || /^CHECK:/i.test(line)) {
      index += 1;
      continue;
    }
    if (line.startsWith('```')) {
      const language = line.slice(3).trim().toLowerCase();
      const block: string[] = [];
      index += 1;
      while (index < lines.length && !lines[index].trim().startsWith('```')) {
        if (!/^CHECK:/i.test(lines[index].trim())) block.push(lines[index]);
        index += 1;
      }
      index += 1;
      if (language === 'svg') {
        const svg = sanitizeSvg(block.join('\n'));
        output.push(
          <button
            type="button"
            key={key++}
            onClick={() => onZoomSvg(svg)}
            aria-label="Zoom illustrated diagram"
            className={`group relative my-5 block w-full overflow-hidden rounded-2xl border p-3 text-left ${
              dark ? 'border-[#262B36] bg-[#14161B]' : 'border-slate-200 bg-white/80'
            }`}
          >
            <div className="w-full overflow-hidden [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-h-[280px] [&_svg]:w-full [&_svg]:max-w-full [&_svg]:object-contain" dangerouslySetInnerHTML={{ __html: svg }} />
            <span className={`mt-2 inline-flex items-center gap-1.5 text-xs font-semibold ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
              <Maximize2 className="h-3.5 w-3.5" strokeWidth={2} /> Tap to zoom
            </span>
          </button>
        );
      } else {
        output.push(
          <pre key={key++} className="my-4 overflow-x-auto rounded-xl bg-[#0F172A] p-4 text-sm leading-6 text-slate-100">
            <code>{block.join('\n')}</code>
          </pre>
        );
      }
      continue;
    }

    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      output.push(
        <h2 key={key++} className="my-7 flex items-center gap-3 font-heading text-xl font-bold">
          <span className={`h-5 w-1 shrink-0 rounded-full ${sectionAccent}`} />
          {heading[1]}
        </h2>
      );
      index += 1;
      continue;
    }

    const callout = calloutFor(line);
    if (callout) {
      index += 1;
      if (callout.kind === 'example') {
        while (index < lines.length && /^\s*[*-]\s+/.test(lines[index])) {
          callout.bullets.push(lines[index].replace(/^\s*[*-]\s+/, '').trim());
          index += 1;
        }
      }
      const Icon = calloutIcons[callout.kind];
      const divider = dark ? 'bg-white/15' : 'bg-slate-300';
      output.push(
        <aside key={key++} className={`my-5 flex gap-3 rounded-2xl border p-4 ${dark ? NIGHT_CALLOUTS[callout.kind] : DAY_CALLOUTS[callout.kind]}`}>
          <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${calloutTitleColors[callout.kind]}`} strokeWidth={2} />
          <span className={`w-px shrink-0 ${divider}`} />
          <div className="min-w-0">
            <p className={`text-sm font-bold ${calloutTitleColors[callout.kind]}`}>{callout.label}</p>
            {callout.text && <p className="mt-1 text-[16px] leading-[1.75]">{renderInline(callout.text)}</p>}
            {callout.bullets.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {callout.bullets.map((bullet, bulletIndex) => (
                  <li key={`${bulletIndex}-${bullet}`} className="flex gap-2 text-[16px] leading-[1.75]">
                    <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${sectionAccent}`} />
                    <span>{renderInline(bullet)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      );
      continue;
    }

    const numbered = line.match(/^(\d+)\.\s+(.+)$/);
    if (numbered) {
      output.push(
        <div key={key++} className="my-3 flex items-start gap-3">
          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
            dark ? 'bg-[#00D6C9]/15 text-[#00D6C9]' : 'bg-blue-100 text-blue-700'
          }`}>{numbered[1]}</span>
          <p className={`text-[16px] leading-[1.75] ${mutedText}`}>{renderInline(numbered[2])}</p>
        </div>
      );
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      output.push(
        <p key={key++} className={`my-2 flex gap-2 text-[16px] leading-[1.75] ${mutedText}`}>
          <span className={`mt-3 h-1.5 w-1.5 shrink-0 rounded-full ${sectionAccent}`} />
          <span>{renderInline(line.replace(/^[-*]\s+/, ''))}</span>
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
      !/^(?:#{1,6}\s|\d+\.\s|[-*]\s)/.test(lines[index].trim()) &&
      !calloutFor(lines[index].trim())
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    output.push(<p key={key++} className={`my-4 text-[16px] leading-[1.75] ${mutedText}`}>{renderInline(paragraph.join(' '))}</p>);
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
  const [isDarkReader, setIsDarkReader] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [contentsOpen, setContentsOpen] = useState(false);
  const [gistOpen, setGistOpen] = useState(false);
  const [zoomedSvg, setZoomedSvg] = useState<string | null>(null);
  const [diagramZoom, setDiagramZoom] = useState(1);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [speechRate, setSpeechRate] = useState(1);
  const [naturalPacing, setNaturalPacing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [flipDirection, setFlipDirection] = useState<'next' | 'previous'>('next');
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const pinchStart = useRef<{ distance: number; zoom: number } | null>(null);
  const speechRef = useRef<SpeechEngine | null>(null);
  const pages = useMemo(() => (topic ? paginateTopic(topic) : []), [topic]);
  const page = pages[pageIndex];
  const shell = isDarkReader ? 'bg-[#0A0D12] text-[#F1F5F9]' : 'bg-[#FAF7F0] text-[#1E293B]';
  const muted = isDarkReader ? 'text-slate-400' : 'text-slate-500';
  const bodyText = isDarkReader ? 'text-slate-300' : 'text-slate-700';
  const divider = isDarkReader ? 'border-[#262B36]' : 'border-[#E6E2D9]';
  const pillStyle = isDarkReader
    ? 'border border-[#00D6C9]/40 bg-[#00D6C9]/10 text-[#00D6C9]'
    : 'bg-blue-100 text-blue-700';
  const accent = isDarkReader ? '#00D6C9' : '#2563EB';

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

  const stopSpeech = useCallback(() => {
    speechRef.current?.stop();
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const goToPage = useCallback(
    (nextIndex: number) => {
      const safeIndex = Math.max(0, Math.min(pages.length - 1, nextIndex));
      if (safeIndex === pageIndex) return;
      setFlipDirection(safeIndex > pageIndex ? 'next' : 'previous');
      setPageIndex(safeIndex);
      stopSpeech();
    },
    [pageIndex, pages.length, stopSpeech]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setZoomedSvg(null);
        setContentsOpen(false);
        setGistOpen(false);
        setMenuOpen(false);
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, button, [contenteditable="true"]')) return;
      if (event.key === 'ArrowLeft') goToPage(pageIndex - 1);
      if (event.key === 'ArrowRight') goToPage(pageIndex + 1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [goToPage, pageIndex]);

  const onTouchStart = (event: TouchEvent<HTMLElement>) => {
    const touch = event.changedTouches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };
  const onTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (!touchStart.current) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStart.current.x;
    const deltaY = touch.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY)) {
      goToPage(pageIndex + (deltaX < 0 ? 1 : -1));
    }
  };

  const currentPageText = useMemo(() => {
    if (!page) return '';
    if (page.type === 'body') return `${page.title}. ${page.content ?? ''}`;
    if (page.type === 'quiz') return (page.quiz ?? []).map(quizText).join('. ');
    if (page.type === 'sources') return `Sources. ${(page.sources ?? []).join('. ')}`;
    return '';
  }, [page]);
  const flashcardText = useMemo(() => {
    if (page?.type !== 'body') return '';
    const lines = (page.content ?? '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !/^CHECK:/i.test(line) && !/^#{1,6}\s/.test(line) && !/^```/.test(line));
    const takeaway = lines.find((line) => /^(?:in simple words|in a nutshell|answer|rule|pattern):/i.test(line))
      ?? lines.find((line) => !/^[-*]\s/.test(line));
    return (takeaway ?? '').replace(/^(?:in simple words|in a nutshell|answer|rule|pattern):\s*/i, '').replace(/[*#`]/g, '').slice(0, 180);
  }, [page]);

  const playPage = () => {
    if (!speechRef.current) {
      setError('Listen Mode is not supported by this browser.');
      return;
    }
    speechRef.current.setRate(speechRate);
    speechRef.current.setNaturalPacing(naturalPacing);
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

  const toggleListen = () => {
    if (isSpeaking && !isPaused) {
      speechRef.current?.pause();
      setIsPaused(true);
    } else if (isPaused) {
      speechRef.current?.resume();
      setIsPaused(false);
    } else {
      playPage();
    }
  };
  const quiz = page?.type === 'quiz' ? page.quiz ?? [] : [];
  const quizComplete = quiz.length > 0 && quiz.every((_, index) => answers[index] !== undefined);
  const quizScore = quiz.reduce((score, item, index) => score + (answers[index] === item.answer ? 1 : 0), 0);
  const gistItems =
    topic?.gistSummary?.split(/\r?\n/).map((item) => item.replace(/^\s*(?:[-*]|\d+\.)\s*/, '').trim()).filter(Boolean) ?? [];
  const shareQuizScore = () => {
    if (!topic) return;
    const text = `I scored ${quizScore}/${quiz.length} on ${topic.title} in Jotta.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  if (loading) {
    return <main className={`min-h-screen w-full p-8 text-center ${shell}`} role="status">Loading your reader…</main>;
  }
  if (locked) {
    return (
      <main className={`min-h-screen w-full p-8 text-center ${shell}`}>
        <BookOpen className="mx-auto h-8 w-8 text-[#00D6C9]" strokeWidth={2} />
        <h2 className="mt-3 font-heading text-xl font-bold">This topic needs a Pass</h2>
        <p className={`mt-2 text-sm ${muted}`}>Free Preview topics can be read without a pass.</p>
        <button type="button" onClick={onBack} className="mt-5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-bold text-white">Back to topics</button>
      </main>
    );
  }
  if (!topic || !page) {
    return (
      <main className={`min-h-screen w-full p-8 text-center ${shell}`} role="alert">
        <p>{error || 'This topic has no reader content yet.'}</p>
        <button type="button" onClick={onBack} className="mt-4 rounded-xl bg-[#1D2028] px-4 py-2 text-sm font-semibold text-white">Back to topics</button>
      </main>
    );
  }

  return (
    <main className={`relative min-h-screen w-full pb-28 transition-colors duration-200 ${shell}`}>
      <header className={`sticky top-0 z-20 border-b ${divider} ${isDarkReader ? 'bg-[#0A0D12]/95' : 'bg-[#FAF7F0]/95'} px-4 pb-3 pt-3 backdrop-blur-md`}>
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} aria-label="Back to course topics" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isDarkReader ? 'bg-white/5 text-white' : 'bg-black/5 text-slate-800'}`}>
              <ArrowLeft className="h-5 w-5" strokeWidth={2} />
            </button>
            <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${pillStyle}`}>{topic.course.code}</span>
            <div className="flex-1" />
            <button
              type="button"
              onClick={() => setIsDarkReader((current) => !current)}
              aria-label={isDarkReader ? 'Switch to Day mode' : 'Switch to Night mode'}
              className={`flex h-10 w-10 items-center justify-center rounded-full ${isDarkReader ? 'bg-white/5 text-[#00D6C9]' : 'bg-black/5 text-blue-700'}`}
            >
              {isDarkReader ? <Sun className="h-5 w-5" strokeWidth={2} /> : <Moon className="h-5 w-5" strokeWidth={2} />}
            </button>
            <div className="relative">
              <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-label="More reader options" aria-expanded={menuOpen} className={`flex h-10 w-10 items-center justify-center rounded-full ${isDarkReader ? 'bg-white/5 text-white' : 'bg-black/5 text-slate-800'}`}>
                <MoreHorizontal className="h-5 w-5" strokeWidth={2} />
              </button>
              {menuOpen && (
                <div className={`absolute right-0 top-12 z-30 w-56 rounded-2xl border p-2 shadow-xl ${isDarkReader ? 'border-[#262B36] bg-[#14161B]' : 'border-slate-200 bg-white'}`}>
                  <button type="button" onClick={() => { setLowData((value) => !value); setMenuOpen(false); }} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm ${isDarkReader ? 'hover:bg-white/5' : 'hover:bg-slate-100'}`}>
                    <WifiOff className="h-4 w-4" strokeWidth={2} /> Low-Data Mode {lowData ? 'On' : 'Off'}
                  </button>
                  <button type="button" onClick={() => { setGistOpen(true); setMenuOpen(false); }} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm ${isDarkReader ? 'hover:bg-white/5' : 'hover:bg-slate-100'}`}>
                    <Zap className="h-4 w-4 text-amber-500" strokeWidth={2} /> 60-Second Gist
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs">
            <BookOpen className={`h-4 w-4 ${isDarkReader ? 'text-[#00D6C9]' : 'text-blue-700'}`} strokeWidth={2} />
            <span className={muted}>Page {pageIndex + 1} of {pages.length} <span className="mx-1">•</span> ~{pages[0]?.readingMinutes ?? 1} min read</span>
          </div>
          <div className={`mt-2 h-1.5 overflow-hidden rounded-full ${isDarkReader ? 'bg-white/10' : 'bg-slate-200'}`}>
            <div className="h-full rounded-full transition-[width]" style={{ width: `${((pageIndex + 1) / pages.length) * 100}%`, backgroundColor: accent }} />
          </div>
        </div>
      </header>

      <article
        key={pageIndex}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="mx-auto max-w-3xl px-5 pb-10 pt-7 sm:px-8"
        style={{
          perspective: 1200,
          animation: lowData ? 'none' : `${flipDirection === 'next' ? 'jottaReaderFlipNext' : 'jottaReaderFlipPrevious'} 380ms ease-out`,
        }}
      >
        {page.type === 'cover' && (
          <div className="pb-5 pt-4">
            <h1 className="max-w-2xl font-heading text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">{topic.title}</h1>
            <p className={`mt-4 max-w-2xl text-lg leading-7 ${bodyText}`}>{topic.course.title}</p>
            <div className={`mt-6 flex items-center gap-2 text-sm ${muted}`}>
              <BookOpen className="h-5 w-5" strokeWidth={2} />
              <span>Page 1 of {page.totalPages} <span className="mx-1">•</span> ~{page.readingMinutes} min read</span>
            </div>
            {page.verifiedBy && (
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" strokeWidth={2} /> Verified by {page.verifiedBy}
              </span>
            )}
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" onClick={() => setGistOpen(true)} className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold ${isDarkReader ? 'bg-[#14161B] text-[#F1F5F9]' : 'bg-white text-slate-800 shadow-sm'}`}>
                <Zap className="h-4 w-4 text-amber-500" strokeWidth={2} /> 60-Second Gist
              </button>
              <button type="button" onClick={() => goToPage(1)} className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white" style={{ backgroundColor: accent }}>
                <BookOpen className="h-4 w-4" strokeWidth={2} /> Start Reading
              </button>
            </div>
          </div>
        )}

        {page.type === 'body' && (
          <div>
            <div className={`mb-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${pillStyle}`}>{topic.chapter}</div>
            <h1 className="mb-5 flex items-center gap-3 font-heading text-2xl font-bold leading-tight sm:text-3xl">
              <span className={`h-6 w-1 shrink-0 rounded-full ${isDarkReader ? 'bg-[#00D6C9]' : 'bg-[#2563EB]'}`} />
              {page.title}
            </h1>
            <BodyContent
              content={page.content ?? ''}
              dark={isDarkReader}
              onZoomSvg={(svg) => {
                setDiagramZoom(1);
                setZoomedSvg(svg);
              }}
            />
            {flashcardText && (
              <aside className={`mt-8 rounded-2xl border p-4 ${isDarkReader ? 'border-[#193842] bg-[#0D1E24]' : 'border-blue-200/80 bg-blue-50'}`}>
                <p className={`text-xs font-bold uppercase tracking-widest ${isDarkReader ? 'text-[#00D6C9]' : 'text-[#2563EB]'}`}>Quick Study Flashcard</p>
                <p className={`mt-2 text-[16px] leading-[1.75] ${isDarkReader ? 'text-slate-200' : 'text-slate-700'}`}>{flashcardText}</p>
              </aside>
            )}
          </div>
        )}

        {page.type === 'quiz' && (
          <div>
            <p className={`mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest ${isDarkReader ? 'text-[#00D6C9]' : 'text-blue-700'}`}>
              <CircleHelp className="h-4 w-4" strokeWidth={2} /> Quick Check
            </p>
            <h1 className="mb-6 font-heading text-2xl font-bold">{page.title}</h1>
            <div className="space-y-5">
              {quiz.map((item, questionIndex) => (
                <section key={`${questionIndex}-${item.question}`} className={`rounded-2xl border p-4 ${isDarkReader ? 'border-[#262B36] bg-[#14161B]' : 'border-slate-200 bg-white/80'}`}>
                  <h2 className="font-semibold leading-6">{item.question}</h2>
                  <div className="mt-3 grid gap-2">
                    {item.options.map((option, optionIndex) => {
                      const selected = answers[questionIndex] === optionIndex;
                      const answered = answers[questionIndex] !== undefined;
                      const correct = optionIndex === item.answer;
                      const feedback = !answered
                        ? isDarkReader ? 'border-[#323946] bg-[#0A0D12] hover:border-[#00D6C9]' : 'border-slate-200 bg-white hover:border-blue-400'
                        : correct ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                          : selected ? 'border-rose-400 bg-rose-50 text-rose-900'
                            : isDarkReader ? 'border-[#262B36] bg-[#0A0D12] text-slate-500' : 'border-slate-200 bg-white text-slate-500';
                      return (
                        <button key={optionIndex} type="button" disabled={answered} onClick={() => setAnswers((previous) => ({ ...previous, [questionIndex]: optionIndex }))} className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-3 text-left text-sm transition-colors ${feedback}`}>
                          <span>{String.fromCharCode(65 + optionIndex)}. {option}</span>
                          {answered && correct && <Check className="h-4 w-4 shrink-0" strokeWidth={2} />}
                          {answered && selected && !correct && <X className="h-4 w-4 shrink-0" strokeWidth={2} />}
                        </button>
                      );
                    })}
                  </div>
                  {answers[questionIndex] !== undefined && item.why && (
                    <p className={`mt-3 rounded-xl px-3 py-2.5 text-sm leading-6 ${isDarkReader ? 'bg-[#0D1E24] text-slate-200' : 'bg-blue-50 text-slate-700'}`}>{item.why}</p>
                  )}
                </section>
              ))}
            </div>
            {quizComplete && (
              <div className={`mt-5 rounded-2xl border p-4 ${isDarkReader ? 'border-emerald-900 bg-emerald-950/40' : 'border-emerald-200 bg-emerald-50'}`}>
                <p className="font-heading text-lg font-bold">Quiz complete</p>
                <p className="mt-1 text-sm">Score: <span className="font-bold tabular-nums">{Math.round((quizScore / quiz.length) * 100)}%</span> ({quizScore}/{quiz.length})</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setAnswers({})} className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-3 py-2 text-xs font-bold text-white"><RotateCcw className="h-4 w-4" strokeWidth={2} /> Try Again</button>
                  <button type="button" onClick={shareQuizScore} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold ${isDarkReader ? 'border-emerald-400 text-emerald-200' : 'border-emerald-700 text-emerald-900'}`}><Share2 className="h-4 w-4" strokeWidth={2} /> Share Score on WhatsApp</button>
                </div>
              </div>
            )}
          </div>
        )}

        {page.type === 'sources' && (
          <div>
            <h1 className="mb-5 flex items-center gap-3 font-heading text-2xl font-bold"><span className={`h-6 w-1 rounded-full ${isDarkReader ? 'bg-[#00D6C9]' : 'bg-[#2563EB]'}`} />{page.title}</h1>
            <ol className="space-y-3">
              {(page.sources ?? []).map((source) => (
                <li key={source} className={`break-all rounded-xl border p-3 text-sm ${isDarkReader ? 'border-[#262B36] bg-[#14161B]' : 'border-slate-200 bg-white/80'}`}>
                  <a href={source} target="_blank" rel="noreferrer" className={isDarkReader ? 'text-[#00D6C9] underline' : 'text-blue-700 underline'}>{source}</a>
                </li>
              ))}
            </ol>
          </div>
        )}
      </article>

      {error && <p role="status" className="mx-auto max-w-3xl px-5 pb-3 text-center text-xs text-rose-500">{error}</p>}

      <nav aria-label="Reader page navigation" className="fixed bottom-4 inset-x-0 z-30 mx-auto flex max-w-md items-center justify-between gap-1 rounded-full border border-[#262B36] bg-[#111318] px-4 py-2 text-white shadow-2xl">
        <button type="button" onClick={() => goToPage(0)} aria-label="Go to cover" className="flex min-w-12 flex-col items-center gap-0.5 text-[10px] text-slate-300">
          <Home className="h-5 w-5" strokeWidth={2} /> Cover
        </button>
        <button type="button" onClick={() => setContentsOpen(true)} aria-label="Open contents" className="flex min-w-12 flex-col items-center gap-0.5 text-[10px] text-slate-300">
          <List className="h-5 w-5" strokeWidth={2} /> Contents
        </button>
        <div className="flex items-center gap-1">
          <button type="button" onClick={toggleListen} disabled={!currentPageText} aria-label={isSpeaking && !isPaused ? 'Pause Listen Mode' : 'Play Listen Mode'} className="flex min-w-10 flex-col items-center gap-0.5 text-[10px] text-slate-300 disabled:opacity-40">
            {isSpeaking && !isPaused ? <Pause className="h-5 w-5" strokeWidth={2} /> : <Play className="h-5 w-5" strokeWidth={2} />}
            {isPaused ? 'Resume' : 'Listen'}
          </button>
          <label className="sr-only" htmlFor="reader-speed">Listen speed</label>
          <select id="reader-speed" value={speechRate} onChange={(event) => { const rate = Number(event.target.value); setSpeechRate(rate); speechRef.current?.setRate(rate); }} className="max-w-[52px] rounded-full border-0 bg-transparent px-1 py-1 text-[10px] text-white focus:outline-none">
            {[1, 1.2, 1.5].map((rate) => <option key={rate} value={rate} className="bg-[#111318]">{rate.toFixed(1)}x</option>)}
          </select>
          <button
            type="button"
            onClick={() => {
              const enabled = !naturalPacing;
              setNaturalPacing(enabled);
              speechRef.current?.setNaturalPacing(enabled);
            }}
            aria-pressed={naturalPacing}
            aria-label="Toggle natural narration pacing"
            className={`rounded-full px-2 py-1 text-[10px] font-semibold ${naturalPacing ? 'bg-[#00D6C9]/20 text-[#00D6C9]' : 'text-slate-400'}`}
          >
            Natural
          </button>
          {isSpeaking && (
            <button type="button" onClick={stopSpeech} aria-label="Stop Listen Mode" className="flex h-8 w-8 items-center justify-center rounded-full text-slate-300">
              <Square className="h-4 w-4" strokeWidth={2} />
            </button>
          )}
        </div>
        <button type="button" onClick={() => goToPage(pageIndex - 1)} disabled={pageIndex === 0} aria-label="Previous page" className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 disabled:opacity-40">
          <ChevronLeft className="h-5 w-5" strokeWidth={2} />
        </button>
        <button type="button" onClick={() => goToPage(pageIndex + 1)} disabled={pageIndex === pages.length - 1} aria-label="Next page" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40 ${isDarkReader ? 'bg-[#00D6C9] text-[#090A0D]' : 'bg-[#2563EB] text-white'}`}>
          <ChevronRight className="h-5 w-5" strokeWidth={2} />
        </button>
      </nav>

      {contentsOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55" role="presentation" onClick={() => setContentsOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="reader-contents-heading" onClick={(event) => event.stopPropagation()} className={`max-h-[75vh] w-full max-w-xl overflow-hidden rounded-t-3xl border p-5 shadow-2xl ${isDarkReader ? 'border-[#262B36] bg-[#111318]' : 'border-slate-200 bg-[#FAF7F0]'}`}>
            <div className="mb-4 flex items-center justify-between">
              <h2 id="reader-contents-heading" className="font-heading text-lg font-bold">Contents</h2>
              <button type="button" onClick={() => setContentsOpen(false)} aria-label="Close contents" className="rounded-full p-2"><X className="h-5 w-5" strokeWidth={2} /></button>
            </div>
            <div className="max-h-[58vh] space-y-1 overflow-y-auto">
              {pages.map((item, index) => (
                <button key={`${index}-${item.title}`} type="button" onClick={() => { goToPage(index); setContentsOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm ${pageIndex === index ? isDarkReader ? 'bg-[#00D6C9]/10 text-[#00D6C9]' : 'bg-blue-100 text-blue-800' : isDarkReader ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                  <span className="w-7 shrink-0 text-xs tabular-nums opacity-60">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate">{item.type === 'cover' ? 'Cover' : item.title}</span>
                  {item.type === 'quiz' && <CircleHelp className="h-4 w-4 shrink-0" strokeWidth={2} />}
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {gistOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-3 sm:items-center" role="presentation" onClick={() => setGistOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="gist-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-lg rounded-3xl border border-[#313743] bg-[#14161B] p-5 text-[#F5F5F7] shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B6FF55]"><Zap className="h-4 w-4" strokeWidth={2} /> Last-minute revision</p>
                <h2 id="gist-title" className="mt-2 font-heading text-xl font-bold">60-Second Gist</h2>
              </div>
              <button type="button" onClick={() => setGistOpen(false)} aria-label="Close 60-Second Gist" className="rounded-lg p-2 text-slate-400 hover:bg-white/5"><X className="h-5 w-5" strokeWidth={2} /></button>
            </div>
            <ul className="mt-4 space-y-3">
              {gistItems.length ? gistItems.map((item, index) => (
                <li key={`${index}-${item}`} className="flex gap-3 text-sm leading-6 text-slate-200"><CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[#00D6C9]" strokeWidth={2} />{item}</li>
              )) : <li className="text-sm leading-6 text-slate-400">A quick revision summary is not available for this topic yet.</li>}
            </ul>
          </section>
        </div>
      )}

      {zoomedSvg && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${isDarkReader ? 'bg-[#0A0D12]' : 'bg-[#FAF7F0]'}`}
          role="dialog"
          aria-modal="true"
          aria-label="Illustrated diagram zoom"
          onTouchStart={(event) => {
            if (event.touches.length === 2) {
              const dx = event.touches[0].clientX - event.touches[1].clientX;
              const dy = event.touches[0].clientY - event.touches[1].clientY;
              pinchStart.current = { distance: Math.hypot(dx, dy), zoom: diagramZoom };
            }
          }}
          onTouchMove={(event) => {
            if (event.touches.length !== 2 || !pinchStart.current) return;
            const dx = event.touches[0].clientX - event.touches[1].clientX;
            const dy = event.touches[0].clientY - event.touches[1].clientY;
            const distance = Math.hypot(dx, dy);
            setDiagramZoom(Math.min(3, Math.max(1, pinchStart.current.zoom * distance / pinchStart.current.distance)));
          }}
          onTouchEnd={() => {
            pinchStart.current = null;
          }}
        >
          <button type="button" onClick={() => setZoomedSvg(null)} aria-label="Close diagram zoom" className={`absolute right-4 top-4 rounded-full p-3 ${isDarkReader ? 'bg-[#14161B] text-white' : 'bg-white text-slate-800 shadow'}`}>
            <X className="h-5 w-5" strokeWidth={2} />
          </button>
          <div className="absolute bottom-5 right-5 z-10 flex items-center gap-2">
            <button type="button" onClick={() => setDiagramZoom((value) => Math.max(1, value - 0.25))} aria-label="Zoom diagram out" className={`rounded-full p-3 ${isDarkReader ? 'bg-[#14161B] text-white' : 'bg-white text-slate-800 shadow'}`}>
              <Minus className="h-5 w-5" strokeWidth={2} />
            </button>
            <button type="button" onClick={() => setDiagramZoom((value) => Math.min(3, value + 0.25))} aria-label="Zoom diagram in" className={`rounded-full p-3 ${isDarkReader ? 'bg-[#14161B] text-white' : 'bg-white text-slate-800 shadow'}`}>
              <Plus className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>
          <div className={`max-h-full w-full max-w-5xl overflow-auto rounded-2xl border p-4 ${isDarkReader ? 'border-[#262B36] bg-[#14161B]' : 'border-slate-200 bg-white'}`}>
            <div className="origin-top-left touch-pan-x touch-pan-y transition-transform" style={{ transform: `scale(${diagramZoom})` }}>
              <div className="w-full [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-h-[85vh] [&_svg]:w-full [&_svg]:max-w-full [&_svg]:object-contain" dangerouslySetInnerHTML={{ __html: zoomedSvg }} />
            </div>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes jottaReaderFlipNext {
          from { opacity: 0.72; transform: rotateY(-6deg) translateX(10px); transform-origin: left center; }
          to { opacity: 1; transform: rotateY(0) translateX(0); }
        }
        @keyframes jottaReaderFlipPrevious {
          from { opacity: 0.72; transform: rotateY(6deg) translateX(-10px); transform-origin: right center; }
          to { opacity: 1; transform: rotateY(0) translateX(0); }
        }
      `}</style>
    </main>
  );
}
