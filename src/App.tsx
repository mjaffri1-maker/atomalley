import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FieldGuideModal } from './components/FieldGuideModal';
import { FeedbackBanner, GameHUD, NanobotPopupState } from './components/GameHUD';
import { StartOverlay } from './components/StartOverlay';
import { SummaryModal } from './components/SummaryModal';
import { NANO_TRACKS, prepareTrackRun } from './data/curriculum';
import { NANOBOT_FACTS, SIZE_SCALE_INSIGHTS } from './data/nanobotFacts';
import { NanoRunnerScene } from './game/NanoRunnerScene';
import { soundEngine } from './game/soundEngine';
import {
  GameMode,
  GamePhase,
  LaneIndex,
  NanobotFact,
  NanoQuestion,
  RoundOutcome,
  SavedProgress,
  SizeScaleStatus,
  SpeedPreset,
} from './types/game';

const STORAGE_KEY = 'nanosprint_progress_v1';
const SCALE_DURATION_SEC = 5.5;
const SCALE_COOLDOWN_SEC = 2.8;

const DEFAULT_PROGRESS: SavedProgress = {
  playerName: 'Dr. Nano',
  totalTokens: 0,
  bestStreak: 0,
  masteredIds: [],
  trackBestAccuracy: {},
  discoveredNanobotIds: [],
  totalNanobotsCollected: 0,
};

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName
          : 'Dr. Nano',
      totalTokens: typeof parsed.totalTokens === 'number' ? parsed.totalTokens : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      masteredIds: Array.isArray(parsed.masteredIds) ? parsed.masteredIds : [],
      trackBestAccuracy:
        parsed.trackBestAccuracy && typeof parsed.trackBestAccuracy === 'object'
          ? parsed.trackBestAccuracy
          : {},
      discoveredNanobotIds: Array.isArray(parsed.discoveredNanobotIds)
        ? parsed.discoveredNanobotIds
        : [],
      totalNanobotsCollected:
        typeof parsed.totalNanobotsCollected === 'number' ? parsed.totalNanobotsCollected : 0,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<NanoRunnerScene | null>(null);
  const nextGateTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const nanobotPopupTimerRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [selectedTrackId, setSelectedTrackId] = useState<string>(NANO_TRACKS[0].id);
  const [speedPreset, setSpeedPreset] = useState<SpeedPreset>('standard');
  const [gameMode, setGameMode] = useState<GameMode>('learning');
  const [phase, setPhase] = useState<GamePhase>('menu');
  const [showFieldGuide, setShowFieldGuide] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  // Active run state
  const [runQuestions, setRunQuestions] = useState<NanoQuestion[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [activeLane, setActiveLane] = useState<LaneIndex>(1);
  const [runTokens, setRunTokens] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestRunStreak, setBestRunStreak] = useState(0);
  const [shields, setShields] = useState(3);
  const [outcomes, setOutcomes] = useState<RoundOutcome[]>([]);
  const [failedChallenge, setFailedChallenge] = useState(false);
  const [cardCollapsed, setCardCollapsed] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [sfxOn, setSfxOn] = useState(true);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);

  // Size-Scale ability state
  const [sizeScale, setSizeScale] = useState<SizeScaleStatus>({
    active: false,
    remainingSec: 0,
    durationSec: SCALE_DURATION_SEC,
    cooldownSec: 0,
    maxCooldownSec: SCALE_COOLDOWN_SEC,
    wallApproaching: false,
  });
  const [scaleInsightIdx, setScaleInsightIdx] = useState(0);
  const [cellWallsCleared, setCellWallsCleared] = useState(0);

  // Nanobot collection & verified fact popup state
  const [collectedNanobots, setCollectedNanobots] = useState<NanobotFact[]>([]);
  const [nanobotPopup, setNanobotPopup] = useState<NanobotPopupState | null>(null);
  const nanobotCursorRef = useRef(0);

  // Mutable refs for scene callbacks so Three.js mounts once and never resets on React updates
  const runStateRef = useRef({
    phase,
    runQuestions,
    roundIndex,
    streak,
    bestRunStreak,
    shields,
    gameMode,
    selectedTrackId,
    runTokens,
    outcomes,
    discoveredNanobotIds: progress.discoveredNanobotIds,
  });

  useEffect(() => {
    runStateRef.current = {
      phase,
      runQuestions,
      roundIndex,
      streak,
      bestRunStreak,
      shields,
      gameMode,
      selectedTrackId,
      runTokens,
      outcomes,
      discoveredNanobotIds: progress.discoveredNanobotIds,
    };
  }, [
    phase,
    runQuestions,
    roundIndex,
    streak,
    bestRunStreak,
    shields,
    gameMode,
    selectedTrackId,
    runTokens,
    outcomes,
    progress.discoveredNanobotIds,
  ]);

  // Persist progress cleanly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const currentTrack =
    NANO_TRACKS.find((t) => t.id === selectedTrackId) || NANO_TRACKS[0];
  const currentTrackIdx = NANO_TRACKS.findIndex((t) => t.id === currentTrack.id);
  const hasNextTrack = currentTrackIdx >= 0 && currentTrackIdx < NANO_TRACKS.length - 1;

  const clearPendingTimers = useCallback(() => {
    if (nextGateTimerRef.current !== null) {
      window.clearTimeout(nextGateTimerRef.current);
      nextGateTimerRef.current = null;
    }
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    if (nanobotPopupTimerRef.current !== null) {
      window.clearTimeout(nanobotPopupTimerRef.current);
      nanobotPopupTimerRef.current = null;
    }
  }, []);

  const showTransientFeedback = useCallback((banner: FeedbackBanner) => {
    setFeedback(banner);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback((curr) => (curr && curr.id === banner.id ? null : curr));
    }, 3600);
  }, []);

  const finishRun = useCallback(
    (finalOutcomes: RoundOutcome[], totalRunTokens: number, peakStreak: number, didFail: boolean) => {
      clearPendingTimers();
      sceneRef.current?.setSizeScaleActive(false);
      sceneRef.current?.setRunningState(false, false);
      setSizeScale((prev) => ({
        ...prev,
        active: false,
        remainingSec: 0,
        cooldownSec: 0,
        wallApproaching: false,
      }));
      setNanobotPopup(null);
      setFailedChallenge(didFail);
      setPhase('summary');
      if (!didFail) {
        soundEngine.playVictory();
      }

      const correctIds = finalOutcomes.filter((o) => o.isCorrect).map((o) => o.question.id);
      const accuracy =
        finalOutcomes.length > 0
          ? Math.round((correctIds.length / finalOutcomes.length) * 100)
          : 0;
      const trackId = runStateRef.current.selectedTrackId;

      setProgress((prev) => {
        const masteredSet = new Set(prev.masteredIds);
        correctIds.forEach((id) => masteredSet.add(id));
        const prevBest = prev.trackBestAccuracy[trackId] ?? 0;
        return {
          ...prev,
          totalTokens: prev.totalTokens + totalRunTokens,
          bestStreak: Math.max(prev.bestStreak, peakStreak),
          masteredIds: Array.from(masteredSet),
          trackBestAccuracy: {
            ...prev.trackBestAccuracy,
            [trackId]: Math.max(prevBest, accuracy),
          },
        };
      });
    },
    [clearPendingTimers],
  );

  const handleGatePassed = useCallback(
    (chosenLane: LaneIndex) => {
      const state = runStateRef.current;
      if (state.phase !== 'playing') return;
      const question = state.runQuestions[state.roundIndex];
      if (!question) return;

      const isCorrect = chosenLane === question.correctIndex;
      const nextStreak = isCorrect ? state.streak + 1 : 0;
      const nextBestStreak = Math.max(state.bestRunStreak, nextStreak);
      const tokensAwarded = isCorrect ? 25 + Math.min(25, (nextStreak - 1) * 5) : 0;
      const nextRunTokens = state.runTokens + tokensAwarded;
      const nextShields =
        state.gameMode === 'challenge' && !isCorrect ? Math.max(0, state.shields - 1) : state.shields;

      const outcome: RoundOutcome = {
        question,
        chosenIndex: chosenLane,
        correctIndex: question.correctIndex,
        isCorrect,
        tokensAwarded,
      };
      const updatedOutcomes = [...state.outcomes, outcome];

      sceneRef.current?.triggerFeedback(isCorrect, chosenLane);
      if (isCorrect) soundEngine.playCorrect();
      else soundEngine.playWrong();

      setStreak(nextStreak);
      setBestRunStreak(nextBestStreak);
      setRunTokens(nextRunTokens);
      setShields(nextShields);
      setOutcomes(updatedOutcomes);

      showTransientFeedback({
        id: Date.now(),
        isCorrect,
        chosenLabel: question.options[chosenLane].label,
        correctLabel: isCorrect
          ? `Correct: ${question.options[question.correctIndex].label}`
          : question.options[question.correctIndex].label,
        explanation: question.explanation,
        scaleLabel: question.scaleLabel,
        tokensAwarded,
      });

      const outOfShields = state.gameMode === 'challenge' && nextShields <= 0;
      const nextIndex = state.roundIndex + 1;

      if (outOfShields || nextIndex >= state.runQuestions.length) {
        nextGateTimerRef.current = window.setTimeout(() => {
          finishRun(updatedOutcomes, nextRunTokens, nextBestStreak, outOfShields);
        }, 950);
        return;
      }

      // Schedule next question gate — spawn a Biological Cell Wall ahead on rounds 2, 4, 6, 8
      // so the player gets regular hands-on practice shrinking through 100 nm pores!
      const includeCellWall = nextIndex % 2 === 1;
      nextGateTimerRef.current = window.setTimeout(() => {
        const nextQ = state.runQuestions[nextIndex];
        if (!nextQ) return;
        setRoundIndex(nextIndex);
        sceneRef.current?.spawnQuestionGates(nextQ.options, -56, includeCellWall);
      }, 720);
    },
    [finishRun, showTransientFeedback],
  );

  const handleTokenCollected = useCallback(() => {
    if (runStateRef.current.phase !== 'playing') return;
    soundEngine.playTokenPickup();
    setRunTokens((prev) => prev + 5);
  }, []);

  const handleNanobotCollected = useCallback(() => {
    const state = runStateRef.current;
    if (state.phase !== 'playing') return;

    soundEngine.playNanobotCollect();
    setRunTokens((prev) => prev + 10);

    // Prioritize undiscovered nanobot facts first, then cycle cleanly through all 16 verified facts
    const undiscovered = NANOBOT_FACTS.filter(
      (b) => !state.discoveredNanobotIds.includes(b.id),
    );
    const fact =
      undiscovered.length > 0
        ? undiscovered[0]
        : NANOBOT_FACTS[nanobotCursorRef.current % NANOBOT_FACTS.length];
    nanobotCursorRef.current += 1;

    const isNewDiscovery = !state.discoveredNanobotIds.includes(fact.id);

    setCollectedNanobots((prev) => [...prev, fact]);
    setProgress((prev) => {
      const nextSet = new Set(prev.discoveredNanobotIds);
      nextSet.add(fact.id);
      return {
        ...prev,
        discoveredNanobotIds: Array.from(nextSet),
        totalNanobotsCollected: prev.totalNanobotsCollected + 1,
      };
    });

    // Collecting a Nanobot also shaves 1.0s off Size-Scale recharge!
    setSizeScale((prev) =>
      prev.cooldownSec > 0
        ? { ...prev, cooldownSec: Math.max(0, prev.cooldownSec - 1.0) }
        : prev,
    );

    const popupId = Date.now();
    setNanobotPopup({ id: popupId, fact, isNewDiscovery });

    if (nanobotPopupTimerRef.current !== null) {
      window.clearTimeout(nanobotPopupTimerRef.current);
    }
    nanobotPopupTimerRef.current = window.setTimeout(() => {
      // Keep popup open if the player clicked "Pause to Read"
      if (runStateRef.current.phase === 'playing') {
        setNanobotPopup((curr) => (curr && curr.id === popupId ? null : curr));
      }
    }, 5800);
  }, []);

  const handleCellWallPassed = useCallback(
    (passedWhileShrunk: boolean) => {
      const state = runStateRef.current;
      if (state.phase !== 'playing') return;

      if (passedWhileShrunk) {
        soundEngine.playCorrect();
        setCellWallsCleared((c) => c + 1);
        setRunTokens((t) => t + 20);
        showTransientFeedback({
          id: Date.now(),
          isCorrect: true,
          chosenLabel: '80 nm Shrink',
          correctLabel: 'Cell Membrane Crossed (100 nm Pore)',
          explanation:
            'At ~80 nm, your runner passed cleanly through the microscopic lipid pore just like real nanocarriers entering target tissue.',
          scaleLabel: '80 nm < 100 nm pore',
          tokensAwarded: 20,
        });
      } else {
        soundEngine.playWallBump();
        const nextShields =
          state.gameMode === 'challenge' ? Math.max(0, state.shields - 1) : state.shields;
        setShields(nextShields);
        showTransientFeedback({
          id: Date.now(),
          isCorrect: false,
          chosenLabel: 'Macro Scale',
          correctLabel: 'Activate Size-Scale [Shift / E] for Cell Walls',
          explanation:
            'Macro-sized objects cannot fit through 100 nm membrane pores. Shrink to nanoscale before reaching biological barriers.',
          scaleLabel: '100 nm barrier',
          tokensAwarded: 0,
        });

        if (state.gameMode === 'challenge' && nextShields <= 0) {
          nextGateTimerRef.current = window.setTimeout(() => {
            finishRun(state.outcomes, state.runTokens, state.bestRunStreak, true);
          }, 800);
        }
      }
    },
    [finishRun, showTransientFeedback],
  );

  const handleWallProximityChange = useCallback((approaching: boolean) => {
    setSizeScale((prev) =>
      prev.wallApproaching === approaching ? prev : { ...prev, wallApproaching: approaching },
    );
  }, []);

  // Size-Scale timer countdown (pauses cleanly when the run is paused!)
  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      setSizeScale((prev) => {
        if (prev.active) {
          const nextRem = Math.max(0, prev.remainingSec - 0.1);
          if (nextRem <= 0) {
            sceneRef.current?.setSizeScaleActive(false);
            soundEngine.playGrow();
            return {
              ...prev,
              active: false,
              remainingSec: 0,
              cooldownSec: SCALE_COOLDOWN_SEC,
            };
          }
          return { ...prev, remainingSec: nextRem };
        }
        if (prev.cooldownSec > 0) {
          return { ...prev, cooldownSec: Math.max(0, prev.cooldownSec - 0.1) };
        }
        return prev;
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [phase]);

  const activateSizeScale = useCallback(() => {
    if (runStateRef.current.phase !== 'playing') return;
    soundEngine.unlock();
    setSizeScale((prev) => {
      if (prev.active || prev.cooldownSec > 0) return prev;
      soundEngine.playShrink();
      sceneRef.current?.setSizeScaleActive(true);
      setScaleInsightIdx((idx) => (idx + 1) % SIZE_SCALE_INSIGHTS.length);
      return {
        ...prev,
        active: true,
        remainingSec: SCALE_DURATION_SEC,
        durationSec: SCALE_DURATION_SEC,
      };
    });
  }, []);

  // Mount Three.js scene ONCE in an isolated ref container
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    try {
      const runnerScene = new NanoRunnerScene(mountEl, {
        onGatePassed: (lane) => handleGatePassed(lane),
        onTokenCollected: () => handleTokenCollected(),
        onNanobotCollected: () => handleNanobotCollected(),
        onCellWallPassed: (shrunk) => handleCellWallPassed(shrunk),
        onWallProximityChange: (approaching) => handleWallProximityChange(approaching),
        onWebGLFallback: () => setWebglUnavailable(true),
      });
      runnerScene.setPlayerName(progress.playerName);
      sceneRef.current = runnerScene;

      return () => {
        clearPendingTimers();
        runnerScene.dispose();
        sceneRef.current = null;
      };
    } catch {
      setWebglUnavailable(true);
      return undefined;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync player name tag & speed preset into the live 3D scene
  useEffect(() => {
    sceneRef.current?.setPlayerName(progress.playerName);
  }, [progress.playerName]);

  useEffect(() => {
    sceneRef.current?.setSpeedPreset(speedPreset);
  }, [speedPreset]);

  const selectLane = useCallback((lane: LaneIndex) => {
    soundEngine.unlock();
    setActiveLane((prev) => {
      if (prev !== lane) {
        soundEngine.playLaneSwitch();
      }
      return lane;
    });
    sceneRef.current?.setTargetLane(lane);
  }, []);

  const startTrackRun = useCallback(
    (trackId: string) => {
      soundEngine.unlock();
      clearPendingTimers();

      const track = NANO_TRACKS.find((t) => t.id === trackId) || NANO_TRACKS[0];
      const prepared = prepareTrackRun(track, progress.masteredIds);

      setSelectedTrackId(track.id);
      setRunQuestions(prepared);
      setRoundIndex(0);
      setActiveLane(1);
      setRunTokens(0);
      setStreak(0);
      setBestRunStreak(0);
      setShields(3);
      setOutcomes([]);
      setCollectedNanobots([]);
      setCellWallsCleared(0);
      setFailedChallenge(false);
      setFeedback(null);
      setNanobotPopup(null);
      setCardCollapsed(false);
      setSizeScale({
        active: false,
        remainingSec: 0,
        durationSec: SCALE_DURATION_SEC,
        cooldownSec: 0,
        maxCooldownSec: SCALE_COOLDOWN_SEC,
        wallApproaching: false,
      });
      setPhase('playing');

      sceneRef.current?.setSizeScaleActive(false);
      sceneRef.current?.setTargetLane(1);
      sceneRef.current?.setSpeedPreset(speedPreset);
      sceneRef.current?.setRunningState(true, false);
      if (prepared[0]) {
        // Round 1 spawns a collectible Nanobot + gates; Round 2 introduces the first Cell Wall!
        sceneRef.current?.spawnQuestionGates(prepared[0].options, -54, false);
      }
    },
    [clearPendingTimers, progress.masteredIds, speedPreset],
  );

  const togglePause = useCallback(() => {
    setPhase((prev) => {
      if (prev === 'playing') {
        sceneRef.current?.setRunningState(true, true);
        return 'paused';
      }
      if (prev === 'paused') {
        sceneRef.current?.setRunningState(true, false);
        return 'playing';
      }
      return prev;
    });
  }, []);

  const exitToMenu = useCallback(() => {
    clearPendingTimers();
    setFeedback(null);
    setNanobotPopup(null);
    setSizeScale((prev) => ({
      ...prev,
      active: false,
      remainingSec: 0,
      cooldownSec: 0,
      wallApproaching: false,
    }));
    setPhase('menu');
    sceneRef.current?.setSizeScaleActive(false);
    sceneRef.current?.setRunningState(false, false);
  }, [clearPendingTimers]);

  const toggleMusic = useCallback(() => {
    soundEngine.unlock();
    setMusicOn((prev) => {
      const next = !prev;
      soundEngine.setMusicEnabled(next);
      return next;
    });
  }, []);

  const toggleSfx = useCallback(() => {
    soundEngine.unlock();
    setSfxOn((prev) => {
      const next = !prev;
      soundEngine.setSfxEnabled(next);
      return next;
    });
  }, []);

  // Keyboard controls (Arrows, A/S/D, 1/2/3, Shift/E for Size-Scale, Space to pause/resume)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase !== 'playing' && phase !== 'paused') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePause();
        return;
      }

      if (phase === 'paused') return;

      if (e.key === 'Shift' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        activateSizeScale();
        return;
      }

      if (e.key === '1') {
        selectLane(0);
      } else if (e.key === '2' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        selectLane(1);
      } else if (e.key === '3') {
        selectLane(2);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        setActiveLane((curr) => {
          const next = Math.max(0, curr - 1) as LaneIndex;
          if (next !== curr) {
            soundEngine.playLaneSwitch();
            sceneRef.current?.setTargetLane(next);
          }
          return next;
        });
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        setActiveLane((curr) => {
          const next = Math.min(2, curr + 1) as LaneIndex;
          if (next !== curr) {
            soundEngine.playLaneSwitch();
            sceneRef.current?.setTargetLane(next);
          }
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, selectLane, togglePause, activateSizeScale]);

  // Touch swipe controls on the 3D track viewport (horizontal = lane, swipe down = Size-Scale!)
  const handleTouchStart = (e: React.TouchEvent) => {
    if (phase !== 'playing' || e.touches.length === 0) return;
    swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (phase !== 'playing' || !swipeStartRef.current || e.changedTouches.length === 0) return;
    const dx = e.changedTouches[0].clientX - swipeStartRef.current.x;
    const dy = e.changedTouches[0].clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) {
      const dir = dx > 0 ? 1 : -1;
      setActiveLane((curr) => {
        const next = Math.max(0, Math.min(2, curr + dir)) as LaneIndex;
        if (next !== curr) {
          soundEngine.playLaneSwitch();
          sceneRef.current?.setTargetLane(next);
        }
        return next;
      });
    } else if (dy > 44 && Math.abs(dy) > Math.abs(dx)) {
      activateSizeScale();
    }
  };

  const activeQuestion = runQuestions[roundIndex];
  const currentScaleInsight = SIZE_SCALE_INSIGHTS[scaleInsightIdx % SIZE_SCALE_INSIGHTS.length];

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#b9e5ff]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Isolated Full-Viewport 3D WebGL Canvas Mount */}
      <div ref={canvasMountRef} className="fixed inset-0 h-full w-full" />

      {/* Graceful WebGL fallback backdrop */}
      {webglUnavailable && (
        <div className="fixed inset-0 flex items-center justify-center bg-gradient-to-b from-sky-200 via-emerald-100 to-slate-200 p-6 text-center">
          <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
            <h2 className="font-display text-lg font-bold text-slate-900">
              3D Track Preview Unavailable
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              WebGL hardware rendering is currently unavailable in this browser context. You can still browse all 60 concepts and 16 nanobot facts in the Nano Field Guide.
            </p>
            <button
              type="button"
              onClick={() => setShowFieldGuide(true)}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Open Nano Field Guide
            </button>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {(phase === 'playing' || phase === 'paused') && activeQuestion && (
        <GameHUD
          track={currentTrack}
          question={activeQuestion}
          roundIndex={roundIndex}
          totalRounds={runQuestions.length}
          tokens={progress.totalTokens + runTokens}
          nanobotsRunCount={collectedNanobots.length}
          streak={streak}
          shields={shields}
          mode={gameMode}
          activeLane={activeLane}
          paused={phase === 'paused'}
          cardCollapsed={cardCollapsed}
          musicOn={musicOn}
          sfxOn={sfxOn}
          feedback={feedback}
          sizeScale={sizeScale}
          scaleInsight={currentScaleInsight}
          nanobotPopup={nanobotPopup}
          onSelectLane={selectLane}
          onActivateSizeScale={activateSizeScale}
          onDismissNanobotPopup={() => setNanobotPopup(null)}
          onToggleCollapse={() => setCardCollapsed((c) => !c)}
          onTogglePause={togglePause}
          onToggleMusic={toggleMusic}
          onToggleSfx={toggleSfx}
          onExit={exitToMenu}
        />
      )}

      {/* Lobby & Track Selection Overlay */}
      {phase === 'menu' && (
        <StartOverlay
          selectedTrackId={selectedTrackId}
          speedPreset={speedPreset}
          gameMode={gameMode}
          playerName={progress.playerName}
          progress={progress}
          onSelectTrack={setSelectedTrackId}
          onSelectSpeed={setSpeedPreset}
          onSelectMode={setGameMode}
          onChangePlayerName={(name) =>
            setProgress((prev) => ({ ...prev, playerName: name }))
          }
          onStartRun={() => startTrackRun(selectedTrackId)}
          onOpenFieldGuide={() => setShowFieldGuide(true)}
        />
      )}

      {/* Post-Run Debrief & Concept Review */}
      {phase === 'summary' && (
        <SummaryModal
          track={currentTrack}
          outcomes={outcomes}
          tokensEarned={runTokens}
          bestRunStreak={bestRunStreak}
          collectedNanobots={collectedNanobots}
          cellWallsCleared={cellWallsCleared}
          failedChallenge={failedChallenge}
          hasNextTrack={hasNextTrack}
          onReplay={() => startTrackRun(currentTrack.id)}
          onNextTrack={() => {
            if (hasNextTrack) {
              startTrackRun(NANO_TRACKS[currentTrackIdx + 1].id);
            }
          }}
          onReturnMenu={exitToMenu}
        />
      )}

      {/* Interactive Visual Nano Field Guide */}
      {showFieldGuide && (
        <FieldGuideModal
          masteredIds={progress.masteredIds}
          discoveredNanobotIds={progress.discoveredNanobotIds}
          onClose={() => setShowFieldGuide(false)}
        />
      )}
    </div>
  );
}
