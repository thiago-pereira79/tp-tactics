import type { MatchRecord, UnlockedAchievement, UserPreferences } from '@/src/domain/types';
import { DEFAULT_PREFERENCES, sanitizePreferences } from '@/src/storage/preferences';

export const DB_NAME = 'tp_tactics_db';
export const DB_VERSION = 1;
export const STORE_MATCHES = 'matches';
export const STORE_ACHIEVEMENTS = 'achievements';
export const BACKUP_FORMAT = 'tp-tactics-backup';
export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupPayload {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  preferences: UserPreferences;
  matches: MatchRecord[];
  achievements: UnlockedAchievement[];
  completedTrainingIds: string[];
}

// In-memory fallback when IndexedDB is unavailable (e.g., restricted environments)
const memoryMatches = new Map<string, MatchRecord>();
const memoryAchievements = new Map<string, UnlockedAchievement>();

function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_MATCHES)) {
        const matchStore = db.createObjectStore(STORE_MATCHES, { keyPath: 'id' });
        matchStore.createIndex('createdAt', 'createdAt', { unique: false });
        matchStore.createIndex('mode', 'mode', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_ACHIEVEMENTS)) {
        db.createObjectStore(STORE_ACHIEVEMENTS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function saveMatchRecord(record: MatchRecord): Promise<void> {
  memoryMatches.set(record.id, record);
  if (!isIndexedDBAvailable()) return;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MATCHES, 'readwrite');
      const store = tx.objectStore(STORE_MATCHES);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to save match'));
      };
    });
  } catch {
    // Fallback remains in memoryMatches
  }
}

export async function getAllMatchRecords(): Promise<MatchRecord[]> {
  if (!isIndexedDBAvailable()) {
    return Array.from(memoryMatches.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  try {
    const db = await openDatabase();
    return await new Promise<MatchRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_MATCHES, 'readonly');
      const store = tx.objectStore(STORE_MATCHES);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        const items = Array.isArray(req.result) ? (req.result as MatchRecord[]) : [];
        // Deduplicate by id just in case
        const deduped = new Map<string, MatchRecord>();
        for (const item of items) {
          if (item && typeof item.id === 'string') {
            deduped.set(item.id, item);
          }
        }
        resolve(
          Array.from(deduped.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        );
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to read matches'));
      };
    });
  } catch {
    return Array.from(memoryMatches.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }
}

export async function getMatchById(id: string): Promise<MatchRecord | null> {
  const all = await getAllMatchRecords();
  return all.find((m) => m.id === id) ?? null;
}

export async function deleteMatchById(id: string): Promise<void> {
  memoryMatches.delete(id);
  if (!isIndexedDBAvailable()) return;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MATCHES, 'readwrite');
      tx.objectStore(STORE_MATCHES).delete(id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to delete match'));
      };
    });
  } catch {
    // Memory already updated
  }
}

export async function clearAllMatchHistory(): Promise<void> {
  memoryMatches.clear();
  if (!isIndexedDBAvailable()) return;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MATCHES, 'readwrite');
      tx.objectStore(STORE_MATCHES).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to clear matches'));
      };
    });
  } catch {
    // Memory already cleared
  }
}

export async function getUnlockedAchievements(): Promise<UnlockedAchievement[]> {
  if (!isIndexedDBAvailable()) {
    return Array.from(memoryAchievements.values());
  }

  try {
    const db = await openDatabase();
    return await new Promise<UnlockedAchievement[]>((resolve, reject) => {
      const tx = db.transaction(STORE_ACHIEVEMENTS, 'readonly');
      const req = tx.objectStore(STORE_ACHIEVEMENTS).getAll();
      req.onsuccess = () => {
        db.close();
        const items = Array.isArray(req.result) ? (req.result as UnlockedAchievement[]) : [];
        resolve(items);
      };
      req.onerror = () => {
        db.close();
        reject(req.error ?? new Error('Failed to read achievements'));
      };
    });
  } catch {
    return Array.from(memoryAchievements.values());
  }
}

export async function saveUnlockedAchievement(
  achievement: UnlockedAchievement
): Promise<void> {
  memoryAchievements.set(achievement.id, achievement);
  if (!isIndexedDBAvailable()) return;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ACHIEVEMENTS, 'readwrite');
      const store = tx.objectStore(STORE_ACHIEVEMENTS);
      // Prevent overwriting an earlier unlock timestamp
      const existingReq = store.get(achievement.id);
      existingReq.onsuccess = () => {
        if (!existingReq.result) {
          store.put(achievement);
        }
      };
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to save achievement'));
      };
    });
  } catch {
    // Memory fallback holds record
  }
}

export async function clearAllAchievements(): Promise<void> {
  memoryAchievements.clear();
  if (!isIndexedDBAvailable()) return;

  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ACHIEVEMENTS, 'readwrite');
      tx.objectStore(STORE_ACHIEVEMENTS).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('Failed to clear achievements'));
      };
    });
  } catch {
    // Ignore
  }
}

/**
 * Protects CSV cells against spreadsheet formula injection (=, +, -, @, tab, CR)
 * and properly quotes RFC 4180 CSV values.
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportMatchesToCsv(matches: MatchRecord[]): string {
  const headers = [
    'ID',
    'CreatedAt',
    'Mode',
    'Difficulty',
    'PlayerX',
    'PlayerO',
    'FirstPlayer',
    'Result',
    'WinnerSymbol',
    'MoveCount',
    'DurationMs',
    'Assisted',
    'EndReason',
    'Status',
    'MovesSequence',
  ];

  const rows = matches.map((m) => [
    m.id,
    m.createdAt,
    m.mode,
    m.difficulty ?? `${m.aiDifficultyX ?? ''}/${m.aiDifficultyO ?? ''}`,
    m.participants.x.name,
    m.participants.o.name,
    m.firstPlayer,
    m.result,
    m.winnerSymbol ?? 'DRAW',
    m.moveCount,
    m.durationMs,
    m.assisted ? 'true' : 'false',
    m.endReason,
    m.status,
    m.moves.map((mv) => `${mv.symbol}:${mv.cell}`).join(' '),
  ]);

  return [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ].join('\r\n');
}

export function isValidMatchRecord(raw: unknown): raw is MatchRecord {
  if (!raw || typeof raw !== 'object') return false;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || r.id.length === 0) return false;
  if (typeof r.createdAt !== 'string' || Number.isNaN(Date.parse(r.createdAt))) return false;
  if (!['human-vs-ai', 'human-vs-human', 'ai-vs-ai', 'training'].includes(String(r.mode))) {
    return false;
  }
  if (!['X', 'O'].includes(String(r.firstPlayer))) return false;
  if (!['win', 'loss', 'draw'].includes(String(r.result))) return false;
  if (!Array.isArray(r.moves)) return false;
  for (const mv of r.moves) {
    if (!mv || typeof mv !== 'object') return false;
    const mObj = mv as Record<string, unknown>;
    if (
      typeof mObj.cell !== 'number' ||
      !Number.isInteger(mObj.cell) ||
      mObj.cell < 0 ||
      mObj.cell > 8
    ) {
      return false;
    }
    if (!['X', 'O'].includes(String(mObj.symbol))) return false;
  }
  if (!r.participants || typeof r.participants !== 'object') return false;
  return true;
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Invalid JSON structure.' };
  }

  const obj = raw as Record<string, unknown>;
  if (obj.format !== BACKUP_FORMAT) {
    return { valid: false, error: 'Unrecognized backup format identifier.' };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return { valid: false, error: 'Unsupported backup schema version.' };
  }
  if (!Array.isArray(obj.matches)) {
    return { valid: false, error: 'Missing matches array in backup.' };
  }

  const validMatches: MatchRecord[] = [];
  const seenIds = new Set<string>();
  for (const item of obj.matches) {
    if (!isValidMatchRecord(item)) {
      return { valid: false, error: 'Backup contains corrupted match record.' };
    }
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      validMatches.push(item);
    }
  }

  const validAchievements: UnlockedAchievement[] = [];
  if (Array.isArray(obj.achievements)) {
    for (const ach of obj.achievements) {
      if (
        ach &&
        typeof ach === 'object' &&
        typeof (ach as Record<string, unknown>).id === 'string' &&
        typeof (ach as Record<string, unknown>).unlockedAt === 'string'
      ) {
        validAchievements.push({
          id: String((ach as Record<string, unknown>).id),
          unlockedAt: String((ach as Record<string, unknown>).unlockedAt),
        });
      }
    }
  }

  const completedTrainingIds = Array.isArray(obj.completedTrainingIds)
    ? obj.completedTrainingIds.filter((id): id is string => typeof id === 'string')
    : [];

  return {
    valid: true,
    payload: {
      format: BACKUP_FORMAT,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt:
        typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
      preferences: sanitizePreferences(obj.preferences ?? DEFAULT_PREFERENCES),
      matches: validMatches,
      achievements: validAchievements,
      completedTrainingIds,
    },
  };
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  await clearAllMatchHistory();
  await clearAllAchievements();

  for (const match of payload.matches) {
    await saveMatchRecord(match);
  }
  for (const ach of payload.achievements) {
    await saveUnlockedAchievement(ach);
  }
}
