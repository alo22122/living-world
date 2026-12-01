import { useEffect, useState } from 'react';
import { Download, Save, Trash2, Upload, FolderOpen, X } from 'lucide-react';
import { WorldState } from '../types/world';
import {
  deleteSaveSlot,
  exportSaveJson,
  listSaveSlots,
  loadFromSlot,
  saveToSlot,
  SaveSlotMeta,
} from '../engine/storage';

interface SaveLoadModalProps {
  state: WorldState;
  onLoadState: (newState: WorldState) => void;
  onClose: () => void;
}

const SLOTS = ['slot-1', 'slot-2', 'slot-3', 'slot-4', 'slot-5'];

export function SaveLoadModal({ state, onLoadState, onClose }: SaveLoadModalProps) {
  const [metas, setMetas] = useState<SaveSlotMeta[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const refresh = async () => {
    const all = await listSaveSlots();
    setMetas(all);
  };

  useEffect(() => {
    refresh();
  }, []);

  const handleSave = async (slotId: string, label: string) => {
    await saveToSlot(slotId, label, state);
    setStatus(`Saved to ${label}!`);
    refresh();
  };

  const handleLoad = async (slotId: string) => {
    const loaded = await loadFromSlot(slotId);
    if (loaded) {
      onLoadState(loaded);
      onClose();
    }
  };

  const handleDelete = async (slotId: string) => {
    await deleteSaveSlot(slotId);
    refresh();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as WorldState;
        if (parsed && parsed.tiles && parsed.villagers) {
          onLoadState(parsed);
          onClose();
        }
      } catch {
        setStatus('Invalid .json save file.');
      }
    };
    reader.readAsText(file);
  };

  const autoMeta = metas.find((m) => m.slotId === 'autosave');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-stone-900 border border-stone-700 rounded-xl shadow-2xl max-w-xl w-full overflow-hidden text-xs">
        <div className="px-4 py-3 border-b border-stone-800 flex items-center justify-between bg-stone-950/60">
          <h2 className="font-bold text-stone-100 text-sm">Save & Load Realm</h2>
          <button onClick={onClose} className="text-stone-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 max-h-[75vh] overflow-y-auto">
          {status && (
            <div className="px-3 py-1.5 rounded bg-emerald-950/60 border border-emerald-700 text-emerald-300">
              {status}
            </div>
          )}

          {/* Auto-Save */}
          <div className="p-3 rounded border border-amber-800/50 bg-amber-950/20 flex items-center justify-between">
            <div>
              <div className="font-bold text-amber-300">Dawn Auto-Save</div>
              {autoMeta ? (
                <div className="text-[11px] text-stone-400">
                  {autoMeta.villageName} · Yr {autoMeta.year} {autoMeta.season} Day {autoMeta.day} · {autoMeta.realmTier} · {autoMeta.savedAt}
                </div>
              ) : (
                <div className="text-[11px] text-stone-500">Auto-saves each dawn</div>
              )}
            </div>
            {autoMeta && (
              <button
                onClick={() => handleLoad('autosave')}
                className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold flex items-center gap-1"
              >
                <FolderOpen className="w-3.5 h-3.5" /> Load
              </button>
            )}
          </div>

          {/* 5 Manual Slots */}
          {SLOTS.map((slotId, idx) => {
            const meta = metas.find((m) => m.slotId === slotId);
            const label = `Slot ${idx + 1}`;
            return (
              <div key={slotId} className="p-3 rounded border border-stone-800 bg-stone-950/60 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-stone-200">{label}</div>
                  {meta ? (
                    <div className="text-[11px] text-stone-400">
                      {meta.villageName} · Yr {meta.year} {meta.season} Day {meta.day} · Pop {meta.population} · {meta.savedAt}
                    </div>
                  ) : (
                    <div className="text-[11px] text-stone-500">Empty slot</div>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleSave(slotId, label)}
                    className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1"
                  >
                    <Save className="w-3.5 h-3.5" /> Save
                  </button>
                  {meta && (
                    <>
                      <button
                        onClick={() => handleLoad(slotId)}
                        className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white flex items-center gap-1"
                      >
                        <FolderOpen className="w-3.5 h-3.5" /> Load
                      </button>
                      <button
                        onClick={() => handleDelete(slotId)}
                        className="p-1.5 rounded bg-stone-800 hover:bg-rose-900 text-stone-400 hover:text-rose-200"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}

          {/* JSON Export / Import */}
          <div className="pt-2 border-t border-stone-800 flex items-center justify-between gap-2">
            <button
              onClick={() => exportSaveJson(state)}
              className="flex-1 py-2 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export .json Save
            </button>
            <label className="flex-1 py-2 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 font-medium flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import .json Save
              <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
