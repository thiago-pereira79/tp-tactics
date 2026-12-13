import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Eraser,
  Handshake,
  HelpCircle,
  RotateCcw,
  Settings,
  Smile,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { DifficultyLevel, MatchRecord, PlayerSymbol } from '@/src/domain/types';
import { chooseAIMove } from '@/src/engines/ai/difficulty';
import {
  applyMove,
  createInitialGameState,
  getOpponentSymbol,
  isValidMove,
  type TicTacToeState,
} from '@/src/engines/game/ticTacToe';
import { useApp } from '@/src/app/AppContext';
import { HowToPlayModal } from '@/src/components/modals/HowToPlayModal';
import { SettingsModal } from '@/src/components/modals/SettingsModal';
import { TacticalBoard } from '@/src/components/ui/TacticalBoard';
import { SymbolO, SymbolX } from '@/src/components/ui/TacticalSymbols';
import { audioService } from '@/src/services/audio';

type StarterChoice = 'human' | 'ai' | 'random';

const DIFFICULTIES: readonly DifficultyLevel[] = [
  'beginner',
  'easy',
  'intermediate',
  'hard',
  'unbeatable',
];

function createMatchId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function resolveFixedSymbol(pref: PlayerSymbol | 'random'): PlayerSymbol {
  if (pref === 'O') return 'O';
  if (pref === 'X') return 'X';
  return Math.random() < 0.5 ? 'X' : 'O';
}

function resolveOpeningTurn(
  nextHumanSym: PlayerSymbol,
  nextStarter: StarterChoice
): PlayerSymbol {
  if (nextStarter === 'human') return nextHumanSym;
  if (nextStarter === 'ai') return getOpponentSymbol(nextHumanSym);
  return Math.random() < 0.5 ? nextHumanSym : getOpponentSymbol(nextHumanSym);
}

export const GamePage: React.FC = () => {
  const { t, preferences, updatePreferences, recordMatch, setActiveMatchInProgress } =
    useApp();

  const [difficulty, setDifficulty] = useState<DifficultyLevel>(preferences.defaultDifficulty);

  const [humanSymbol, setHumanSymbol] = useState<PlayerSymbol>(() =>
    resolveFixedSymbol(preferences.preferredSymbol)
  );
  const [starterChoice, setStarterChoice] = useState<StarterChoice>(
    preferences.starterPreference
  );

  const [gameState, setGameState] = useState<TicTacToeState>(() => {
    const initialHuman = resolveFixedSymbol(preferences.preferredSymbol);
    const firstTurn = resolveOpeningTurn(initialHuman, preferences.starterPreference);
    return createInitialGameState(createMatchId(), firstTurn);
  });

  const [score, setScore] = useState({ left: 0, draws: 0, right: 0 });
  const [scorePulse, setScorePulse] = useState<'left' | 'draws' | 'right' | null>(null);
  const [aiThinking, setAiThinking] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  // Os efeitos de foco dos diálogos dependem de callbacks estáveis durante a partida.
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const closeHelp = useCallback(() => setHelpOpen(false), []);

  const matchStartMsRef = useRef<number>(Date.now());
  const epochRef = useRef<number>(1);
  const timerRef = useRef<number | null>(null);
  const savedMatchIdsRef = useRef<Set<string>>(new Set());

  const aiSymbol: PlayerSymbol = getOpponentSymbol(humanSymbol);
  const leftPlayerSymbol: PlayerSymbol = humanSymbol;
  const rightPlayerSymbol: PlayerSymbol = aiSymbol;

  const leftPlayerName = useMemo(() => {
    const custom = preferences.playerName.trim();
    return custom || t.scoreboard.you;
  }, [preferences.playerName, t.scoreboard.you]);

  const rightPlayerName = t.scoreboard.machine;

  const clearPendingAiTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startFreshMatch = useCallback(
    (opts?: {
      nextHumanSymbol?: PlayerSymbol;
      nextStarter?: StarterChoice;
      resetScores?: boolean;
    }) => {
      epochRef.current++;
      clearPendingAiTimer();
      setAiThinking(false);
      matchStartMsRef.current = Date.now();

      const resolvedHumanSym = opts?.nextHumanSymbol ?? humanSymbol;
      const resolvedStarter = opts?.nextStarter ?? starterChoice;
      const firstTurn = resolveOpeningTurn(resolvedHumanSym, resolvedStarter);

      setGameState(createInitialGameState(createMatchId(), firstTurn));

      if (opts?.resetScores) {
        setScore({ left: 0, draws: 0, right: 0 });
        setScorePulse(null);
      }
    },
    [clearPendingAiTimer, humanSymbol, starterChoice]
  );

  // Cleanup pending timers on unmount
  useEffect(() => {
    return () => {
      epochRef.current++;
      clearPendingAiTimer();
      setAiThinking(false);
      setActiveMatchInProgress(false);
    };
  }, [clearPendingAiTimer, setActiveMatchInProgress]);

  // Track active match status for safe PWA updates
  useEffect(() => {
    setActiveMatchInProgress(gameState.moves.length > 0 && !gameState.isGameOver);
  }, [gameState.moves.length, gameState.isGameOver, setActiveMatchInProgress]);

  // Trigger AI move in Human vs AI (StrictMode-safe with explicit cancellation)
  useEffect(() => {
    if (gameState.isGameOver) return;
    if (gameState.currentTurn !== aiSymbol) return;

    let cancelled = false;
    const capturedEpoch = epochRef.current;
    const capturedMatchId = gameState.matchId;
    setAiThinking(true);

    timerRef.current = window.setTimeout(() => {
      if (cancelled || epochRef.current !== capturedEpoch) return;

      const decision = chooseAIMove(gameState.board, aiSymbol, difficulty);
      setGameState((prev) => {
        if (
          prev.matchId !== capturedMatchId ||
          prev.isGameOver ||
          prev.currentTurn !== aiSymbol
        ) {
          return prev;
        }
        return applyMove(prev, decision.chosenCell, {
          playerId: `ai-${difficulty}`,
          playerLabel: t.scoreboard.machine,
          timestampOffsetMs: Date.now() - matchStartMsRef.current,
          aiMetrics: decision,
        });
      });
      audioService.playMove(aiSymbol);
      setAiThinking(false);
    }, preferences.aiVisualDelayMs);

    return () => {
      cancelled = true;
      clearPendingAiTimer();
      setAiThinking(false);
    };
  }, [
    aiSymbol,
    clearPendingAiTimer,
    difficulty,
    gameState.board,
    gameState.currentTurn,
    gameState.isGameOver,
    gameState.matchId,
    preferences.aiVisualDelayMs,
    t.scoreboard.machine,
  ]);

  // Finalize completed match exactly once after render (StrictMode-safe)
  useEffect(() => {
    if (!gameState.isGameOver) return;
    if (savedMatchIdsRef.current.has(gameState.matchId)) return;
    savedMatchIdsRef.current.add(gameState.matchId);
    setActiveMatchInProgress(false);

    if (gameState.winner === humanSymbol) {
      setScore((prev) => ({ ...prev, left: prev.left + 1 }));
      setScorePulse('left');
      audioService.playVictory();
    } else if (gameState.winner === aiSymbol) {
      setScore((prev) => ({ ...prev, right: prev.right + 1 }));
      setScorePulse('right');
      audioService.playDefeat();
    } else {
      setScore((prev) => ({ ...prev, draws: prev.draws + 1 }));
      setScorePulse('draws');
      audioService.playDraw();
    }

    const durationMs = Math.max(200, Date.now() - matchStartMsRef.current);
    const result: MatchRecord['result'] =
      gameState.winner === humanSymbol
        ? 'win'
        : gameState.winner === aiSymbol
          ? 'loss'
          : 'draw';

    const xParticipantName = humanSymbol === 'X' ? leftPlayerName : rightPlayerName;
    const oParticipantName = humanSymbol === 'O' ? leftPlayerName : rightPlayerName;

    const record: MatchRecord = {
      id: gameState.matchId,
      gameId: 'tic-tac-toe',
      schemaVersion: 1,
      createdAt: new Date().toISOString(),
      mode: 'human-vs-ai',
      difficulty,
      participants: {
        x: {
          id: aiSymbol === 'X' ? 'ai-x' : 'human-x',
          name: xParticipantName,
          type: aiSymbol === 'X' ? 'ai' : 'human',
          symbol: 'X',
          ...(aiSymbol === 'X' ? { difficulty } : {}),
        },
        o: {
          id: aiSymbol === 'O' ? 'ai-o' : 'human-o',
          name: oParticipantName,
          type: aiSymbol === 'O' ? 'ai' : 'human',
          symbol: 'O',
          ...(aiSymbol === 'O' ? { difficulty } : {}),
        },
      },
      firstPlayer: gameState.firstPlayer,
      humanSymbol,
      result,
      winnerSymbol: gameState.winner,
      winningLine: gameState.winningLine,
      durationMs,
      moveCount: gameState.moves.length,
      moves: [...gameState.moves],
      assisted: false,
      endReason: gameState.endReason ?? (gameState.winner ? 'win' : 'draw'),
      status: 'completed',
    };

    void recordMatch(record);
  }, [
    aiSymbol,
    difficulty,
    gameState,
    humanSymbol,
    leftPlayerName,
    recordMatch,
    rightPlayerName,
    setActiveMatchInProgress,
  ]);

  const handleCellClick = (cell: number) => {
    if (gameState.isGameOver || aiThinking) return;
    if (gameState.currentTurn !== humanSymbol) return;
    if (!isValidMove(gameState, cell)) return;

    const next = applyMove(gameState, cell, {
      playerId: `player-${humanSymbol}`,
      playerLabel: leftPlayerName,
      timestampOffsetMs: Date.now() - matchStartMsRef.current,
    });

    audioService.playMove(humanSymbol);
    setGameState(next);
  };

  const handleDifficultyChange = (lvl: DifficultyLevel) => {
    audioService.playClick();
    setDifficulty(lvl);
    updatePreferences({ defaultDifficulty: lvl });
    startFreshMatch();
  };

  const handleHumanSymbolChange = (sym: PlayerSymbol) => {
    if (sym === humanSymbol) return;
    audioService.playClick();
    setHumanSymbol(sym);
    updatePreferences({ preferredSymbol: sym });
    startFreshMatch({ nextHumanSymbol: sym });
  };

  const handleStarterChange = (choice: StarterChoice) => {
    audioService.playClick();
    setStarterChoice(choice);
    updatePreferences({ starterPreference: choice });
    startFreshMatch({ nextStarter: choice });
  };

  const handleNewMatch = () => {
    audioService.playClick();
    setScorePulse(null);
    startFreshMatch();
  };

  const handleResetScore = () => {
    audioService.playReset();
    startFreshMatch({ resetScores: true });
  };

  const handleSettingsMatchDefaults = useCallback(
    (sym: PlayerSymbol | 'random', starter: StarterChoice) => {
      const resolved = resolveFixedSymbol(sym);
      setHumanSymbol(resolved);
      setStarterChoice(starter);
      if (gameState.moves.length === 0 || gameState.isGameOver) {
        startFreshMatch({ nextHumanSymbol: resolved, nextStarter: starter });
      }
    },
    [gameState.isGameOver, gameState.moves.length, startFreshMatch]
  );

  // Status banner copy & tone
  const statusInfo = useMemo(() => {
    if (aiThinking) {
      return {
        text: t.game.aiThinking,
        tone: 'ai' as const,
      };
    }

    if (gameState.isGameOver) {
      if (gameState.winner === null) {
        return {
          text: `${t.game.draw} ${t.game.playAgainHint}`,
          tone: 'draw' as const,
        };
      }
      if (gameState.winner === humanSymbol) {
        return {
          text: `${t.game.humanWin} ${t.game.playAgainHint}`,
          tone: 'win' as const,
        };
      }
      return {
        text: `${t.game.aiWin} ${t.game.playAgainHint}`,
        tone: 'loss' as const,
      };
    }

    return {
      text: t.game.yourTurn,
      tone: 'turn' as const,
    };
  }, [aiThinking, gameState.isGameOver, gameState.winner, humanSymbol, t]);

  const lastMoveCell =
    gameState.moves.length > 0 ? gameState.moves[gameState.moves.length - 1].cell : null;

  const animateEnabled = preferences.animationsEnabled && !preferences.reducedMotionOverride;
  const celebrateVictory = gameState.isGameOver && gameState.winner === humanSymbol;

  return (
    <div className="tp-game min-h-dvh flex flex-col">
      {/* Compact Header — Controls Aligned Right */}
      <header className="w-full max-w-[1040px] mx-auto px-3 min-[320px]:px-4 sm:px-6 lg:px-8 pt-[max(0.75rem,env(safe-area-inset-top))] sm:pt-4 lg:pt-3 xl:pt-4 pb-2 lg:pb-1 xl:pb-2 flex flex-wrap items-center justify-end gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={() => updatePreferences({ soundEnabled: !preferences.soundEnabled })}
          aria-label={preferences.soundEnabled ? t.header.soundMute : t.header.soundUnmute}
          aria-pressed={preferences.soundEnabled}
          className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-[0_2px_0_var(--color-ink-edge)] hover:bg-[var(--color-surface-elevated)] active:translate-y-[1px] transition-all shrink-0"
        >
          {preferences.soundEnabled ? (
            <Volume2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <VolumeX className="w-4 h-4 text-[var(--color-text-muted)]" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            audioService.playClick();
            setSettingsOpen(true);
          }}
          aria-label={t.header.openSettings}
          className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-[0_2px_0_var(--color-ink-edge)] hover:bg-[var(--color-surface-elevated)] active:translate-y-[1px] transition-all shrink-0"
        >
          <Settings className="w-4 h-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            audioService.playClick();
            setHelpOpen(true);
          }}
          aria-label={t.header.openHelp}
          className="inline-flex items-center justify-center w-[44px] h-[44px] rounded-xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-pink-soft)] text-[var(--color-text-primary)] shadow-[0_2px_0_var(--color-ink-edge)] hover:bg-[var(--color-pink)] active:translate-y-[1px] transition-all shrink-0"
        >
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
        </button>
      </header>

      {/* Main Single-Page Play Experience */}
      <main className="flex-1 w-full max-w-[1040px] mx-auto px-3 min-[320px]:px-4 sm:px-6 lg:px-8 pt-2 pb-6 sm:py-6 lg:py-3 xl:py-6 flex items-center justify-center @container">
        <div className="w-full max-w-[520px] lg:max-w-none mx-auto grid grid-cols-1 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-4 sm:gap-5 lg:gap-y-5 xl:gap-y-6 lg:gap-x-12 xl:gap-x-16 items-start">
          {/* 1. Expressive Game Identity */}
          <section className="min-w-0 lg:col-start-1 lg:row-start-1 flex flex-col items-center lg:items-start text-center lg:text-left">
            <div className="inline-flex max-w-full items-center gap-[10px] @max-[13rem]:gap-1 mb-4">
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-8 h-8 max-w-[48px] max-h-[48px] rounded-xl bg-[var(--color-papaya-soft)] border-2 border-[var(--color-ink-edge)] shadow-[0_2px_0_var(--color-ink-edge)] -rotate-6 tp-animate-float"
              >
                <SymbolX
                  className="w-4.5 h-4.5 text-[var(--color-papaya-symbol)]"
                  strokeWidth={11}
                />
              </span>
              <span
                aria-hidden="true"
                className="w-3 h-3 rounded-full bg-[var(--color-yellow)] border-2 border-[var(--color-ink-edge)]"
              />
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-8 h-8 max-w-[48px] max-h-[48px] rounded-xl bg-[var(--color-green-soft)] border-2 border-[var(--color-ink-edge)] shadow-[0_2px_0_var(--color-ink-edge)] rotate-6 tp-animate-float"
                style={{ animationDelay: '0.6s' }}
              >
                <SymbolO
                  className="w-4.5 h-4.5 text-[var(--color-green-symbol)]"
                  strokeWidth={11}
                />
              </span>
              <span
                aria-hidden="true"
                className="w-3 h-3 rotate-45 rounded-[3px] bg-[var(--color-pink)] border-2 border-[var(--color-ink-edge)]"
              />
            </div>

            <h1 className="tp-hero-title text-[var(--color-text-primary)] tracking-tight">
              {t.brand.title}
            </h1>
            <p className="mt-2 text-sm sm:text-base font-bold text-[var(--color-text-secondary)]">
              {t.brand.subtitle}
            </p>
          </section>

          {/* 2. Difficulty & Quick Piece/Starter Selector (Always Human vs. Machine) */}
          <section
            aria-label={t.difficultyLabel}
            className="min-w-0 lg:col-start-1 lg:row-start-2 space-y-4"
          >
            {/* 5 Machine Difficulty Levels */}
            <div
              role="group"
              aria-label={t.difficultyLabel}
              className="flex flex-wrap items-center justify-center lg:justify-start gap-2"
            >
              {DIFFICULTIES.map((lvl) => {
                const active = difficulty === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleDifficultyChange(lvl)}
                    className={`min-h-[44px] lg:min-h-[36px] px-3.5 lg:px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold transition-all max-w-full @max-[13rem]:px-1 ${
                      active
                        ? 'bg-[var(--color-green)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)] shadow-[0_2px_0_var(--color-ink-edge)]'
                        : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] text-[var(--color-text-secondary)] hover:border-[var(--color-ink-edge)] hover:text-[var(--color-text-primary)]'
                    }`}
                  >
                    {t.difficulties[lvl]}
                  </button>
                );
              })}
            </div>

            {/* Quick Inline Piece (X/O) & Who Starts */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-xs font-bold text-[var(--color-text-secondary)]">
              <div className="inline-flex max-w-full items-center gap-2 @max-[13rem]:flex-col">
                <span>{t.setup.yourSymbol}:</span>
                <div className="inline-flex max-w-full flex-wrap justify-center rounded-lg border-2 border-[var(--color-border-strong)] bg-[var(--color-surface)] p-1">
                  {(['X', 'O'] as const).map((sym) => {
                    const active = humanSymbol === sym;
                    return (
                      <button
                        key={sym}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleHumanSymbolChange(sym)}
                        className={`min-h-[40px] min-w-[40px] lg:min-h-[28px] lg:min-w-0 px-3 lg:px-2.5 py-1 rounded-md text-xs font-extrabold transition-colors ${
                          active
                            ? sym === 'X'
                              ? 'bg-[var(--color-papaya-soft)] text-[var(--color-papaya-ink)]'
                              : 'bg-[var(--color-green-soft)] text-[var(--color-success)]'
                            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                      >
                        {sym}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="inline-flex max-w-full items-center gap-2 @max-[13rem]:flex-col">
                <span>{t.setup.whoStarts}:</span>
                <div className="inline-flex max-w-full flex-wrap justify-center rounded-lg border-2 border-[var(--color-border-strong)] bg-[var(--color-surface)] p-1">
                  {(
                    [
                      { id: 'human', label: t.setup.starterYou },
                      { id: 'ai', label: t.setup.starterAi },
                    ] as const
                  ).map((st) => {
                    const active = starterChoice === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleStarterChange(st.id)}
                        className={`min-h-[40px] lg:min-h-[28px] px-3 lg:px-2.5 py-1 rounded-md text-xs font-extrabold transition-colors ${
                          active
                            ? 'bg-[var(--color-yellow)] text-[var(--color-text-primary)]'
                            : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                        }`}
                      >
                        {st.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Scoreboard */}
          <section
            aria-label={t.scoreboard.label}
            className="min-w-0 lg:col-start-1 lg:row-start-3 grid grid-cols-3 @max-[13rem]:grid-cols-1 gap-1.5 min-[320px]:gap-2 sm:gap-4"
          >
            {/* Left Player Card */}
            <div
              className={`min-w-0 rounded-2xl border-2 px-1 min-[300px]:px-1.5 min-[360px]:px-2.5 sm:px-3 py-2.5 sm:py-3 flex flex-col items-center justify-center text-center transition-[transform,background-color,border-color,box-shadow] ${
                !gameState.isGameOver && gameState.currentTurn === leftPlayerSymbol
                  ? leftPlayerSymbol === 'X'
                    ? 'bg-[var(--color-papaya-soft)] border-[var(--color-ink-edge)] shadow-[0_4px_0_var(--color-ink-edge)] -translate-y-0.5'
                    : 'bg-[var(--color-green-soft)] border-[var(--color-ink-edge)] shadow-[0_4px_0_var(--color-ink-edge)] -translate-y-0.5'
                  : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] shadow-[0_3px_0_var(--color-border)]'
              }`}
            >
              <div className="w-full flex flex-wrap flex-col min-[315px]:flex-row items-center justify-center gap-0.5 min-[315px]:gap-1 text-[0.625rem] min-[280px]:text-[0.6875rem] min-[340px]:text-xs font-extrabold text-[var(--color-text-primary)]">
                {leftPlayerSymbol === 'X' ? (
                  <SymbolX
                    className="w-3.5 h-3.5 text-[var(--color-papaya-symbol)] shrink-0"
                    strokeWidth={11}
                  />
                ) : (
                  <SymbolO
                    className="w-3.5 h-3.5 text-[var(--color-green-symbol)] shrink-0"
                    strokeWidth={11}
                  />
                )}
                <span className="w-full min-[315px]:w-auto tp-player-name text-center max-w-full">
                  {leftPlayerName}
                </span>
              </div>
              <span
                key={`left-${score.left}`}
                className={`tp-score text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mt-0.5 ${
                  scorePulse === 'left' && animateEnabled ? 'tp-animate-score' : ''
                }`}
              >
                {score.left}
              </span>
            </div>

            {/* Draws Card */}
            <div className="min-w-0 rounded-2xl border-2 border-[var(--color-border-strong)] bg-[var(--color-yellow-soft)] px-1 min-[300px]:px-1.5 min-[360px]:px-2.5 sm:px-3 py-2.5 sm:py-3 flex flex-col items-center justify-center text-center shadow-[0_3px_0_var(--color-border)]">
              <span className="text-[0.625rem] min-[280px]:text-[0.6875rem] min-[340px]:text-xs font-extrabold text-[var(--color-text-secondary)]">
                {t.scoreboard.draws}
              </span>
              <span
                key={`draws-${score.draws}`}
                className={`tp-score text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mt-0.5 ${
                  scorePulse === 'draws' && animateEnabled ? 'tp-animate-score' : ''
                }`}
              >
                {score.draws}
              </span>
            </div>

            {/* Right Player Card */}
            <div
              className={`min-w-0 rounded-2xl border-2 px-1 min-[300px]:px-1.5 min-[360px]:px-2.5 sm:px-3 py-2.5 sm:py-3 flex flex-col items-center justify-center text-center transition-[transform,background-color,border-color,box-shadow] ${
                !gameState.isGameOver && gameState.currentTurn === rightPlayerSymbol
                  ? rightPlayerSymbol === 'O'
                    ? 'bg-[var(--color-green-soft)] border-[var(--color-ink-edge)] shadow-[0_4px_0_var(--color-ink-edge)] -translate-y-0.5'
                    : 'bg-[var(--color-papaya-soft)] border-[var(--color-ink-edge)] shadow-[0_4px_0_var(--color-ink-edge)] -translate-y-0.5'
                  : 'bg-[var(--color-surface)] border-[var(--color-border-strong)] shadow-[0_3px_0_var(--color-border)]'
              }`}
            >
              <div className="w-full flex flex-wrap flex-col min-[315px]:flex-row items-center justify-center gap-0.5 min-[315px]:gap-1 text-[0.625rem] min-[280px]:text-[0.6875rem] min-[340px]:text-xs font-extrabold text-[var(--color-text-primary)]">
                {rightPlayerSymbol === 'O' ? (
                  <SymbolO
                    className="w-3.5 h-3.5 text-[var(--color-green-symbol)] shrink-0"
                    strokeWidth={11}
                  />
                ) : (
                  <SymbolX
                    className="w-3.5 h-3.5 text-[var(--color-papaya-symbol)] shrink-0"
                    strokeWidth={11}
                  />
                )}
                <span className="w-full min-[315px]:w-auto tp-player-name text-center max-w-full">
                  {rightPlayerName}
                </span>
              </div>
              <span
                key={`right-${score.right}`}
                className={`tp-score text-2xl sm:text-3xl font-bold text-[var(--color-text-primary)] mt-0.5 ${
                  scorePulse === 'right' && animateEnabled ? 'tp-animate-score' : ''
                }`}
              >
                {score.right}
              </span>
            </div>
          </section>

          {/* 4. Hero 3x3 Board + Live Turn / Result Banner (Right Column on Desktop) */}
          <section className="min-w-0 w-full lg:col-start-2 lg:row-start-1 lg:row-span-4 lg:self-center flex flex-col items-center">
            <div className="w-full tp-play-area max-w-[400px] mx-auto flex flex-col items-center gap-4">
              {/* Joyful Turn / Outcome Pill */}
              <div
                role="status"
                aria-live="polite"
                className={`w-full min-h-[60px] sm:min-h-[52px] rounded-2xl border-2 px-4 py-2 flex items-center justify-center gap-2 text-center text-sm sm:text-base font-extrabold leading-snug transition-colors ${
                  statusInfo.tone === 'win'
                    ? 'bg-[var(--color-green-soft)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)] shadow-[0_3px_0_var(--color-ink-edge)]'
                    : statusInfo.tone === 'loss'
                      ? 'bg-[var(--color-pink-soft)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)] shadow-[0_3px_0_var(--color-ink-edge)]'
                      : statusInfo.tone === 'draw'
                        ? 'bg-[var(--color-yellow-soft)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)] shadow-[0_3px_0_var(--color-ink-edge)]'
                        : statusInfo.tone === 'ai'
                          ? 'bg-[var(--color-surface)] border-[var(--color-border-strong)] text-[var(--color-text-secondary)]'
                          : 'bg-[var(--color-surface)] border-[var(--color-ink-edge)] text-[var(--color-text-primary)] shadow-[0_3px_0_var(--color-border)]'
                }`}
              >
                {statusInfo.tone === 'win' && (
                  <Trophy
                    className="w-4.5 h-4.5 text-[var(--color-success)] shrink-0"
                    aria-hidden="true"
                  />
                )}
                {statusInfo.tone === 'loss' && (
                  <Bot
                    className="w-4.5 h-4.5 text-[var(--color-pink-ink)] shrink-0"
                    aria-hidden="true"
                  />
                )}
                {statusInfo.tone === 'draw' && (
                  <Handshake
                    className="w-4.5 h-4.5 text-[var(--color-warning)] shrink-0"
                    aria-hidden="true"
                  />
                )}
                {statusInfo.tone === 'ai' && (
                  <Sparkles
                    className="w-4.5 h-4.5 text-[var(--color-green-symbol)] shrink-0"
                    aria-hidden="true"
                  />
                )}
                {statusInfo.tone === 'turn' && (
                  <Smile
                    className="w-4.5 h-4.5 text-[var(--color-papaya-ink)] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{statusInfo.text}</span>
              </div>

              <TacticalBoard
                board={gameState.board}
                onCellClick={handleCellClick}
                disabled={
                  gameState.isGameOver || aiThinking || gameState.currentTurn !== humanSymbol
                }
                winningLine={gameState.winningLine}
                winner={gameState.winner}
                isDraw={gameState.isDraw}
                currentTurn={gameState.currentTurn}
                lastMoveCell={lastMoveCell}
                celebrate={celebrateVictory}
                boardLabel={t.game.boardLabel}
              />
            </div>
          </section>

          {/* 5. Controls */}
          <section className="min-w-0 lg:col-start-1 lg:row-start-4 flex flex-wrap items-center justify-center lg:justify-start gap-3 sm:gap-4">
            <button
              type="button"
              onClick={handleNewMatch}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-2xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-accent)] px-4 sm:px-5 py-3 text-sm sm:text-base font-extrabold text-[var(--color-accent-text)] shadow-[0_4px_0_var(--color-ink-edge)] hover:bg-[var(--color-accent-hover)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-ink-edge)] transition-all max-w-full @max-[13rem]:px-1"
            >
              <RotateCcw className="w-4.5 h-4.5" aria-hidden="true" />
              <span>{t.game.newMatch}</span>
            </button>

            <button
              type="button"
              onClick={handleResetScore}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] rounded-2xl border-2 border-[var(--color-ink-edge)] bg-[var(--color-surface)] px-4 sm:px-5 py-3 text-sm sm:text-base font-extrabold text-[var(--color-text-primary)] shadow-[0_4px_0_var(--color-ink-edge)] hover:bg-[var(--color-surface-elevated)] active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-ink-edge)] transition-all max-w-full @max-[13rem]:px-1"
            >
              <Eraser className="w-4.5 h-4.5" aria-hidden="true" />
              <span>{t.game.resetScore}</span>
            </button>
          </section>
        </div>
      </main>

      {/* Quiet Signature Footer */}
      <footer className="w-full max-w-[1040px] mx-auto px-3 min-[320px]:px-4 sm:px-6 lg:px-8 pt-0 pb-[max(1rem,env(safe-area-inset-bottom))] sm:py-4 lg:py-2.5 xl:py-4 text-center">
        <p className="text-xs font-bold text-[var(--color-text-muted)]">
          {t.common.footerSignature}
        </p>
      </footer>

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        onClose={closeSettings}
        onApplyMatchDefaults={handleSettingsMatchDefaults}
      />
      <HowToPlayModal open={helpOpen} onClose={closeHelp} />
    </div>
  );
};
