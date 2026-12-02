import React from 'react';
import { ArrowRight, CheckCircle2, Cpu, Minimize2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import { NanobotFact, NanoTrack, RoundOutcome } from '../types/game';
import { NanoIconBadge } from './NanoIcons';

interface SummaryModalProps {
  track: NanoTrack;
  outcomes: RoundOutcome[];
  tokensEarned: number;
  bestRunStreak: number;
  collectedNanobots: NanobotFact[];
  cellWallsCleared: number;
  failedChallenge: boolean;
  hasNextTrack: boolean;
  onReplay: () => void;
  onNextTrack: () => void;
  onReturnMenu: () => void;
}

export const SummaryModal: React.FC<SummaryModalProps> = ({
  track,
  outcomes,
  tokensEarned,
  bestRunStreak,
  collectedNanobots,
  cellWallsCleared,
  failedChallenge,
  hasNextTrack,
  onReplay,
  onNextTrack,
  onReturnMenu,
}) => {
  const correctCount = outcomes.filter((o) => o.isCorrect).length;
  const accuracy = outcomes.length > 0 ? Math.round((correctCount / outcomes.length) * 100) : 0;

  // Surface missed concepts first so learners immediately review what they missed
  const sortedOutcomes = [...outcomes].sort((a, b) => Number(a.isCorrect) - Number(b.isCorrect));

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-slate-900/45 p-4 sm:p-6">
      <div className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.32)]">
        {/* Top Summary Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-slate-50 px-6 py-5 sm:px-8">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                failedChallenge ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">{track.title}</div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                {failedChallenge
                  ? 'Bio-Shields Depleted'
                  : accuracy === 100
                    ? 'Perfect Nano Mastery'
                    : accuracy >= 75
                      ? 'Strong Run Complete'
                      : 'Track Complete — Review Concepts'}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 font-mono-nums">
            <div className="text-right">
              <div className="text-xs text-slate-500">Accuracy</div>
              <div className="font-display text-xl font-extrabold text-slate-900">{accuracy}%</div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="text-right">
              <div className="text-xs text-slate-500">Nanobots</div>
              <div className="font-display text-xl font-extrabold text-indigo-600">{collectedNanobots.length}</div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="text-right">
              <div className="text-xs text-slate-500">Tokens</div>
              <div className="font-display text-xl font-extrabold text-amber-600">+{tokensEarned}</div>
            </div>
            <div className="hidden h-8 w-px bg-slate-200 sm:block" />
            <div className="hidden text-right sm:block">
              <div className="text-xs text-slate-500">Best Streak</div>
              <div className="font-display text-xl font-extrabold text-blue-600">{bestRunStreak}</div>
            </div>
          </div>
        </div>

        {/* Scrollable Review Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-8">
          {/* Nanobots & Cell Wall Highlight Strip */}
          {(collectedNanobots.length > 0 || cellWallsCleared > 0) && (
            <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5 text-indigo-700">
                  <Cpu className="h-4 w-4" />
                  Nanobots Collected ({collectedNanobots.length})
                </span>
                <span className="inline-flex items-center gap-1.5 text-cyan-700 font-mono-nums">
                  <Minimize2 className="h-3.5 w-3.5" />
                  Cell Membranes Crossed: {cellWallsCleared}
                </span>
              </div>

              {collectedNanobots.length > 0 && (
                <div className="mt-3 divide-y divide-slate-200/70">
                  {collectedNanobots.map((bot, i) => (
                    <div key={`${bot.id}-${i}`} className="py-2 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center gap-x-1.5 text-xs font-bold text-slate-900">
                        <span>{bot.botName}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-indigo-700">{bot.realWorldApp}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono-nums text-slate-500">{bot.scale}</span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{bot.fact}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Gate Concept Debrief ({correctCount}/{outcomes.length} Correct)
            </h3>
            <span className="text-xs text-slate-500">Missed items listed first</span>
          </div>

          <div className="divide-y divide-slate-100">
            {sortedOutcomes.map((item) => {
              const correctOpt = item.question.options[item.correctIndex];
              const chosenOpt = item.question.options[item.chosenIndex];
              return (
                <div key={item.question.id} className="flex items-start gap-3.5 py-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50">
                    <NanoIconBadge iconId={correctOpt.iconId} size={34} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {item.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      )}
                      <span className="font-display text-sm font-bold text-slate-900">
                        {item.question.focusTerm}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-xs font-semibold text-blue-700">{correctOpt.label}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono-nums text-xs text-slate-500">{item.question.scaleLabel}</span>
                    </div>
                    {!item.isCorrect && (
                      <div className="mt-0.5 text-xs font-medium text-rose-700">
                        You chose: {chosenOpt.label}
                      </div>
                    )}
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {item.question.explanation}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={onReturnMenu}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
          >
            All Tracks
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" />
              Run Again
            </button>

            {hasNextTrack && (
              <button
                type="button"
                onClick={onNextTrack}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_#1d4ed8] hover:bg-blue-700 whitespace-nowrap"
              >
                Next Track
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
