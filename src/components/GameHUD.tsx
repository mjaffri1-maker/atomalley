import React from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Flag,
  Heart,
  Info,
  Minimize2,
  Music,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  GameMode,
  LaneIndex,
  NanobotFact,
  NanoQuestion,
  NanoTrack,
  ScaleInsight,
  SizeScaleStatus,
} from '../types/game';
import { NanoIconBadge } from './NanoIcons';

export interface FeedbackBanner {
  id: number;
  isCorrect: boolean;
  chosenLabel: string;
  correctLabel: string;
  explanation: string;
  scaleLabel: string;
  tokensAwarded: number;
}

export interface NanobotPopupState {
  id: number;
  fact: NanobotFact;
  isNewDiscovery: boolean;
}

interface GameHUDProps {
  track: NanoTrack;
  question: NanoQuestion;
  roundIndex: number;
  totalRounds: number;
  tokens: number;
  nanobotsRunCount: number;
  streak: number;
  shields: number;
  mode: GameMode;
  activeLane: LaneIndex;
  paused: boolean;
  cardCollapsed: boolean;
  musicOn: boolean;
  sfxOn: boolean;
  feedback: FeedbackBanner | null;
  sizeScale: SizeScaleStatus;
  scaleInsight: ScaleInsight;
  nanobotPopup: NanobotPopupState | null;
  onSelectLane: (lane: LaneIndex) => void;
  onActivateSizeScale: () => void;
  onDismissNanobotPopup: () => void;
  onToggleCollapse: () => void;
  onTogglePause: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onExit: () => void;
}

const LANE_BUTTON_STYLES: readonly {
  bg: string;
  hoverBg: string;
  shadow: string;
  activeRing: string;
  keyHint: string;
}[] = [
  {
    bg: 'bg-[#e53946]',
    hoverBg: 'hover:bg-[#d62c39]',
    shadow: 'shadow-[0_4px_0_#a61c28,0_8px_16px_rgba(15,23,42,0.26)]',
    activeRing: 'ring-4 ring-white -translate-y-1',
    keyHint: '1',
  },
  {
    bg: 'bg-[#2b7fff]',
    hoverBg: 'hover:bg-[#1a6ef2]',
    shadow: 'shadow-[0_4px_0_#174eb8,0_8px_16px_rgba(15,23,42,0.26)]',
    activeRing: 'ring-4 ring-white -translate-y-1',
    keyHint: '2',
  },
  {
    bg: 'bg-[#0ca668]',
    hoverBg: 'hover:bg-[#08945b]',
    shadow: 'shadow-[0_4px_0_#076e44,0_8px_16px_rgba(15,23,42,0.26)]',
    activeRing: 'ring-4 ring-white -translate-y-1',
    keyHint: '3',
  },
];

const SCALE_STOPS = [
  { label: '1 mm', desc: 'Sand grain', active: false },
  { label: '10 μm', desc: 'Human cell', active: false },
  { label: '80 nm', desc: 'You · Pore', active: true },
  { label: '2 nm', desc: 'DNA helix', active: false },
] as const;

export const GameHUD: React.FC<GameHUDProps> = ({
  track,
  question,
  roundIndex,
  totalRounds,
  tokens,
  nanobotsRunCount,
  streak,
  shields,
  mode,
  activeLane,
  paused,
  cardCollapsed,
  musicOn,
  sfxOn,
  feedback,
  sizeScale,
  scaleInsight,
  nanobotPopup,
  onSelectLane,
  onActivateSizeScale,
  onDismissNanobotPopup,
  onToggleCollapse,
  onTogglePause,
  onToggleMusic,
  onToggleSfx,
  onExit,
}) => {
  const canActivateScale = !sizeScale.active && sizeScale.cooldownSec <= 0 && !paused;
  const activePct = sizeScale.active
    ? Math.max(0, Math.min(100, (sizeScale.remainingSec / sizeScale.durationSec) * 100))
    : 0;
  const rechargePct =
    !sizeScale.active && sizeScale.cooldownSec > 0
      ? Math.max(0, Math.min(100, (1 - sizeScale.cooldownSec / sizeScale.maxCooldownSec) * 100))
      : 100;

  return (
    <div className="pointer-events-none fixed inset-0 z-10">
      {/* LEFT SIDE DOCK: Top Controls, Question Card & Size-Scale Ability — keeps the central 3D track 100% open */}
      <aside className="pointer-events-none fixed top-3 left-3 z-20 flex w-[230px] flex-col gap-2.5 sm:top-4 sm:left-4 sm:w-[272px] lg:w-[308px]">
        {/* Compact Run Header Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onExit}
            aria-label="Exit track"
            title="Exit to track selector"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1a2538] text-white shadow-[0_3px_0_#0d1421] transition-transform hover:bg-[#23314a] active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex h-10 items-center gap-1.5 rounded-xl bg-[#1a2538] px-3 text-white shadow-[0_3px_0_#0d1421]">
            <Flag className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span className="font-display text-xs font-bold tracking-tight whitespace-nowrap sm:text-sm font-mono-nums">
              Round {Math.min(roundIndex + 1, totalRounds)}/{totalRounds}
            </span>
          </div>

          {mode === 'challenge' && (
            <div
              className="flex h-10 items-center gap-1 rounded-xl bg-[#1a2538] px-2.5 text-white shadow-[0_3px_0_#0d1421]"
              aria-label={`${shields} Bio-Shields remaining`}
            >
              {[0, 1, 2].map((idx) => (
                <Heart
                  key={idx}
                  className={`h-3.5 w-3.5 ${
                    idx < shields ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Question Card — vertical compact card docked on the left margin */}
        <div className="pointer-events-auto overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_28px_rgba(15,23,42,0.18)]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-3.5 py-2">
            <div className="min-w-0 truncate text-[11px] font-semibold text-slate-600">
              <span className="text-slate-800">{question.subtopic}</span>
              <span className="mx-1 text-slate-300" aria-hidden="true">·</span>
              <span className="font-mono-nums text-slate-500">{question.scaleLabel}</span>
            </div>
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-blue-600 hover:bg-blue-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              {cardCollapsed ? 'Show' : 'Hide'}
              {cardCollapsed ? <ChevronDown className="h-3 w-3" /> : <ChevronUp className="h-3 w-3" />}
            </button>
          </div>

          {!cardCollapsed ? (
            <div className="px-3.5 py-3">
              <div className="font-display text-base font-extrabold leading-tight tracking-tight text-slate-900 sm:text-lg">
                {question.focusTerm}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed font-medium text-slate-700 sm:text-[13px]">
                {question.prompt}
              </p>
              <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] font-medium text-slate-500">
                {track.title}
              </div>
            </div>
          ) : (
            <div className="px-3.5 py-2">
              <span className="block truncate font-display text-sm font-bold text-slate-900">
                {question.focusTerm}
              </span>
            </div>
          )}
        </div>

        {/* Size-Scale Ability Trigger Card — docked cleanly on the left side */}
        <button
          type="button"
          onClick={onActivateSizeScale}
          disabled={!canActivateScale}
          className={`pointer-events-auto relative flex w-full flex-col gap-1.5 overflow-hidden rounded-2xl border p-3 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
            sizeScale.active
              ? 'border-cyan-300 bg-[#083344] text-cyan-100 shadow-[0_6px_18px_rgba(6,182,212,0.35)]'
              : sizeScale.wallApproaching && canActivateScale
                ? 'border-cyan-300 bg-[#0e7490] text-white shadow-[0_4px_0_#155e75,0_8px_20px_rgba(8,145,178,0.4)]'
                : canActivateScale
                  ? 'border-slate-700 bg-[#1a2538] text-white shadow-[0_4px_0_#0d1421] hover:bg-[#23314a]'
                  : 'cursor-not-allowed border-slate-700 bg-[#1a2538]/90 text-slate-400'
          }`}
        >
          {!sizeScale.active && sizeScale.cooldownSec > 0 && (
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bg-cyan-500/20 transition-[width] duration-100"
              style={{ width: `${rechargePct}%` }}
            />
          )}

          <div className="relative flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  sizeScale.active || sizeScale.wallApproaching
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-slate-700 text-cyan-300'
                }`}
              >
                <Minimize2 className="h-4 w-4" />
              </div>
              <span className="font-display text-xs font-bold sm:text-sm">
                {sizeScale.active
                  ? 'Size-Scale: 80 nm'
                  : sizeScale.wallApproaching
                    ? 'Shrink for Cell Wall!'
                    : 'Size-Scale Ability'}
              </span>
            </div>
            <span className="shrink-0 rounded-md bg-black/30 px-2 py-0.5 font-mono-nums text-[10px] font-bold whitespace-nowrap">
              {sizeScale.active
                ? `${sizeScale.remainingSec.toFixed(1)}s`
                : sizeScale.cooldownSec > 0
                  ? `${sizeScale.cooldownSec.toFixed(1)}s`
                  : 'Shift / E'}
            </span>
          </div>

          <p className="relative text-[11px] leading-snug opacity-85">
            {sizeScale.active
              ? 'Shrunk to nanoscale — pass through 100 nm cell pores.'
              : sizeScale.wallApproaching
                ? 'Cell membrane barrier ahead! Shrink now to fit through the 100 nm pore.'
                : 'Shrink to 80 nm to slip through microscopic cell wall gaps.'}
          </p>
        </button>
      </aside>

      {/* RIGHT SIDE DOCK: Scores, Audio/Pause, Size-Scale Visual Overlay, Nanobot Fact Popup & Gate Feedback */}
      <aside className="pointer-events-none fixed top-3 right-3 z-20 flex w-[230px] flex-col items-end gap-2.5 sm:top-4 sm:right-4 sm:w-[272px] lg:w-[308px]">
        {/* Counters & Utility Controls */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <div
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[#1a2538] px-2.5 text-white shadow-[0_3px_0_#0d1421]"
            aria-label={`${nanobotsRunCount} Nanobots collected`}
            title="Nanobots collected this run"
          >
            <Cpu className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            <span className="font-display text-xs font-extrabold text-cyan-300 sm:text-sm font-mono-nums">
              {nanobotsRunCount}
            </span>
          </div>

          <div
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[#1a2538] px-2.5 text-white shadow-[0_3px_0_#0d1421]"
            aria-label={`${tokens} Nano-Tokens`}
          >
            <span
              className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-extrabold text-amber-950"
              aria-hidden="true"
            >
              N
            </span>
            <span className="font-display text-xs font-extrabold text-amber-300 sm:text-sm font-mono-nums">
              {tokens}
            </span>
            {streak >= 2 && (
              <span className="border-l border-slate-600 pl-1.5 text-[11px] font-bold text-emerald-300 font-mono-nums">
                {streak}x
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? 'Resume run' : 'Pause run to read'}
            title={paused ? 'Resume (Space)' : 'Pause to read (Space)'}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_3px_0_#0d1421] transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              paused ? 'bg-amber-500 hover:bg-amber-600' : 'bg-[#1a2538] hover:bg-[#23314a]'
            }`}
          >
            {paused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicOn ? 'Mute music' : 'Play background music'}
            title={musicOn ? 'Music On' : 'Music Off'}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-[0_3px_0_#0d1421] transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              musicOn ? 'bg-[#1d4ed8] text-white' : 'bg-[#1a2538] text-slate-400 hover:text-white'
            }`}
          >
            <Music className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            aria-label={sfxOn ? 'Mute sound effects' : 'Enable sound effects'}
            title={sfxOn ? 'Sound Effects On' : 'Sound Effects Off'}
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-[0_3px_0_#0d1421] transition-transform active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              sfxOn ? 'bg-[#1a2538] text-white hover:bg-[#23314a]' : 'bg-[#1a2538] text-slate-500'
            }`}
          >
            {sfxOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>

        {/* Size-Scale Visual Overlay — docked on the right side while shrunk */}
        {sizeScale.active && (
          <div
            role="status"
            className="pointer-events-auto w-full overflow-hidden rounded-2xl border-2 border-cyan-400 bg-[#0f172a] text-white shadow-[0_10px_28px_rgba(8,145,178,0.34)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 bg-slate-900 px-3.5 py-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <Minimize2 className="h-4 w-4 shrink-0 text-cyan-300" />
                <span className="truncate font-display text-xs font-bold text-cyan-300">
                  {scaleInsight.targetScale}
                </span>
              </div>
              <span className="shrink-0 font-mono-nums text-xs font-semibold text-cyan-200">
                {sizeScale.remainingSec.toFixed(1)}s
              </span>
            </div>

            <div className="h-1 w-full bg-slate-800">
              <div
                className="h-full bg-cyan-400 transition-[width] duration-100"
                style={{ width: `${activePct}%` }}
              />
            </div>

            <div className="p-3.5">
              {/* Vertical Logarithmic Scale Ladder */}
              <div className="mb-2.5 grid grid-cols-2 gap-1.5">
                {SCALE_STOPS.map((stop) => (
                  <div
                    key={stop.label}
                    className={`rounded-lg px-2 py-1 ${
                      stop.active
                        ? 'border border-cyan-400 bg-cyan-950/90 text-cyan-200'
                        : 'bg-slate-800/80 text-slate-400'
                    }`}
                  >
                    <div className="font-mono-nums text-[11px] font-bold">{stop.label}</div>
                    <div className="truncate text-[10px] opacity-85">{stop.desc}</div>
                  </div>
                ))}
              </div>

              <div className="text-xs leading-relaxed text-slate-200">
                <strong className="font-semibold text-white">{scaleInsight.title}:</strong>{' '}
                {scaleInsight.explanation}
              </div>
            </div>
          </div>
        )}

        {/* Nanobot Collection Verified Fact Popup — docked cleanly on the right side */}
        {nanobotPopup && (
          <div
            key={nanobotPopup.id}
            role="dialog"
            aria-label="Nanobot Discovery Fact"
            className="pointer-events-auto w-full overflow-hidden rounded-2xl border-2 border-indigo-500 bg-white text-slate-900 shadow-[0_12px_30px_rgba(30,58,138,0.24)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-indigo-100 bg-indigo-50 px-3.5 py-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <Cpu className="h-4 w-4 shrink-0 text-indigo-600" />
                <span className="truncate font-display text-xs font-extrabold text-indigo-950">
                  {nanobotPopup.fact.botName}
                </span>
                {nanobotPopup.isNewDiscovery && (
                  <span className="shrink-0 text-[11px] font-bold text-emerald-700">· New</span>
                )}
              </div>
              <button
                type="button"
                onClick={onDismissNanobotPopup}
                aria-label="Dismiss nanobot fact"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-indigo-100 hover:text-slate-900"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="p-3.5">
              <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] font-semibold text-slate-500">
                <span className="text-indigo-700">{nanobotPopup.fact.realWorldApp}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-nums">{nanobotPopup.fact.scale}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-800">
                {nanobotPopup.fact.fact}
              </p>
              {!paused && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="mt-2.5 w-full rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-indigo-700"
                >
                  Pause to Read
                </button>
              )}
            </div>
          </div>
        )}

        {/* Gate / Cell Wall Feedback Toast — docked cleanly on the right side */}
        {feedback && (
          <div
            key={feedback.id}
            role="status"
            className={`pointer-events-auto flex w-full items-start gap-2.5 rounded-2xl border p-3 shadow-[0_8px_20px_rgba(15,23,42,0.16)] ${
              feedback.isCorrect
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            {feedback.isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            )}
            <div className="min-w-0 flex-1 text-xs">
              <div className="font-bold leading-snug">
                {feedback.isCorrect ? feedback.correctLabel : `Tip: ${feedback.correctLabel}`}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] opacity-80 font-mono-nums">
                <span>{feedback.scaleLabel}</span>
                {feedback.tokensAwarded > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-emerald-700">+{feedback.tokensAwarded} tokens</span>
                  </>
                )}
              </div>
              <p className="mt-1 leading-relaxed opacity-90">{feedback.explanation}</p>
            </div>
          </div>
        )}
      </aside>

      {/* Paused Study Modal — centered only when explicitly paused */}
      {paused && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-900/20 p-4">
          <div className="flex flex-col items-center gap-3 rounded-3xl border border-slate-200 bg-white px-7 py-5 text-center shadow-[0_14px_34px_rgba(15,23,42,0.22)]">
            <div className="font-display text-xl font-bold text-slate-900">Run Paused</div>
            <p className="max-w-xs text-sm text-slate-600">
              Review the question or nanobot discovery on the side panels, pick your lane, and resume whenever ready.
            </p>
            <button
              type="button"
              onClick={onTogglePause}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_3px_0_#1d4ed8] hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume Run
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM LANE CONTROLS — sleek compact 3-lane buttons pinned right at the bottom edge */}
      <div className="pointer-events-auto fixed right-0 bottom-3 left-0 z-20 mx-auto w-full max-w-md px-3 sm:max-w-lg">
        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
          {question.options.map((opt, idx) => {
            const lane = idx as LaneIndex;
            const style = LANE_BUTTON_STYLES[lane];
            const isActive = activeLane === lane;
            return (
              <button
                key={`${question.id}-lane-${lane}`}
                type="button"
                onClick={() => onSelectLane(lane)}
                aria-pressed={isActive}
                className={`lane-btn relative flex min-h-[58px] items-center justify-center gap-2 rounded-2xl px-2.5 py-2 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:min-h-[64px] sm:px-3 ${style.bg} ${style.hoverBg} ${style.shadow} ${
                  isActive ? style.activeRing : 'opacity-95'
                }`}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white shadow-inner sm:h-10 sm:w-10">
                  <NanoIconBadge iconId={opt.iconId} size={32} />
                </div>
                <div className="flex min-w-0 flex-col items-start text-left">
                  <span className="line-clamp-2 font-display text-[11px] leading-tight font-bold text-white sm:text-xs">
                    {opt.shortLabel || opt.label}
                  </span>
                  <span className="hidden text-[10px] font-medium text-white/80 sm:inline font-mono-nums">
                    Key {style.keyHint}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
