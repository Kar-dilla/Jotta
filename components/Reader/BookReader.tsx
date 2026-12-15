'use client';
import React, { useState, useEffect, useRef } from 'react';
import { 
  ArrowLeft, 
  Sun, 
  Moon, 
  BookOpen, 
  List, 
  Play, 
  Pause, 
  ChevronLeft, 
  ChevronRight,
  Bookmark,
  AlertTriangle,
  Maximize2,
  X,
  CheckCircle2,
  Zap
} from 'lucide-react';
import { ParsedTopic } from '@/lib/reader/paginateTopic';
import { initSpeechEngine, SpeechController } from '@/lib/reader/listenEngine';
import { QuizPage } from './QuizPage';

interface Props {
  parsedTopic: ParsedTopic;
  topicId: string;
  courseCode: string;
  isFree: boolean;
  hasPass: boolean;
  onBack: () => void;
  onSaveQuizScore: (score: number, total: number) => Promise<void>;
  onSimplifyPage: (pageText: string) => Promise<string>;
}

export function BookReader({
  parsedTopic,
  topicId,
  courseCode,
  onBack,
  onSaveQuizScore,
}: Props) {
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const [isDarkReader, setIsDarkReader] = useState(true); // Default to clean dark mode
  const [showContents, setShowContents] = useState(false);
  const [showGist, setShowGist] = useState(false);
  const [zoomSvg, setZoomSvg] = useState<string | null>(null);

  // Audio state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioSpeed, setAudioSpeed] = useState(1.0);
  const speechRef = useRef<SpeechController | null>(null);

  const currentPage = parsedTopic.pages[currentPageIndex];
  const totalPages = parsedTopic.totalPages;

  useEffect(() => {
    speechRef.current = initSpeechEngine(audioSpeed);
    return () => {
      speechRef.current?.stop();
    };
  }, [audioSpeed]);

  const handleNext = () => {
    if (currentPageIndex < totalPages - 1) {
      speechRef.current?.stop();
      setIsPlayingAudio(false);
      setCurrentPageIndex((p) => p + 1);
    }
  };

  const handlePrev = () => {
    if (currentPageIndex > 0) {
      speechRef.current?.stop();
      setIsPlayingAudio(false);
      setCurrentPageIndex((p) => p - 1);
    }
  };

  const toggleSpeech = () => {
    if (!speechRef.current) return;
    if (isPlayingAudio) {
      speechRef.current.pause();
      setIsPlayingAudio(false);
    } else {
      const text = currentPage.content.join('. ');
      speechRef.current.speak(text, () => {
        setIsPlayingAudio(false);
        if (currentPageIndex < totalPages - 1) handleNext();
      });
      setIsPlayingAudio(true);
    }
  };

  const renderBlocks = (blocks: string[]) => {
    return blocks.map((block, idx) => {
      const trimmed = block.trim();
      if (!trimmed) return null;

      // SVG Diagram block
      if (trimmed.startsWith('```svg')) {
        const svgContent = trimmed.replace(/```svg\n?/gi, '').replace(/```$/g, '');
        return (
          <div key={idx} className={`my-4 p-4 rounded-2xl border ${isDarkReader ? 'bg-[#14161B] border-[#262B36]' : 'bg-white border-slate-200'} shadow-sm`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Illustrated Diagram</span>
              <button onClick={() => setZoomSvg(svgContent)} className="flex items-center gap-1 text-xs font-bold text-[#00D6C9] hover:underline">
                <Maximize2 className="w-3.5 h-3.5" /> Tap to zoom
              </button>
            </div>
            <div className="overflow-x-auto flex justify-center py-2" dangerouslySetInnerHTML={{ __html: svgContent }} />
          </div>
        );
      }

      // Definition / Rule Callout Card
      if (/^(it|[A-Z][a-zA-Z\s]+)\s+can be defined as|^(Rule|Pattern):/i.test(trimmed)) {
        return (
          <div key={idx} className={`my-4 p-4 rounded-2xl border flex gap-3 ${isDarkReader ? 'bg-[#0D1E24] border-[#193842] text-slate-100' : 'bg-blue-50 border-blue-200 text-slate-900'}`}>
            <div className={`w-1 rounded-full shrink-0 ${isDarkReader ? 'bg-[#00D6C9]' : 'bg-[#2563EB]'}`} />
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-1" style={{ color: isDarkReader ? '#00D6C9' : '#2563EB' }}>
                <Bookmark className="w-4 h-4" /> Key Takeaway
              </div>
              <p className="text-[15px] leading-relaxed">{trimmed}</p>
            </div>
          </div>
        );
      }

      // Simple words / Note Callout Card
      if (/^(In simple words:|In a nutshell:|NB:|Note:)/i.test(trimmed)) {
        return (
          <div key={idx} className={`my-4 p-4 rounded-2xl border flex gap-3 ${isDarkReader ? 'bg-[#1C2111] border-[#343F17] text-slate-100' : 'bg-amber-50 border-amber-200 text-slate-900'}`}>
            <div className={`w-1 rounded-full shrink-0 ${isDarkReader ? 'bg-[#B6FF55]' : 'bg-amber-500'}`} />
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-1 text-amber-600 dark:text-[#B6FF55]">
                <AlertTriangle className="w-4 h-4" /> Quick Fact
              </div>
              <p className="text-[15px] leading-relaxed">{trimmed.replace(/^(In simple words:|In a nutshell:|NB:|Note:)\s*/i, '')}</p>
            </div>
          </div>
        );
      }

      // Section Heading
      if (trimmed.startsWith('## ') || (idx === 0 && currentPage.type === 'section')) {
        const titleText = trimmed.replace(/^##\s*/, '');
        return (
          <div key={idx} className="mt-6 mb-3 flex items-center gap-2.5">
            <div className={`w-1.5 h-6 rounded-full ${isDarkReader ? 'bg-[#00D6C9]' : 'bg-[#2563EB]'}`} />
            <h3 className={`font-heading font-extrabold text-xl tracking-tight ${isDarkReader ? 'text-white' : 'text-slate-900'}`}>{titleText}</h3>
          </div>
        );
      }

      return (
        <p key={idx} className={`my-3 text-[16px] leading-[1.8] font-normal ${isDarkReader ? 'text-slate-200' : 'text-slate-800'}`}>
          {trimmed}
        </p>
      );
    });
  };

  return (
    <div className={`min-h-screen w-full pb-28 transition-colors ${isDarkReader ? 'bg-[#090A0D] text-[#F5F5F7]' : 'bg-[#FAF7F0] text-[#1E293B]'}`}>
      {/* Top Bar */}
      <div className={`sticky top-0 z-30 px-4 py-3 flex items-center justify-between border-b ${isDarkReader ? 'bg-[#090A0D]/90 border-[#262B36]' : 'bg-[#FAF7F0]/90 border-slate-200'} backdrop-blur-md`}>
        <button onClick={onBack} className={`p-2 rounded-full border ${isDarkReader ? 'bg-[#14161B] border-[#262B36] text-white' : 'bg-white border-slate-200 text-slate-800'}`}>
          <ArrowLeft className="w-4 h-4" />
        </button>

        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${isDarkReader ? 'bg-[#00D6C9]/10 border-[#00D6C9]/30 text-[#00D6C9]' : 'bg-blue-100 border-blue-200 text-blue-700'}`}>
          {courseCode}
        </span>

        <button
          onClick={() => setIsDarkReader(!isDarkReader)}
          className={`p-2 rounded-full border ${isDarkReader ? 'bg-[#14161B] border-[#262B36] text-amber-400' : 'bg-white border-slate-200 text-slate-700'}`}
        >
          {isDarkReader ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>

      <div className="max-w-[40rem] mx-auto px-5 pt-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-2">
          <BookOpen className="w-4 h-4 text-[#00D6C9]" />
          <span>Page {currentPageIndex + 1} of {totalPages}</span>
          <span>•</span>
          <span>~{parsedTopic.estimatedMinutes} min read</span>
        </div>
        <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden mb-6">
          <div
            className={`h-full transition-all duration-300 ${isDarkReader ? 'bg-[#00D6C9]' : 'bg-[#2563EB]'}`}
            style={{ width: `${((currentPageIndex + 1) / totalPages) * 100}%` }}
          />
        </div>

        <div className="space-y-4">
          {currentPage.type === 'cover' && (
            <div className="py-10 text-center space-y-5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Undergraduate Master Note</span>
              <h1 className={`font-heading font-black text-3xl sm:text-4xl tracking-tight leading-tight ${isDarkReader ? 'text-white' : 'text-slate-900'}`}>
                {currentPage.title}
              </h1>
              {currentPage.content[0] && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {currentPage.content[0]}
                </div>
              )}

              <div className="pt-4 flex flex-col gap-3 max-w-xs mx-auto">
                <button
                  onClick={() => setShowGist(true)}
                  className="py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 bg-[#14161B] border border-[#262B36] text-[#B6FF55]"
                >
                  <Zap className="w-4 h-4 fill-[#B6FF55]" /> 60-Second Gist
                </button>
                <button
                  onClick={handleNext}
                  className="py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 bg-gradient-to-r from-[#00D6C9] to-[#2563EB] text-white shadow-md"
                >
                  Start Reading →
                </button>
              </div>
            </div>
          )}

          {currentPage.type === 'section' && <div>{renderBlocks(currentPage.content)}</div>}
          {currentPage.type === 'quiz' && currentPage.quizData && (
            <QuizPage questions={currentPage.quizData} topicId={topicId} onSaveScore={onSaveQuizScore} />
          )}
          {currentPage.type === 'sources' && (
            <div className="space-y-3 py-6">
              <h3 className={`font-heading font-bold text-xl ${isDarkReader ? 'text-white' : 'text-slate-900'}`}>Academic Sources</h3>
              <ul className="space-y-2 text-xs font-mono text-[#00D6C9]">
                {currentPage.content.map((url, i) => (
                  <li key={i} className="break-all underline"><a href={url} target="_blank" rel="noopener noreferrer">{url}</a></li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Floating Bottom Pill Dock */}
      <div className="fixed bottom-4 inset-x-0 z-30 max-w-md mx-auto px-4">
        <div className="rounded-full shadow-2xl px-5 py-2.5 flex items-center justify-between bg-[#111318] border border-[#262B36] text-white">
          <button onClick={() => setCurrentPageIndex(0)} className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-white">
            <BookOpen className="w-4 h-4" />
            <span className="text-[9px] font-bold">Cover</span>
          </button>
          <button onClick={() => setShowContents(true)} className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-white">
            <List className="w-4 h-4" />
            <span className="text-[9px] font-bold">Contents</span>
          </button>
          <button onClick={toggleSpeech} className="flex flex-col items-center gap-0.5 text-slate-400 hover:text-white">
            {isPlayingAudio ? <Pause className="w-4 h-4 text-[#00D6C9]" /> : <Play className="w-4 h-4" />}
            <span className="text-[9px] font-bold">{isPlayingAudio ? 'Pause' : 'Listen'}</span>
          </button>
          <button onClick={handlePrev} disabled={currentPageIndex === 0} className="p-1.5 text-slate-400 hover:text-white disabled:opacity-30">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={handleNext} disabled={currentPageIndex === totalPages - 1} className="w-10 h-10 rounded-full flex items-center justify-center bg-[#00D6C9] text-[#090A0D]">
            <ChevronRight className="w-5 h-5 font-black" />
          </button>
        </div>
      </div>

      {/* Contents Modal */}
      {showContents && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center">
          <div className="w-full max-w-md rounded-t-3xl p-5 space-y-3 max-h-[70vh] overflow-y-auto bg-[#14161B] border-t border-[#262B36] text-white">
            <div className="flex items-center justify-between border-b border-[#262B36] pb-2">
              <h3 className="font-heading font-bold text-base">Table of Contents</h3>
              <button onClick={() => setShowContents(false)} className="p-1"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-1.5">
              {parsedTopic.pages.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => { setCurrentPageIndex(idx); setShowContents(false); }}
                  className={`w-full text-left p-3 rounded-xl text-xs font-bold flex items-center justify-between ${currentPageIndex === idx ? 'bg-[#00D6C9]/20 text-[#00D6C9]' : 'hover:bg-slate-800'}`}
                >
                  <span>Page {p.pageNumber}: {p.title || (p.type === 'quiz' ? 'Practice Quiz' : 'Cover')}</span>
                  <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 60-Second Gist Modal */}
      {showGist && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl p-6 space-y-4 bg-[#14161B] border border-[#262B36] text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#262B36] pb-3">
              <span className="flex items-center gap-2 font-heading font-bold text-sm text-[#B6FF55]">
                <Zap className="w-4 h-4 fill-[#B6FF55]" /> 60-Second Gist (Exam Focus)
              </span>
              <button onClick={() => setShowGist(false)} className="p-1"><X className="w-5 h-5" /></button>
            </div>
            <div className="text-xs leading-relaxed space-y-2 text-slate-300">
              {parsedTopic.pages[1]?.content?.slice(0, 4).map((c, i) => (
                <p key={i}>• {c}</p>
              )) || <p>Review the core takeaways and practice quiz before exam day.</p>}
            </div>
            <button onClick={() => setShowGist(false)} className="w-full py-2.5 bg-[#00D6C9] text-slate-950 font-extrabold text-xs rounded-xl">
              Got It, Let&apos;s Read 🚀
            </button>
          </div>
        </div>
      )}

      {/* Zoom SVG Modal */}
      {zoomSvg && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-2xl bg-[#14161B] p-6 rounded-3xl shadow-2xl overflow-auto max-h-[85vh]">
            <button onClick={() => setZoomSvg(null)} className="absolute top-4 right-4 p-2 rounded-full bg-slate-800 text-white">
              <X className="w-5 h-5" />
            </button>
            <div className="py-8 flex justify-center" dangerouslySetInnerHTML={{ __html: zoomSvg }} />
          </div>
        </div>
      )}
    </div>
  );
      }
