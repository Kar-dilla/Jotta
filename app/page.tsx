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
    <div className="min-h-screen bg-[#F4F7F6] pb-20">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-[#167C78] to-blue-600 flex items-center justify-center shadow-sm relative">
            <BookOpen className="w-4 h-4 text-white" />
            <Sparkles className="w-2.5 h-2.5 text-amber-300 absolute top-1 right-1" />
          </div>
          <span className="font-extrabold text-lg tracking-tight text-slate-900">
            Jotta
          </span>
        </div>

        <button className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg transition-colors">
          Sign In
        </button>
      </header>

      <main className="max-w-[42rem] mx-auto px-4 pt-4 space-y-4">
        {/* Sleek Founding Offer Strip */}
        <div className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <p className="text-xs font-medium text-slate-700">
              <strong className="font-bold text-slate-900">Founding Pass:</strong>{' '}
              ₦2,500 <span className="line-through text-slate-400">₦3,000</span>
            </p>
          </div>
          <span className="text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80 px-2 py-0.5 rounded-md">
            {foundingSeatsLeft} / 100 left
          </span>
        </div>

        {/* High-Contrast Sleek Hero Card */}
        <div className="p-6 bg-gradient-to-br from-slate-900 via-[#0F3D3E] to-[#146361] text-white rounded-2xl shadow-lg relative overflow-hidden">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-[10px] font-bold tracking-widest uppercase bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-md text-teal-200">
              Public Health • 100 &amp; 200L
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight mb-2">
            Study smarter, not longer.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed mb-5 max-w-sm">
            University textbook topics broken into plain step-by-step notes, worked examples, and exam quizzes.
          </p>

          <button className="w-full py-3 bg-gradient-to-r from-[#167C78] to-blue-600 hover:opacity-95 text-white font-bold rounded-xl text-sm shadow-md active:scale-[0.99] transition-all flex items-center justify-center gap-1.5">
            Unlock Semester Pass <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Term of the Day (8:00 AM WAT) */}
        <div className="p-3.5 bg-white border border-slate-200 rounded-2xl shadow-sm flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-amber-400">
              <Flame className="w-5 h-5 fill-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900">Term of the Day</span>
                <span className="text-[10px] font-semibold text-[#146361] bg-[#EFFAF8] border border-teal-200/70 px-1.5 py-0.5 rounded">
                  8:00 AM WAT
                </span>
              </div>
              <p className="text-xs text-slate-500">3 clues • Earn daily streak points</p>
            </div>
          </div>
          <button className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold rounded-lg transition-colors">
            Play
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics or terms (e.g. Epidemiology)..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#167C78] focus:border-transparent"
          />
        </div>

        {/* Level Switcher */}
        <div className="flex gap-1.5 p-1 bg-slate-200/70 rounded-xl">
          <button
            onClick={() => setLevel('100')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              level === '100'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            100 Level
          </button>
          <button
            onClick={() => setLevel('200')}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              level === '200'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            200 Level
          </button>
        </div>

        {/* Course Cards */}
        <div className="space-y-3">
          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-[#167C78] transition-all">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-[#146361] bg-[#EFFAF8] border border-teal-200/70 px-2 py-0.5 rounded-md">
                PUH 101
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Free Preview
              </span>
            </div>
            <h3 className="font-bold text-[15px] text-slate-900 mb-1">
              Introduction to Public Health &amp; Disease Surveillance
            </h3>
            <p className="text-xs text-slate-500 mb-3 leading-relaxed">
              Principles of epidemiology, disease vectors, and health indicators.
            </p>
            <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-100">
              <span className="text-slate-500">8 Topics • Quizzes included</span>
              <span className="font-bold text-[#167C78] flex items-center gap-0.5">
                Open Course <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>

          <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                PUH 102
              </span>
              <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md flex items-center gap-1">
                <Lock className="w-3 h-3 text-slate-400" /> Pass Required
              </span>
            </div>
            <h3 className="font-bold text-[15px] text-slate-900 mb-1">
              Environmental Health &amp; Sanitation Systems
            </h3>
            <p className="text-xs text-slate-500 mb-3 leading-relaxed">
              Water purification, waste disposal, and urban sanitation regulations.
            </p>
            <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-100">
              <span className="text-slate-500">6 Topics</span>
              <span className="font-semibold text-slate-400 flex items-center gap-0.5">
                Unlock with Pass <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer className="pt-6 border-t border-slate-200 text-center space-y-2">
          <div className="flex justify-center gap-4 text-xs font-medium text-slate-500">
            <a href="/cgpa" className="text-[#167C78] font-bold hover:underline">
              CGPA Calculator
            </a>
            <span>•</span>
            <a href="/terms" className="hover:text-slate-900">
              Terms &amp; Privacy
            </a>
            <span>•</span>
            <a href="/faq" className="hover:text-slate-900">
              FAQ
            </a>
          </div>
          <p className="text-[11px] text-slate-400">
            Jotta Ventures © 2026. Built for Nigerian tertiary institutions.
          </p>
        </footer>
      </main>
    </div>
  );
}
