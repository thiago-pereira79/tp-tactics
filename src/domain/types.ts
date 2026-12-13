export type GameId = 'tic-tac-toe' | 'connect-four' | 'reversi' | 'checkers';

export type PlayerSymbol = 'X' | 'O';
export type CellValue = PlayerSymbol | null;
export type BoardState = readonly CellValue[];

export type GameMode = 'human-vs-ai' | 'human-vs-human' | 'ai-vs-ai' | 'training';

export type DifficultyLevel = 'beginner' | 'easy' | 'intermediate' | 'hard' | 'unbeatable';

export type MatchResult = 'win' | 'loss' | 'draw';
export type MatchEndReason = 'win' | 'draw' | 'resigned' | 'interrupted';
export type MatchStatus = 'completed' | 'abandoned' | 'interrupted';

export type AIAlgorithmType =
  | 'random'
  | 'heuristic-noisy'
  | 'heuristic-tactical'
  | 'minimax-depth-limited'
  | 'minimax-classic'
  | 'minimax-alpha-beta';

export type ScoreBoundType = 'exact' | 'lower' | 'upper';

export type ReasoningKey =
  | 'immediate_win'
  | 'block_threat'
  | 'create_fork'
  | 'block_fork'
  | 'forced_win_sequence'
  | 'guaranteed_draw_line'
  | 'delay_inevitable_loss'
  | 'center_control'
  | 'corner_control'
  | 'heuristic_best'
  | 'random_level_move';

export interface CandidateEvaluation {
  cell: number;
  score: number;
  boundType: ScoreBoundType;
  depthEvaluated: number;
  isImmediateWin: boolean;
  isImmediateBlock: boolean;
}

export interface AIDecisionMetrics {
  algorithm: AIAlgorithmType;
  difficulty: DifficultyLevel;
  nodesExplored: number;
  terminalStatesEvaluated: number;
  maxDepthReached: number;
  prunedBranches: number;
  executionTimeMs: number;
  chosenCell: number;
  chosenScore: number;
  candidates: CandidateEvaluation[];
  threatsDetected: number[];
  winningOpportunities: number[];
  lossRisk: 'none' | 'low' | 'moderate' | 'high' | 'inevitable';
  reasoningKey: ReasoningKey;
  usedRandomness: boolean;
}

export interface SearchTreeNode {
  id: string;
  cell: number | null;
  player: PlayerSymbol | null;
  depth: number;
  isMaximizing: boolean;
  board: BoardState;
  score: number | null;
  boundType: ScoreBoundType;
  alpha: number;
  beta: number;
  pruned: boolean;
  isTerminal: boolean;
  terminalOutcome: 'win' | 'loss' | 'draw' | null;
  children: SearchTreeNode[];
}

export interface MoveRecord {
  moveNumber: number;
  symbol: PlayerSymbol;
  playerId: string;
  playerLabel: string;
  cell: number;
  timestampOffsetMs: number;
  aiMetrics?: AIDecisionMetrics;
}

export interface MatchParticipant {
  id: string;
  name: string;
  type: 'human' | 'ai';
  symbol: PlayerSymbol;
  difficulty?: DifficultyLevel;
}

export interface MatchRecord {
  id: string;
  gameId: GameId;
  schemaVersion: number;
  createdAt: string;
  mode: GameMode;
  difficulty?: DifficultyLevel;
  aiDifficultyX?: DifficultyLevel;
  aiDifficultyO?: DifficultyLevel;
  participants: {
    x: MatchParticipant;
    o: MatchParticipant;
  };
  firstPlayer: PlayerSymbol;
  humanSymbol?: PlayerSymbol;
  result: MatchResult;
  winnerSymbol: PlayerSymbol | null;
  winningLine: readonly [number, number, number] | null;
  durationMs: number;
  moveCount: number;
  moves: MoveRecord[];
  assisted: boolean;
  endReason: MatchEndReason;
  status: MatchStatus;
}

export interface StrategyGameEngine<TState, TMove> {
  readonly gameId: GameId;
  readonly displayName: string;
  getAvailableMoves(state: TState): TMove[];
  isValidMove(state: TState, move: TMove): boolean;
  applyMove(state: TState, move: TMove, timestampOffsetMs?: number): TState;
  isTerminal(state: TState): boolean;
}

export type SupportedLocale = 'pt-BR' | 'en' | 'es';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface UserPreferences {
  schemaVersion: number;
  playerName: string;
  language: SupportedLocale;
  theme: ThemePreference;
  preferredSymbol: PlayerSymbol | 'random';
  starterPreference: 'human' | 'ai' | 'random';
  defaultDifficulty: DifficultyLevel;
  soundEnabled: boolean;
  soundVolume: number;
  aiVisualDelayMs: number;
  matchPlaybackSpeed: number;
  animationsEnabled: boolean;
  reducedMotionOverride: boolean;
  showAiInsights: boolean;
  smartHintsEnabled: boolean;
}

export interface AchievementDefinition {
  id: string;
  iconKey:
    | 'first-move'
    | 'first-victory'
    | 'strategic-mind'
    | 'machine-breaker'
    | 'perfect-defense'
    | 'winning-streak'
    | 'ai-explorer'
    | 'master-strategist'
    | 'human-intelligence'
    | 'the-observer';
  target: number;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: string;
}

export interface AchievementProgress extends AchievementDefinition {
  unlocked: boolean;
  unlockedAt: string | null;
  current: number;
}
