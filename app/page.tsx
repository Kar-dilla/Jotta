'use client';
import React, { useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Search,
  Flame,
  ChevronRight,
  Lock,
  CheckCircle2,
} from 'lucide-react';

export default function HomePage() {
  const [level, setLevel] = useState<'100' | '200'>('100');
  const [searchQuery, setSearchQuery] = useState('');

  const foundingSeatsLeft = 37;

  return (
    <div className="min-h-screen bg-paper-surface pb-20">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-700 via-brand-500 to-blue-600 flex items-center justify-center shadow-sm relative">
            <BookOpen className="w-5 h-5 text-white" />
            <Sparkles className="w-3 h-3 text-electric-gold absolute top-1 right-1" />
          </div>
          <span className="font-extrabold text-xl tracking-tight text-ink-primary">Jotta</span>
        </div>

        <div className="flex items-center gap-2">
          <button className="px-3.5 py-1.5 bg-brand-50 text-brand-700 text-xs font-bold rounded-xl border border-brand-200">
            Sign In
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 pt-4 space-y-4">
        <div className="p-3.5 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-electric-gold/30 rounded-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-amber-500/20 text-electric-gold rounded-lg">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <p className="text-xs font-extrabold text-amber-950">Founding Semester Offer</p>
              <p className="text-[11px] text-amber-900 font-medium">₦2,500 instead of ₦3,000</p>
            </div>
          </div>
          <span className="text-[11px] font-black bg-electric-gold text-slate-950 px-2.5 py-1 rounded-full shadow-sm">
            {foundingSeatsLeft} of 100 left
          </span>
        </div>

        <div className="p-6 bg-gradient-to-br from-brand-800 via-brand-700 to-teal-900 text-white rounded-3xl shadow-xl relative overflow-hidden">
          <span className="inline-block text-[11px] font-bold tracking-wider uppercase bg-white/10 px-2.5 py-0.5 rounded-full text-brand-100 mb-2">
            Public Health Department
          </span>
          <h1 className="text-2xl font-black leading-tight tracking-tight mb-2">
            Study smarter, <br />not longer.
          </h1>
          <p className="text-xs text-brand-100 leading-relaxed mb-4">
            Undergraduate notes broken into plain words, worked examples, and instant exam quizzes.
          </p>

          <button className="w-full py-3 bg-brand-500 hover:bg-brand-400 text-slate-950 font-black rounded-xl text-sm shadow-tactile-dark active:translate-y-1 transition-all flex items-center justify-center gap-1.5">
            Get Your Study Pass <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-white border border-stone-200 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-electric-gold">
              <Flame className="w-5 h-5 fill-electric-gold" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-900">Term of the Day</span>
                <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-1.5 py-0.5 rounded">8:00 AM WAT</span>
              </div>
              <p className="text-[11px] text-slate-500">Solve today&apos;s puzzle in 3 tries</p>
            </div>
          </div>
          <button className="px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl active:translate-y-0.5">
            Play
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics or terms (e.g. Epidemiology)..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex gap-2 p-1 bg-stone-200/70 rounded-xl">
          <button
            onClick={() => setLevel('100')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              level === '100' ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'
            }`}
          >
            100 Level
          </button>
          <button
            onClick={() => setLevel('200')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              level === '200' ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'
            }`}
          >
            200 Level
          </button>
        </div>

        <div className="space-y-3">
          <div className="p-4 bg-white border border-stone-200 rounded-2xl shadow-sm hover:border-brand-500 transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded-md">
                PUH 101
              </span>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Free Preview
              </span>
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">
              Introduction to Public Health &amp; Disease Surveillance
            </h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Principles of epidemiology, disease vectors, and health indicators.
            </p>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-stone-100">
              <span className="text-slate-500 text-[11px]">8 Topics • Quizzes included</span>
              <span className="font-bold text-brand-700 flex items-center gap-0.5">
                Open Course <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          <div className="p-4 bg-white border border-stone-200 rounded-2xl shadow-sm opacity-90">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-slate-700 bg-stone-100 px-2 py-0.5 rounded-md">
                PUH 102
              </span>
              <span className="text-[11px] font-bold text-slate-600 bg-stone-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                <Lock className="w-3 h-3 text-slate-400" /> Pass Required
              </span>
            </div>
            <h3 className="font-bold text-sm text-slate-900 mb-1">
              Environmental Health &amp; Sanitation Systems
            </h3>
            <p className="text-[11px] text-slate-500 mb-3">
              Water purification, waste disposal, and urban sanitation regulations.
            </p>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-stone-100">
              <span className="text-slate-500 text-[11px]">6 Topics</span>
              <span className="font-semibold text-slate-400 flex items-center gap-0.5">
                Unlock with Pass <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>

        <footer className="pt-6 border-t border-stone-200 text-center space-y-2">
          <div className="flex justify-center gap-4 text-xs font-medium text-slate-500">
            <a href="/cgpa" className="hover:text-brand-700 font-bold text-brand-700">CGPA Calculator</a>
            <span>•</span>
            <a href="/terms" className="hover:text-brand-700">Terms &amp; Privacy</a>
            <span>•</span>
            <a href="/faq" className="hover:text-brand-700">FAQ</a>
          </div>
          <p className="text-[11px] text-slate-400">
            Jotta Ventures © 2026. Built for Nigerian tertiary institutions.
          </p>
        </footer>
      </main>
    </div>
  );
}
