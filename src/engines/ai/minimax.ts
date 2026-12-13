import type {
  AIDecisionMetrics,
  BoardState,
  CandidateEvaluation,
  DifficultyLevel,
  PlayerSymbol,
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

export interface MinimaxOptions {
  maxDepth?: number;
  difficulty?: DifficultyLevel;
  buildTreeDepth?: number;
  orderMoves?: boolean;
}

export interface MinimaxSearchResult {
  metrics: AIDecisionMetrics;
  treeRoot?: SearchTreeNode;
}

function getOrderedMoves(board: BoardState, orderMoves: boolean): number[] {
  if (!orderMoves) {
    return getAvailableMoves(board);
  }
  return STRATEGIC_CELL_ORDER.filter((cell) => board[cell] === null);
}

export function runMinimax(
  board: BoardState,
  aiSymbol: PlayerSymbol,
  options: MinimaxOptions = {}
): MinimaxSearchResult {
  const start = performance.now();
  const maxDepth = options.maxDepth ?? 9;
  const difficulty = options.difficulty ?? (maxDepth >= 9 ? 'unbeatable' : 'hard');
  const buildTreeDepth = options.buildTreeDepth ?? 0;
  const orderMoves = options.orderMoves ?? true;

  const opponentSymbol = getOpponentSymbol(aiSymbol);
  let nodesExplored = 0;
  let terminalStatesEvaluated = 0;
  let maxDepthReached = 0;
  let nodeIdCounter = 0;

  const isFullSearch = maxDepth >= 9;

  function minimaxNode(
    currentBoard: BoardState,
    depth: number,
    isMaximizing: boolean,
    moveCell: number | null,
    movePlayer: PlayerSymbol | null,
    captureTree: boolean
  ): { score: number; treeNode?: SearchTreeNode } {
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
        treeNode: captureTree
          ? {
              id: `mm-${nodeIdCounter++}`,
              cell: moveCell,
              player: movePlayer,
              depth,
              isMaximizing,
              board: [...currentBoard],
              score,
              boundType: 'exact',
              alpha: -Infinity,
              beta: Infinity,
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
        treeNode: captureTree
          ? {
              id: `mm-${nodeIdCounter++}`,
              cell: moveCell,
              player: movePlayer,
              depth,
              isMaximizing,
              board: [...currentBoard],
              score: 0,
              boundType: 'exact',
              alpha: -Infinity,
              beta: Infinity,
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
        treeNode: captureTree
          ? {
              id: `mm-${nodeIdCounter++}`,
              cell: moveCell,
              player: movePlayer,
              depth,
              isMaximizing,
              board: [...currentBoard],
              score: clamped,
              boundType: 'exact',
              alpha: -Infinity,
              beta: Infinity,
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
    let bestScore = isMaximizing ? -Infinity : Infinity;
    const childNodes: SearchTreeNode[] = [];
    const shouldCaptureChildren = captureTree && depth < buildTreeDepth;

    for (const cell of moves) {
      const nextBoard = [...currentBoard];
      nextBoard[cell] = activePlayer;

      const childRes = minimaxNode(
        nextBoard,
        depth + 1,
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
      } else {
        if (childRes.score < bestScore) {
          bestScore = childRes.score;
        }
      }
    }

    return {
      score: bestScore,
      treeNode: captureTree
        ? {
            id: `mm-${nodeIdCounter++}`,
            cell: moveCell,
            player: movePlayer,
            depth,
            isMaximizing,
            board: [...currentBoard],
            score: bestScore,
            boundType: 'exact',
            alpha: -Infinity,
            beta: Infinity,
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
    throw new Error('No available moves for Minimax evaluation.');
  }

  nodesExplored++; // Root node
  let bestCell = rootMoves[0];
  let bestScore = -Infinity;
  const rawCandidates: Omit<CandidateEvaluation, 'isImmediateWin' | 'isImmediateBlock'>[] = [];
  const rootChildren: SearchTreeNode[] = [];
  const captureRootTree = buildTreeDepth > 0;

  for (const cell of rootMoves) {
    const nextBoard = [...board];
    nextBoard[cell] = aiSymbol;
    const res = minimaxNode(
      nextBoard,
      1,
      false,
      cell,
      aiSymbol,
      captureRootTree && 1 <= buildTreeDepth
    );
    if (res.treeNode) {
      rootChildren.push(res.treeNode);
    }

    rawCandidates.push({
      cell,
      score: res.score,
      boundType: 'exact',
      depthEvaluated: maxDepthReached,
    });

    if (res.score > bestScore) {
      bestScore = res.score;
      bestCell = cell;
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
        id: 'mm-root',
        cell: null,
        player: null,
        depth: 0,
        isMaximizing: true,
        board: [...board],
        score: bestScore,
        boundType: 'exact',
        alpha: -Infinity,
        beta: Infinity,
        pruned: false,
        isTerminal: false,
        terminalOutcome: null,
        children: rootChildren,
      }
    : undefined;

  return {
    metrics: {
      algorithm: isFullSearch ? 'minimax-classic' : 'minimax-depth-limited',
      difficulty,
      nodesExplored,
      terminalStatesEvaluated,
      maxDepthReached,
      prunedBranches: 0,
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
