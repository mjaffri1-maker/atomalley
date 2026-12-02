import React from 'react';
import { BookOpen, Play, Shield, Sparkles, User } from 'lucide-react';
import { NANO_TRACKS } from '../data/curriculum';
import { NANOBOT_FACTS } from '../data/nanobotFacts';
import { GameMode, NanoTrack, SavedProgress, SpeedPreset } from '../types/game';

interface StartOverlayProps {
  selectedTrackId: string;
  speedPreset: SpeedPreset;
  gameMode: GameMode;
  playerName: string;
  progress: SavedProgress;
  onSelectTrack: (trackId: string) => void;
  onSelectSpeed: (speed: SpeedPreset) => void;
  onSelectMode: (mode: GameMode) => void;
  onChangePlayerName: (name: string) => void;
  onStartRun: () => void;
  onOpenFieldGuide: () => void;
}

const SPEED_OPTIONS: { id: SpeedPreset; label: string; hint: string }[] = [
  { id: 'relaxed', label: 'Relaxed', hint: 'More reading time' },
  { id: 'standard', label: 'Standard', hint: 'Balanced pace' },
  { id: 'sprint', label: 'Sprint', hint: 'Fast reflexes' },
];

export const StartOverlay: React.FC<StartOverlayProps> = ({
  selectedTrackId,
  speedPreset,
  gameMode,
  playerName,
  progress,
  onSelectTrack,
  onSelectSpeed,
  onSelectMode,
  onChangePlayerName,
  onStartRun,
  onOpenFieldGuide,
}) => {
  const totalConcepts = NANO_TRACKS.reduce((sum, t) => sum + t.questions.length, 0);
  const masteredCount = progress.masteredIds.length;
  const nanobotDiscoveredCount = progress.discoveredNanobotIds.length;

  const getTrackMasteredCount = (track: NanoTrack) =>
    track.questions.filter((q) => progress.masteredIds.includes(q.id)).length;

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center overflow-y-auto bg-slate-900/25 p-4 sm:p-6">
      <div className="my-auto w-full max-w-4xl rounded-3xl border border-slate-200 bg-white shadow-[0_24px_60px_rgba(15,23,42,0.28)]">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5 sm:px-8">
          <div>
            <h1 className="font-display text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              AtomAlley - A Sprint Game by Jaffri Masarudin
            </h1>
            <p className="mt-0.5 text-sm text-slate-600">
              3-lane runner for Nanotechnology, Nanomaterials, and Nanobiotechnology
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
            <div className="flex items-center gap-3 font-mono-nums">
              <span>
                <strong className="text-slate-900">{masteredCount}/{totalConcepts}</strong> mastered
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                <strong className="text-indigo-700">{nanobotDiscoveredCount}/{NANOBOT_FACTS.length}</strong> nanobots
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                <strong className="text-amber-600">{progress.totalTokens}</strong> tokens
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenFieldGuide}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <BookOpen className="h-4 w-4 text-blue-600" />
              Nano Field Guide
            </button>
          </div>
        </div>

        {/* Main Body */}
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-12">
          {/* Left 7 Columns: Track Selector */}
          <div className="lg:col-span-7">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                Choose a Learning Track
              </h2>
              <span className="text-xs text-slate-500">8 fresh rounds per run · {totalConcepts} total</span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {NANO_TRACKS.map((track) => {
                const selected = track.id === selectedTrackId;
                const mastered = getTrackMasteredCount(track);
                const bestAcc = progress.trackBestAccuracy[track.id];

                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onSelectTrack(track.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-600/20'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2 text-xs text-slate-500">
                      <span style={{ color: track.accentColor }} className="font-semibold">
                        {track.emphasis}
                      </span>
                      <span className="font-mono-nums text-slate-500">
                        {mastered}/{track.questions.length}
                      </span>
                    </div>

                    <div className="mt-1.5 font-display text-base font-bold leading-snug text-slate-900">
                      {track.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {track.subtitle}
                    </p>

                    <div className="mt-3 flex w-full items-center justify-between border-t border-slate-100 pt-2 text-[11px] font-medium text-slate-500 font-mono-nums">
                      <span>{track.questions.length} concepts</span>
                      <span>
                        {bestAcc !== undefined ? `Best ${bestAcc}%` : 'Not run yet'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 Columns: Runner Setup & Start CTA */}
          <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5">
            <div className="space-y-4">
              {/* Runner Name Tag Input */}
              <div>
                <label
                  htmlFor="runner-name-input"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <User className="h-3.5 w-3.5 text-slate-500" />
                  Runner Name Tag
                </label>
                <input
                  id="runner-name-input"
                  type="text"
                  maxLength={14}
                  value={playerName}
                  onChange={(e) => onChangePlayerName(e.target.value)}
                  placeholder="Dr. Nano"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
              </div>

              {/* Speed Selector */}
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-700">Track Speed</div>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-200/70 p-1">
                  {SPEED_OPTIONS.map((opt) => {
                    const active = speedPreset === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSelectSpeed(opt.id)}
                        className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-white text-slate-900 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {SPEED_OPTIONS.find((s) => s.id === speedPreset)?.hint}
                </p>
              </div>

              {/* Mode Selector */}
              <div>
                <div className="mb-1.5 text-xs font-semibold text-slate-700">Run Mode</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectMode('learning')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      gameMode === 'learning'
                        ? 'border-blue-600 bg-white text-blue-700 shadow-sm'
                        : 'border-slate-200 bg-white/60 text-slate-600 hover:bg-white'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Learning Run
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectMode('challenge')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      gameMode === 'challenge'
                        ? 'border-rose-600 bg-white text-rose-700 shadow-sm'
                        : 'border-slate-200 bg-white/60 text-slate-600 hover:bg-white'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    3-Shield Trial
                  </button>
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  {gameMode === 'learning'
                    ? 'Complete all 8 rounds with instant explanations and zero penalties.'
                    : 'Survive all 8 rounds with 3 Bio-Shields for high-focus mastery.'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onStartRun}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3.5 font-display text-base font-bold text-white shadow-[0_4px_0_#1d4ed8] transition-transform hover:bg-blue-700 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Play className="h-5 w-5 fill-current" />
                Start Run
              </button>
              <p className="text-center text-[11px] text-slate-500">
                Steer with <span className="font-mono-nums font-semibold text-slate-700">← / →</span> or{' '}
                <span className="font-mono-nums font-semibold text-slate-700">1 / 2 / 3</span> · Shrink with{' '}
                <span className="font-mono-nums font-semibold text-cyan-700">Shift / E</span> · Collect floating nanobots
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
