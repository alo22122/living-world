import { WorldState } from '../types/world';

export interface SaveSlotMeta {
  slotId: string;
  label: string;
  villageName: string;
  day: number;
  year: number;
  season: string;
  realmTier: string;
  population: number;
  savedAt: string;
}

interface StoredSave {
  slotId: string;
  meta: SaveSlotMeta;
  state: WorldState;
}

const DB_NAME = 'living-world-saves';
const STORE_NAME = 'slots';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'slotId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveToSlot(slotId: string, label: string, state: WorldState): Promise<SaveSlotMeta> {
  const db = await openDB();
  const meta: SaveSlotMeta = {
    slotId,
    label,
    villageName: state.villageName,
    day: state.day,
    year: state.year,
    season: state.season,
    realmTier: state.realmTier,
    population: state.villagers.filter((v) => v.alive && !v.exiled).length,
    savedAt: new Date().toLocaleString(),
  };

  // Trim replayFrames slightly if huge, keeping latest 80 frames for smooth saves
  const stateClone: WorldState = {
    ...state,
    replayFrames: state.replayFrames.slice(-80),
  };

  const record: StoredSave = { slotId, meta, state: stateClone };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve(meta);
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadFromSlot(slotId: string): Promise<WorldState | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(slotId);
    req.onsuccess = () => {
      const res = req.result as StoredSave | undefined;
      resolve(res ? res.state : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function listSaveSlots(): Promise<SaveSlotMeta[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      const all = (req.result as StoredSave[]).map((s) => s.meta);
      resolve(all);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteSaveSlot(slotId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(slotId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function exportSaveJson(state: WorldState) {
  const blob = new Blob([JSON.stringify(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${state.villageName.toLowerCase()}-day-${state.day}.livingworld.json`;
  a.click();
  URL.revokeObjectURL(url);
}
