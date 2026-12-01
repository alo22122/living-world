import { useState } from 'react';
import { Clock, X } from 'lucide-react';
import { ScheduleActivity, WorldState } from '../types/world';

interface ScheduleModalProps {
  state: WorldState;
  onUpdateSchedule: (villagerId: string | 'all', hour: number, act: ScheduleActivity) => void;
  onClose: () => void;
}

const ACTIVITIES: { id: ScheduleActivity; label: string; color: string }[] = [
  { id: 'work', label: 'Work', color: 'bg-amber-600' },
  { id: 'hearth', label: 'Hearth / Social', color: 'bg-emerald-600' },
  { id: 'sleep', label: 'Sleep', color: 'bg-indigo-600' },
  { id: 'free', label: 'Free Time', color: 'bg-stone-600' },
];

export function ScheduleModal({ state, onUpdateSchedule, onClose }: ScheduleModalProps) {
  const [brush, setBrush] = useState<ScheduleActivity>('work');
  const activeVillagers = state.villagers.filter((v) => v.alive && !v.exiled);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-stone-900 border border-stone-700 rounded-xl shadow-2xl max-w-4xl w-full overflow-hidden text-xs">
        <div className="px-4 py-3 border-b border-stone-800 flex items-center justify-between bg-stone-950/60">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            <h2 className="font-bold text-stone-100 text-sm">24-Hour Villager Schedule Grid</h2>
          </div>
          <button onClick={onClose} className="text-stone-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Brush selector */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <span className="text-stone-400">Paint Brush:</span>
              {ACTIVITIES.map((a) => (
                <button
                  key={a.id}
                  onClick={() => setBrush(a.id)}
                  className={`px-2.5 py-1 rounded font-semibold text-white flex items-center gap-1.5 border ${
                    brush === a.id ? 'border-white scale-105' : 'border-transparent opacity-75'
                  } ${a.color}`}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-stone-400">Current Hour: {state.hour}:00</span>
          </div>

          {/* Grid */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="text-left p-1.5 text-stone-400 w-28">Villager</th>
                  {Array.from({ length: 24 }, (_, h) => (
                    <th
                      key={h}
                      onClick={() => onUpdateSchedule('all', h, brush)}
                      className={`p-1 text-[10px] font-mono cursor-pointer hover:text-amber-300 ${
                        state.hour === h ? 'text-amber-400 font-bold' : 'text-stone-500'
                      }`}
                      title={`Click to set hour ${h}:00 for ALL villagers`}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {activeVillagers.map((v) => (
                  <tr key={v.id} className="border-t border-stone-800/70">
                    <td className="p-1.5 font-medium text-stone-200 truncate">{v.name}</td>
                    {v.schedule.map((act, h) => {
                      const col = ACTIVITIES.find((a) => a.id === act)?.color ?? 'bg-stone-700';
                      return (
                        <td key={h} className="p-0.5">
                          <button
                            onClick={() => onUpdateSchedule(v.id, h, brush)}
                            className={`w-full h-5 rounded-sm ${col} hover:opacity-90 ${
                              state.hour === h ? 'ring-1 ring-white' : ''
                            }`}
                            title={`${v.name} @ ${h}:00 — ${act}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
