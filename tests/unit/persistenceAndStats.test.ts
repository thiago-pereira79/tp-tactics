import { beforeEach, describe, expect, it } from 'vitest';
import type { MatchRecord } from '@/src/domain/types';
import { evaluateAchievements } from '@/src/services/achievements';
import { computeStatistics } from '@/src/services/statistics';
import {
  BACKUP_FORMAT,
  BACKUP_SCHEMA_VERSION,
  clearAllMatchHistory,
  exportMatchesToCsv,
  getAllMatchRecords,
  restoreBackupPayload,
  sanitizeCsvCell,
  saveMatchRecord,
  validateBackupPayload,
} from '@/src/storage/indexedDb';
import { DEFAULT_PREFERENCES, sanitizePreferences } from '@/src/storage/preferences';

function makeSampleMatch(id: string, overrides: Partial<MatchRecord> = {}): MatchRecord {
  return {
    id,
    gameId: 'tic-tac-toe',
    schemaVersion: 1,
    createdAt: '2026-12-09T12:00:00.000Z',
    mode: 'human-vs-ai',
    difficulty: 'intermediate',
    participants: {
      x: { id: 'h1', name: 'Thiago', type: 'human', symbol: 'X' },
      o: { id: 'ai1', name: 'IA', type: 'ai', symbol: 'O', difficulty: 'intermediate' },
    },
    firstPlayer: 'X',
    humanSymbol: 'X',
    result: 'win',
    winnerSymbol: 'X',
    winningLine: [0, 1, 2],
    durationMs: 12000,
    moveCount: 5,
    moves: [
      {
        moveNumber: 1,
        symbol: 'X',
        playerId: 'h1',
        playerLabel: 'Thiago',
        cell: 0,
        timestampOffsetMs: 500,
      },
      {
        moveNumber: 2,
        symbol: 'O',
        playerId: 'ai1',
        playerLabel: 'IA',
        cell: 4,
        timestampOffsetMs: 1200,
      },
      {
        moveNumber: 3,
        symbol: 'X',
        playerId: 'h1',
        playerLabel: 'Thiago',
        cell: 1,
        timestampOffsetMs: 2000,
      },
      {
        moveNumber: 4,
        symbol: 'O',
        playerId: 'ai1',
        playerLabel: 'IA',
        cell: 6,
        timestampOffsetMs: 2600,
      },
      {
        moveNumber: 5,
        symbol: 'X',
        playerId: 'h1',
        playerLabel: 'Thiago',
        cell: 2,
        timestampOffsetMs: 3100,
      },
    ],
    assisted: false,
    endReason: 'win',
    status: 'completed',
    ...overrides,
  };
}

describe('Persistence, CSV Security, Statistics & Achievements', () => {
  beforeEach(async () => {
    await clearAllMatchHistory();
  });

  it('guards CSV export cells against formula injection', () => {
    expect(sanitizeCsvCell('=CMD()')).toBe("'=CMD()");
    expect(sanitizeCsvCell('+1+1')).toBe("'+1+1");
    expect(sanitizeCsvCell('-2+3')).toBe("'-2+3");
    expect(sanitizeCsvCell('@SUM(A1)')).toBe("'@SUM(A1)");

    const csv = exportMatchesToCsv([
      makeSampleMatch('m-csv', {
        participants: {
          x: { id: 'h', name: '=HYPERLINK("bad")', type: 'human', symbol: 'X' },
          o: { id: 'a', name: 'IA', type: 'ai', symbol: 'O' },
        },
      }),
    ]);
    expect(csv).toContain('"\'=HYPERLINK(""bad"")"');
  });

  it('prevents duplicate match storage and supports validated JSON backup & restore', async () => {
    const m1 = makeSampleMatch('m-1');
    await saveMatchRecord(m1);
    await saveMatchRecord(m1); // duplicate ID
    const all = await getAllMatchRecords();
    expect(all).toHaveLength(1);

    const invalid = validateBackupPayload({ format: 'wrong', matches: [] });
    expect(invalid.valid).toBe(false);

    const valid = validateBackupPayload({
      format: BACKUP_FORMAT,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      preferences: DEFAULT_PREFERENCES,
      matches: [
        m1,
        makeSampleMatch('m-2', {
          result: 'draw',
          winnerSymbol: null,
          difficulty: 'unbeatable',
        }),
      ],
      achievements: [{ id: 'first-move', unlockedAt: new Date().toISOString() }],
      completedTrainingIds: ['c1-win'],
    });
    expect(valid.valid).toBe(true);
    if (valid.payload) {
      await restoreBackupPayload(valid.payload);
      const restored = await getAllMatchRecords();
      expect(restored).toHaveLength(2);
    }
  });

  it('sanitizes corrupted or legacy non-pt-BR preferences cleanly', () => {
    const prefs = sanitizePreferences({
      language: 'fr',
      theme: 'neon',
      soundVolume: 99,
      aiVisualDelayMs: -50,
    });
    expect(prefs.language).toBe('pt-BR');
    expect(prefs.theme).toBe('light');
    expect(prefs.soundVolume).toBe(1);
    expect(prefs.aiVisualDelayMs).toBe(0);
    expect(sanitizePreferences({ language: 'en' }).language).toBe('pt-BR');
    expect(sanitizePreferences({ language: 'es' }).language).toBe('pt-BR');
  });

  it('computes real statistics and verifiable achievements accurately', () => {
    const matches: MatchRecord[] = [
      makeSampleMatch('1', { result: 'win', difficulty: 'intermediate' }),
      makeSampleMatch('2', { result: 'draw', difficulty: 'unbeatable', winnerSymbol: null }),
      makeSampleMatch('3', { mode: 'ai-vs-ai', result: 'draw', winnerSymbol: null }),
    ];

    const stats = computeStatistics(matches);
    expect(stats.totalMatches).toBe(3);
    expect(stats.humanVsAiTotal).toBe(2);
    expect(stats.wins).toBe(1);
    expect(stats.draws).toBe(1);
    expect(stats.winRate).toBe(50);

    const ach = evaluateAchievements({
      matches,
      unlockedRecords: [],
      completedTrainingIds: [],
      aiLabExplored: true,
    });
    const unlockedIds = ach.newlyUnlocked.map((a) => a.id);
    expect(unlockedIds).toContain('first-move');
    expect(unlockedIds).toContain('first-victory');
    expect(unlockedIds).toContain('strategic-mind');
    expect(unlockedIds).toContain('perfect-defense');
    expect(unlockedIds).toContain('ai-explorer');
    expect(unlockedIds).toContain('the-observer');
  });
});
