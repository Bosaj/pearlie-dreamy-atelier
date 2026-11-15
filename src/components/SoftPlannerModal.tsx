import React, { useState } from 'react';
import { X, Printer, FileDown, Sparkles, CheckSquare, Calendar } from 'lucide-react';
import type { Language } from '../data/atelierData';
import { SOUL_AFFIRMATIONS } from '../data/atelierData';
import {
  DEFAULT_PLANNER_DAYS,
  buildSoftPlannerPdfBytes,
  type PlannerDayEntry,
} from '../lib/plannerPdf';

interface SoftPlannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  lightMode: boolean;
}

const PLANNER_THEMES = [
  { id: 'lavender', name: 'Elarielle Lavender', accent: '#D8B4E2', bg: '#F8F2FB' },
  { id: 'rose', name: 'Soft Rose Quartz', accent: '#F9D5E5', bg: '#FFF6FA' },
  { id: 'mint', name: 'Celestine Matcha', accent: '#7FD1B9', bg: '#F2FCF8' },
];

export const SoftPlannerModal: React.FC<SoftPlannerModalProps> = ({
  isOpen,
  onClose,
  lang,
  lightMode,
}) => {
  const [weekLabel, setWeekLabel] = useState('Week of Focus · Stay Gentle');
  const [themeId, setThemeId] = useState(PLANNER_THEMES[0].id);
  const [priorities, setPriorities] = useState<[string, string, string]>([
    'Complete chapter summary calmly',
    '30m restorative movement & hydration',
    'Protect 8h restful sleep',
  ]);
  const [affirmation, setAffirmation] = useState(SOUL_AFFIRMATIONS.en[0]);
  const [days, setDays] = useState<PlannerDayEntry[]>(DEFAULT_PLANNER_DAYS);
  const [downloadedNotice, setDownloadedNotice] = useState(false);

  if (!isOpen) return null;

  const activeTheme = PLANNER_THEMES.find((t) => t.id === themeId) || PLANNER_THEMES[0];

  const handleDownloadPdf = () => {
    const bytes = buildSoftPlannerPdfBytes({
      weekLabel,
      themeName: activeTheme.name,
      priorities,
      affirmation,
      days,
    });
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pearlie-soft-life-planner-${new Date().toISOString().slice(0, 10)}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setDownloadedNotice(true);
    setTimeout(() => setDownloadedNotice(false), 2500);
  };

  const handlePrint = () => {
    window.print();
  };

  const updatePriority = (index: 0 | 1 | 2, value: string) => {
    setPriorities((prev) => {
      const next: [string, string, string] = [...prev] as [string, string, string];
      next[index] = value;
      return next;
    });
  };

  const updateDayField = (idx: number, field: 'studyFocus' | 'softCare', value: string) => {
    setDays((prev) => prev.map((d, i) => (i === idx ? { ...d, [field]: value } : d)));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-2xl"
      role="dialog"
      aria-modal="true"
      aria-label="Soft Life and Study Planner Generator"
    >
      <div className="animate-modal-enter relative w-full max-w-5xl max-h-[92dvh] overflow-y-auto p-2 rounded-[2.25rem] bg-white/[0.06] ring-1 ring-white/20">
        <div
          className={`rounded-[calc(2.25rem-0.5rem)] p-6 sm:p-8 relative ${
            lightMode ? 'bg-[#FDFBF7] text-[#1D1426]' : 'bg-[#100B18] text-white'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close planner modal"
            className="press-feedback absolute top-5 right-5 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center print:hidden"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mb-6 pr-10">
            <div className="text-[10px] font-mono-tech uppercase tracking-[0.22em] text-[#F9D5E5] flex items-center gap-2 mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>@__little.calmcorner · SOFT PLANNER 🤍 STUDIO</span>
            </div>
            <h3 className="font-display text-2xl sm:text-4xl font-medium">
              {lang === 'ar'
                ? 'مُخطِّط الحياة الهادئة والدراسة الأسبوعي ☁️'
                : lang === 'fr'
                ? 'Semainier Doux & Planificateur d’Études ☁️'
                : lang === 'es'
                ? 'Planificador Semanal Soft Life & Estudio ☁️'
                : 'Weekly Soft Life & Study Planner PDF Studio ☁️'}
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Customizer Inputs */}
            <div className="lg:col-span-5 space-y-4 print:hidden">
              <div>
                <label className="text-[11px] font-mono-tech uppercase opacity-70 block mb-1">
                  <Calendar className="w-3 h-3 inline mr-1" /> Week Label
                </label>
                <input
                  type="text"
                  value={weekLabel}
                  onChange={(e) => setWeekLabel(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2 text-xs bg-white/[0.06] ring-1 ring-white/15 outline-none"
                />
              </div>

              <div>
                <span className="text-[11px] font-mono-tech uppercase opacity-70 block mb-1.5">
                  Soft Pastel Edition
                </span>
                <div className="flex flex-wrap gap-2">
                  {PLANNER_THEMES.map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => setThemeId(th.id)}
                      className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 ring-1 transition ${
                        themeId === th.id ? 'bg-white/15 ring-[#F9D5E5] font-semibold' : 'opacity-70 ring-white/10'
                      }`}
                    >
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: th.accent }} />
                      <span>{th.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-mono-tech uppercase opacity-70 block mb-1">
                  Soul Reminder Quote
                </label>
                <select
                  value={affirmation}
                  onChange={(e) => setAffirmation(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-xs bg-[#181224] text-white ring-1 ring-white/15 outline-none"
                >
                  {SOUL_AFFIRMATIONS.en.map((quote) => (
                    <option key={quote} value={quote}>
                      {quote}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-mono-tech uppercase opacity-70 block">
                  Top 3 Weekly Priorities
                </span>
                {([0, 1, 2] as const).map((idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={priorities[idx]}
                    onChange={(e) => updatePriority(idx, e.target.value)}
                    placeholder={`Priority ${idx + 1}`}
                    className="w-full rounded-xl px-3 py-2 text-xs bg-white/[0.06] ring-1 ring-white/15 outline-none"
                  />
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="press-feedback flex-1 rounded-full px-4 py-2.5 bg-[#F9D5E5] text-[#140D1E] font-semibold text-xs flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(249,213,229,0.3)]"
                >
                  <FileDown className="w-4 h-4" />
                  <span>{downloadedNotice ? 'PDF Saved ✨' : 'Download PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="press-feedback rounded-full px-4 py-2.5 bg-white/10 hover:bg-white/15 ring-1 ring-white/20 text-xs font-medium flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Sheet</span>
                </button>
              </div>
            </div>

            {/* Live Printable A4 Preview Sheet */}
            <div
              id="soft-planner-sheet"
              className="lg:col-span-7 rounded-3xl p-6 text-[#1D1426] shadow-xl ring-1 ring-black/10"
              style={{ background: activeTheme.bg }}
            >
              <div className="flex items-start justify-between border-b border-black/10 pb-3 mb-4">
                <div>
                  <div className="text-[10px] font-mono-tech uppercase tracking-[0.2em] text-purple-900/70">
                    @__little.calmcorner × @_pearlie.dreamy
                  </div>
                  <h4 className="font-display text-2xl font-semibold text-[#1D1426]">
                    Soft Life & Study Planner
                  </h4>
                  <div className="text-xs text-stone-600">{weekLabel}</div>
                </div>
                <span
                  className="px-3 py-1 rounded-full text-[10px] font-mono-tech font-semibold text-[#1D1426]"
                  style={{ background: activeTheme.accent }}
                >
                  {activeTheme.name}
                </span>
              </div>

              <blockquote className="rounded-2xl bg-white/80 p-3.5 text-sm font-display italic text-stone-800 border border-black/5 mb-4">
                “{affirmation}”
              </blockquote>

              <div className="mb-4">
                <div className="text-[10px] font-mono-tech uppercase tracking-widest text-stone-500 mb-2">
                  Weekly Top 3 Intentions
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {priorities.map((p, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white/90 px-3 py-2 text-xs border border-black/5 flex items-start gap-2"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-purple-700 shrink-0 mt-0.5" />
                      <span>{p}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                {days.map((d, idx) => (
                  <div
                    key={d.day}
                    className="rounded-xl bg-white/85 px-3 py-2 border border-black/5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
                  >
                    <div className="sm:col-span-2 font-mono-tech font-semibold text-purple-950">
                      {d.day}
                    </div>
                    <input
                      type="text"
                      value={d.studyFocus}
                      onChange={(e) => updateDayField(idx, 'studyFocus', e.target.value)}
                      aria-label={`${d.day} study focus`}
                      className="sm:col-span-5 rounded-lg bg-stone-50 px-2.5 py-1 text-xs border border-stone-200 outline-none"
                    />
                    <input
                      type="text"
                      value={d.softCare}
                      onChange={(e) => updateDayField(idx, 'softCare', e.target.value)}
                      aria-label={`${d.day} soft care`}
                      className="sm:col-span-5 rounded-lg bg-pink-50/70 px-2.5 py-1 text-xs border border-pink-100 outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
