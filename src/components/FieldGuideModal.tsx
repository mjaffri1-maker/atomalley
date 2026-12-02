import React, { useMemo, useState } from 'react';
import { CheckCircle2, Cpu, Lock, Search, X } from 'lucide-react';
import { ALL_QUESTIONS, NANO_TRACKS } from '../data/curriculum';
import { NANOBOT_FACTS } from '../data/nanobotFacts';
import { NanoIconBadge } from './NanoIcons';

interface FieldGuideModalProps {
  masteredIds: string[];
  discoveredNanobotIds: string[];
  onClose: () => void;
}

export const FieldGuideModal: React.FC<FieldGuideModalProps> = ({
  masteredIds,
  discoveredNanobotIds,
  onClose,
}) => {
  const [section, setSection] = useState<'concepts' | 'nanobots'>('concepts');
  const [activeTrack, setActiveTrack] = useState<string>('all');
  const [query, setQuery] = useState('');

  const filteredConcepts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_QUESTIONS.filter((item) => {
      if (activeTrack !== 'all' && item.trackId !== activeTrack) return false;
      if (!q) return true;
      const answerLabel = item.options[item.correctIndex].label.toLowerCase();
      return (
        item.focusTerm.toLowerCase().includes(q) ||
        item.subtopic.toLowerCase().includes(q) ||
        item.explanation.toLowerCase().includes(q) ||
        item.keyFact.toLowerCase().includes(q) ||
        answerLabel.includes(q)
      );
    });
  }, [activeTrack, query]);

  const filteredNanobots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return NANOBOT_FACTS.filter((bot) => {
      if (!q) return true;
      return (
        bot.botName.toLowerCase().includes(q) ||
        bot.category.toLowerCase().includes(q) ||
        bot.realWorldApp.toLowerCase().includes(q) ||
        bot.fact.toLowerCase().includes(q)
      );
    });
  }, [query]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4 sm:p-6">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.34)]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-4 sm:px-8">
          <div>
            <h2 className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl">
              Nano Field Guide
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              {ALL_QUESTIONS.length} curriculum concepts · {discoveredNanobotIds.length}/{NANOBOT_FACTS.length} collectible nanobots discovered
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSection('concepts')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  section === 'concepts' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Concepts ({ALL_QUESTIONS.length})
              </button>
              <button
                type="button"
                onClick={() => setSection('nanobots')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  section === 'nanobots' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                Nanobots ({discoveredNanobotIds.length}/{NANOBOT_FACTS.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Field Guide"
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-6 py-3 sm:px-8">
          {section === 'concepts' ? (
            <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1">
              <button
                type="button"
                onClick={() => setActiveTrack('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  activeTrack === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All ({ALL_QUESTIONS.length})
              </button>
              {NANO_TRACKS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTrack(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    activeTrack === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.shortTitle}
                </button>
              ))}
            </div>
          ) : (
            <div className="text-xs font-medium text-slate-600">
              Gather glowing 3D nanobots along the track to unlock all {NANOBOT_FACTS.length} real-world fact cards.
            </div>
          )}

          <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={section === 'concepts' ? 'Search liposome, DNA, LNP...' : 'Search nanobot or application...'}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {/* Grid Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-8">
          {section === 'concepts' ? (
            filteredConcepts.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No concepts match "{query}". Try searching for liposome, CRISPR, or quantum dot.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredConcepts.map((item) => {
                  const answerOpt = item.options[item.correctIndex];
                  const isMastered = masteredIds.includes(item.id);
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-100 bg-slate-50">
                          <NanoIconBadge iconId={answerOpt.iconId} size={38} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="truncate font-display text-base font-bold text-slate-900">
                              {answerOpt.label}
                            </h3>
                            {isMastered && (
                              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Mastered
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                            <span>{item.subtopic}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-nums">{item.scaleLabel}</span>
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed text-slate-700">
                        {item.explanation}
                      </p>
                      <p className="mt-2 border-t border-slate-100 pt-2 text-[11px] leading-relaxed text-slate-500">
                        <strong className="font-semibold text-slate-700">Lab Note:</strong> {item.keyFact}
                      </p>
                    </article>
                  );
                })}
              </div>
            )
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredNanobots.map((bot) => {
                const discovered = discoveredNanobotIds.includes(bot.id);
                return (
                  <article
                    key={bot.id}
                    className={`flex flex-col rounded-2xl border p-4 ${
                      discovered
                        ? 'border-indigo-200 bg-white'
                        : 'border-slate-200 bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            discovered ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {discovered ? <Cpu className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                        </div>
                        <div>
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {bot.botName}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span>{bot.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-nums">{bot.scale}</span>
                          </div>
                        </div>
                      </div>
                      {discovered && (
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Collected
                        </span>
                      )}
                    </div>

                    {discovered ? (
                      <>
                        <div className="mt-2.5 text-xs font-semibold text-indigo-700">
                          Application: {bot.realWorldApp}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-700">{bot.fact}</p>
                      </>
                    ) : (
                      <p className="mt-3 text-xs text-slate-500">
                        Collect floating 3D nanobots during any track run to unlock this verified nanobiotechnology fact.
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
