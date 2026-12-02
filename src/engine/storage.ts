import { GameState } from '../types/game';

const SLOT_PREFIX = 'apex_fm_save_slot_';
const AUTOSAVE_KEY = 'apex_fm_autosave';

export interface SaveSlotMeta {
  slot: number;
  savedAt: number;
  clubName: string;
  season: number;
  week: number;
  division: number;
}

export function saveAutosave(state: GameState): void {
  try {
    localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function loadAutosave(): GameState | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function saveToSlot(slot: number, state: GameState): void {
  try {
    const club = state.clubs[state.userClubId];
    const meta: SaveSlotMeta = {
      slot,
      savedAt: Date.now(),
      clubName: club?.name ?? 'Unknown FC',
      season: state.season,
      week: state.week,
      division: club?.division ?? 3,
    };
    localStorage.setItem(`${SLOT_PREFIX}${slot}`, JSON.stringify(state));
    localStorage.setItem(`${SLOT_PREFIX}${slot}_meta`, JSON.stringify(meta));
  } catch {
    // ignore quota errors
  }
}

export function loadFromSlot(slot: number): GameState | null {
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
    if (!raw) return null;
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

export function listSaveSlots(): (SaveSlotMeta | null)[] {
  return [1, 2, 3].map((slot) => {
    try {
      const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}_meta`);
      return raw ? (JSON.parse(raw) as SaveSlotMeta) : null;
    } catch {
      return null;
    }
  });
}

export function exportSaveJson(state: GameState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const club = state.clubs[state.userClubId];
  a.href = url;
  a.download = `apex-fm-${club?.shortName ?? 'save'}-S${state.season}W${state.week}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
