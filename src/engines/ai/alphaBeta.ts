import type {
  AIDecisionMetrics,
  BoardState,
  CandidateEvaluation,
  DifficultyLevel,
  PlayerSymbol,
  ScoreBoundType,
  SearchTreeNode,
} from '@/src/domain/types';
import { evaluateHeuristic, STRATEGIC_CELL_ORDER } from '@/src/engines/ai/heuristic';
import {
  buildCandidateSummary,
  determineLossRisk,
  determineReasoningKey,
} from '@/src/engines/ai/insights';
import {
  checkWinner,
  getAvailableMoves,
  getOpponentSymbol,
  isBoardFull,
} from '@/src/engines/game/ticTacToe';

export interface AlphaBetaOptions {
  maxDepth?: number;
  difficulty?: DifficultyLevel;
  buildTreeDepth?: number;
  orderMoves?: boolean;
}

export interface AlphaBetaSearchResult {
  metrics: AIDecisionMetrics;
  treeRoot?: SearchTreeNode;
}

function getOrderedMoves(board: BoardState, orderMoves: boolean): number[] {
  if (!orderMoves) {
    return getAvailableMoves(board);
  }
  return STRATEGIC_CELL_ORDER.filter((cell) => board[cell] === null);
}

export function runAlphaBeta(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  options: AlphaBetaOptions = {}
): AlphaBetaSearchResult {
  const start = performance.now();
  const maxDepth = options.maxDepth ?? 9;
  const difficulty = options.difficulty ?? (maxDepth >= 9 ? 'unbeatable' : 'hard');
  const buildTreeDepth = options.buildTreeDepth ?? 0;
  const orderMoves = options.orderMoves ?? true;

  const opponentSymbol = getOpponentSymbol(aiSymbol);
  let nodesExplored = 0;
  let terminalStatesEvaluated = 0;
  let prunedBranches = 0;
  let maxDepthReached = 0;
  let nodeIdCounter = 0;

  const isFullSearch = maxDepth >= 9;

  function alphaBetaNode(
    currentBoard: BoardState,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    moveCell: number | null,
    movePlayer: PlayerSymbol | null,
    captureTree: boolean
  ): { score: number; boundType: ScoreBoundType; treeNode?: SearchTreeNode } {
    nodesExplored++;
    if (depth > maxDepthReached) {
      maxDepthReached = depth;
    }

    const win = checkWinner(currentBoard);
    if (win) {
      terminalStatesEvaluated++;
      const score = win.winner === aiSymbol ? 100 - depth : depth - 100;
      const terminalOutcome = win.winner === aiSymbol ? 'win' : 'loss';
      return {
        score,
        boundType: 'exact',
        treeNode: captureTree
          ? {
              id: `ab-${nodeIdCounter++}`,
              cell: moveCell,
              player: movePlayer,
              depth,
              isMaximizing,
              board: [...currentBoard],
              score,
              boundType: 'exact',
              alpha,
              beta,
              pruned: false,
              isTerminal: true,
              terminalOutcome,
              children: [],
            }
          : undefined,
      };
    }

    if (isBoardFull(currentBoard)) {
      terminalStatesEvaluated++;
      return {
        score: 0,
        boundType: 'exact',
        treeNode: captureTree
          ? {
              id: `ab-${nodeIdCounter++}`,
              cell: moveCell,
              player: movePlayer,
              depth,
              isMaximizing,
              board: [...currentBoard],
              score: 0,
              boundType: 'exact',
              alpha,
              beta,
              pruned: false,
              isTerminal: true,
              terminalOutcome: 'draw',
              children: [],
            }
          : undefined,
      };
    }

    if (depth >= maxDepth) {
      const rawHeuristic = evaluateHeuristic(currentBoard, aiSymbol);
      const clamped = Math.max(-50, Math.min(50, rawHeuristic));
      return {
        score: clamped,
        boundType: 'exact',
        treeNode: captureTree
          ? {
              id: `ab-${nodeIdCounter++}`,
              cell: moveCell,
              player: movePlayer,
              depth,
              isMaximizing,
              board: [...currentBoard],
              score: clamped,
              boundType: 'exact',
              alpha,
              beta,
              pruned: false,
              isTerminal: false,
              terminalOutcome: null,
              children: [],
            }
          : undefined,
      };
    }

    const moves = getOrderedMoves(currentBoard, orderMoves);
    const activePlayer = isMaximizing ? aiSymbol : opponentSymbol;
    const origAlpha = alpha;
    const origBeta = beta;
    let localAlpha = alpha;
    let localBeta = beta;
    let bestScore = isMaximizing ? -Infinity : Infinity;
    const childNodes: SearchTreeNode[] = [];
    const shouldCaptureChildren = captureTree && depth < buildTreeDepth;

    for (let i = 0; i < moves.length; i++) {
      const cell = moves[i];
      const nextBoard = [...currentBoard];
      nextBoard[cell] = activePlayer;

      const childRes = alphaBetaNode(
        nextBoard,
        depth + 1,
        localAlpha,
        localBeta,
        !isMaximizing,
        cell,
        activePlayer,
        shouldCaptureChildren
      );

      if (childRes.treeNode) {
        childNodes.push(childRes.treeNode);
      }

      if (isMaximizing) {
        if (childRes.score > bestScore) {
          bestScore = childRes.score;
        }
        if (bestScore > localAlpha) {
          localAlpha = bestScore;
        }
        if (localAlpha >= localBeta) {
          const remaining = moves.length - 1 - i;
          prunedBranches += remaining;
          if (shouldCaptureChildren && remaining > 0) {
            for (let j = i + 1; j < moves.length; j++) {
              const prunedCell = moves[j];
              const prunedBoard = [...currentBoard];
              prunedBoard[prunedCell] = activePlayer;
              childNodes.push({
                id: `ab-pruned-${nodeIdCounter++}`,
                cell: prunedCell,
                player: activePlayer,
                depth: depth + 1,
                isMaximizing: !isMaximizing,
                board: prunedBoard,
                score: null,
                boundType: 'lower',
                alpha: localAlpha,
                beta: localBeta,
                pruned: true,
                isTerminal: false,
                terminalOutcome: null,
                children: [],
              });
            }
          }
          break;
        }
      } else {
        if (childRes.score < bestScore) {
          bestScore = childRes.score;
        }
        if (bestScore < localBeta) {
          localBeta = bestScore;
        }
        if (localAlpha >= localBeta) {
          const remaining = moves.length - 1 - i;
          prunedBranches += remaining;
          if (shouldCaptureChildren && remaining > 0) {
            for (let j = i + 1; j < moves.length; j++) {
              const prunedCell = moves[j];
              const prunedBoard = [...currentBoard];
              prunedBoard[prunedCell] = activePlayer;
              childNodes.push({
                id: `ab-pruned-${nodeIdCounter++}`,
                cell: prunedCell,
                player: activePlayer,
                depth: depth + 1,
                isMaximizing: !isMaximizing,
                board: prunedBoard,
                score: null,
                boundType: 'upper',
                alpha: localAlpha,
                beta: localBeta,
                pruned: true,
                isTerminal: false,
                terminalOutcome: null,
                children: [],
              });
            }
          }
          break;
        }
      }
    }

    let boundType: ScoreBoundType = 'exact';
    if (bestScore <= origAlpha) {
      boundType = 'upper';
    } else if (bestScore >= origBeta) {
      boundType = 'lower';
    }

    return {
      score: bestScore,
      boundType,
      treeNode: captureTree
        ? {
            id: `ab-${nodeIdCounter++}`,
            cell: moveCell,
            player: movePlayer,
            depth,
            isMaximizing,
            board: [...currentBoard],
            score: bestScore,
            boundType,
            alpha: localAlpha,
            beta: localBeta,
            pruned: false,
            isTerminal: false,
            terminalOutcome: null,
            children: childNodes,
          }
        : undefined,
    };
  }

  const rootMoves = getOrderedMoves(board, orderMoves);
  if (rootMoves.length === 0) {
    throw new Error('No available moves for Alpha-Beta evaluation.');
  }

  nodesExplored++; // Root node
  let bestCell = rootMoves[0];
  let bestScore = -Infinity;
  let alpha = -Infinity;
  const beta = Infinity;
  const rawCandidates: Omit<CandidateEvaluation, 'isImmediateWin' | 'isImmediateBlock'>[] = [];
  const rootChildren: SearchTreeNode[] = [];
  const captureRootTree = buildTreeDepth > 0;

  for (const cell of rootMoves) {
    const nextBoard = [...board];
    nextBoard[cell] = aiSymbol;

    // Root is maximizing, so child is minimizing with [alpha, beta].
    // If child's value <= alpha, child pruned early and returned an upper bound.
    const res = alphaBetaNode(
      nextBoard,
      1,
      alpha,
      beta,
      false,
      cell,
      aiSymbol,
      captureRootTree && 1 <= buildTreeDepth
    );

    if (res.treeNode) {
      rootChildren.push(res.treeNode);
    }

    // Distinguish exact scores from upper bounds obtained when a child fails low against root alpha
    const candidateBound: ScoreBoundType = res.score <= alpha ? 'upper' : 'exact';

    rawCandidates.push({
      cell,
      score: res.score,
      boundType: candidateBound,
      depthEvaluated: maxDepthReached,
    });

    if (res.score > bestScore) {
      bestScore = res.score;
      bestCell = cell;
    }
    if (bestScore > alpha) {
      alpha = bestScore;
    }
  }

  const executionTimeMs = Math.max(0.01, performance.now() - start);
  const { candidates, winningOpportunities, threatsDetected } = buildCandidateSummary(
    board,
    aiSymbol,
    rawCandidates
  );

  const reasoningKey = determineReasoningKey({
    board,
    aiSymbol,
    chosenCell: bestCell,
    chosenScore: bestScore,
    usedRandomness: false,
    threatsDetected,
    winningOpportunities,
    isDepthComplete: isFullSearch,
  });

  const lossRisk = determineLossRisk(threatsDetected, bestCell, bestScore, isFullSearch);

  const treeRoot: SearchTreeNode | undefined = captureRootTree
    ? {
        id: 'ab-root',
        cell: null,
        player: null,
        depth: 0,
        isMaximizing: true,
        board: [...board],
        score: bestScore,
        boundType: 'exact',
        alpha,
        beta,
        pruned: false,
        isTerminal: false,
        terminalOutcome: null,
        children: rootChildren,
      }
    : undefined;

  return {
    metrics: {
      algorithm: isFullSearch ? 'minimax-alpha-beta' : 'minimax-depth-limited',
      difficulty,
      nodesExplored,
      terminalStatesEvaluated,
      maxDepthReached,
      prunedBranches,
      executionTimeMs,
      chosenCell: bestCell,
      chosenScore: bestScore,
      candidates,
      threatsDetected,
      winningOpportunities,
      lossRisk,
      reasoningKey,
      usedRandomness: false,
    },
    treeRoot,
  };
}

/**
 * Expands a single SearchTreeNode's immediate children on demand for progressive AI Lab tree visualization.
 */
export function expandSearchTreeNode(
  node: SearchTreeNode,
  aiSymbol: PlayerSymbol,
  useAlphaBeta: boolean
): SearchTreeNode[] {
  if (node.isTerminal || node.pruned) {
    return [];
  }
  const win = checkWinner(node.board);
  if (win || isBoardFull(node.board)) {
    return [];
  }

  const nextPlayer = node.isMaximizing ? aiSymbol : getOpponentSymbol(aiSymbol);
  const moves = getOrderedMoves(node.board, true);
  const children: SearchTreeNode[] = [];
  let runningAlpha = node.alpha;
  let runningBeta = node.beta;

  for (let i = 0; i < moves.length; i++) {
    const cell = moves[i];
    const nextBoard = [...node.board];
    nextBoard[cell] = nextPlayer;

    const searchRes = useAlphaBeta
      ? runAlphaBetaForNode(
          nextBoard,
          aiSymbol,
          node.depth + 1,
          !node.isMaximizing,
          runningAlpha,
          runningBeta
        )
      : runMinimaxForNode(nextBoard, aiSymbol, node.depth + 1, !node.isMaximizing);

    const w = checkWinner(nextBoard);
    const full = isBoardFull(nextBoard);
    const terminalOutcome = w
      ? w.winner === aiSymbol
        ? 'win'
        : 'loss'
      : full
        ? 'draw'
        : null;

    children.push({
      id: `${node.id}-c${cell}`,
      cell,
      player: nextPlayer,
      depth: node.depth + 1,
      isMaximizing: !node.isMaximizing,
      board: nextBoard,
      score: searchRes.score,
      boundType: searchRes.boundType,
      alpha: runningAlpha,
      beta: runningBeta,
      pruned: false,
      isTerminal: Boolean(w || full),
      terminalOutcome,
      children: [],
    });

    if (useAlphaBeta) {
      if (node.isMaximizing) {
        if (searchRes.score > runningAlpha) runningAlpha = searchRes.score;
      } else {
        if (searchRes.score < runningBeta) runningBeta = searchRes.score;
      }
      if (runningAlpha >= runningBeta && i < moves.length - 1) {
        for (let j = i + 1; j < moves.length; j++) {
          const pCell = moves[j];
          const pBoard = [...node.board];
          pBoard[pCell] = nextPlayer;
          children.push({
            id: `${node.id}-pruned-${pCell}`,
            cell: pCell,
            player: nextPlayer,
            depth: node.depth + 1,
            isMaximizing: !node.isMaximizing,
            board: pBoard,
            score: null,
            boundType: node.isMaximizing ? 'lower' : 'upper',
            alpha: runningAlpha,
            beta: runningBeta,
            pruned: true,
            isTerminal: false,
            terminalOutcome: null,
            children: [],
          });
        }
        break;
      }
    }
  }

  return children;
}

function runMinimaxForNode(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  depth: number,
  isMaximizing: boolean
): { score: number; boundType: ScoreBoundType } {
  const opponent = getOpponentSymbol(aiSymbol);
  function rec(b: BoardState, d: number, maxing: boolean): number {
    const w = checkWinner(b);
    if (w) return w.winner === aiSymbol ? 100 - d : d - 100;
    if (isBoardFull(b)) return 0;
    const moves = STRATEGIC_CELL_ORDER.filter((c) => b[c] === null);
    let best = maxing ? -Infinity : Infinity;
    for (const c of moves) {
      const nb = [...b];
      nb[c] = maxing ? aiSymbol : opponent;
      const val = rec(nb, d + 1, !maxing);
      best = maxing ? Math.max(best, val) : Math.min(best, val);
    }
    return best;
  }
  return { score: rec(board, depth, isMaximizing), boundType: 'exact' };
}

function runAlphaBetaForNode(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  depth: number,
  isMaximizing: boolean,
  alpha: number,
  beta: number
): { score: number; boundType: ScoreBoundType } {
  const opponent = getOpponentSymbol(aiSymbol);
  const origA = alpha;
  const origB = beta;
  function rec(b: BoardState, d: number, a: number, be: number, maxing: boolean): number {
    const w = checkWinner(b);
    if (w) return w.winner === aiSymbol ? 100 - d : d - 100;
    if (isBoardFull(b)) return 0;
    const moves = STRATEGIC_CELL_ORDER.filter((c) => b[c] === null);
    let best = maxing ? -Infinity : Infinity;
    let la = a;
    let lb = be;
    for (const c of moves) {
      const nb = [...b];
      nb[c] = maxing ? aiSymbol : opponent;
      const val = rec(nb, d + 1, la, lb, !maxing);
      if (maxing) {
        best = Math.max(best, val);
        la = Math.max(la, best);
      } else {
        best = Math.min(best, val);
        lb = Math.min(lb, best);
      }
      if (la >= lb) break;
    }
    return best;
  }
  const score = rec(board, depth, alpha, beta, isMaximizing);
  let boundType: ScoreBoundType = 'exact';
  if (score <= origA) boundType = 'upper';
  else if (score >= origB) boundType = 'lower';
  return { score, boundType };
}
