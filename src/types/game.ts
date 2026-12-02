export type NanoIconId =
  | 'nanoscale'
  | 'surface-ratio'
  | 'graphene'
  | 'nanotube'
  | 'quantum-dot'
  | 'fullerene'
  | 'lotus'
  | 'stm-probe'
  | 'lnp-mrna'
  | 'liposome'
  | 'peg-stealth'
  | 'epr-tumor'
  | 'antibody-target'
  | 'dendrimer'
  | 'micelle'
  | 'gold-shell'
  | 'lateral-flow'
  | 'bioimaging'
  | 'nanopore'
  | 'spion-magnet'
  | 'cnt-sensor'
  | 'spr-optics'
  | 'aptamer'
  | 'sers-raman'
  | 'dna-origami'
  | 'nanofiber'
  | 'crispr-lnp'
  | 'hydroxyapatite'
  | 'silver-np'
  | 'plga-polymer'
  | 'ph-trigger'
  | 'peptide-gel';

export interface GateOption {
  label: string;
  shortLabel?: string;
  iconId: NanoIconId;
}

export interface NanoQuestion {
  id: string;
  trackId: string;
  subtopic: string;
  prompt: string;
  focusTerm: string;
  options: [GateOption, GateOption, GateOption];
  correctIndex: 0 | 1 | 2;
  explanation: string;
  scaleLabel: string;
  keyFact: string;
}

export interface NanoTrack {
  id: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  emphasis: string;
  accentColor: string;
  accentBg: string;
  questions: NanoQuestion[];
}

export type LaneIndex = 0 | 1 | 2;

export type SpeedPreset = 'relaxed' | 'standard' | 'sprint';

export type GameMode = 'learning' | 'challenge';

export type GamePhase = 'menu' | 'playing' | 'paused' | 'summary';

export interface RoundOutcome {
  question: NanoQuestion;
  chosenIndex: LaneIndex;
  correctIndex: LaneIndex;
  isCorrect: boolean;
  tokensAwarded: number;
}

export interface NanobotFact {
  id: string;
  botName: string;
  category: string;
  realWorldApp: string;
  scale: string;
  fact: string;
}

export interface ScaleInsight {
  id: string;
  title: string;
  targetScale: string;
  comparison: string;
  explanation: string;
}

export interface SizeScaleStatus {
  active: boolean;
  remainingSec: number;
  durationSec: number;
  cooldownSec: number;
  maxCooldownSec: number;
  wallApproaching: boolean;
}

export interface SavedProgress {
  playerName: string;
  totalTokens: number;
  bestStreak: number;
  masteredIds: string[];
  trackBestAccuracy: Record<string, number>;
  discoveredNanobotIds: string[];
  totalNanobotsCollected: number;
}
