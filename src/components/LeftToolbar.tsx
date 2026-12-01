import {
  Axe,
  Beer,
  CloudSnow,
  Dog,
  Flame,
  HeartPulse,
  Home,
  MessageSquareWarning,
  MousePointer,
  Package,
  Pickaxe,
  Shield,
  Sparkles,
  Sprout,
  TowerControl,
  Warehouse,
  Wheat,
  Wrench,
  Waves,
} from 'lucide-react';
import { DesignationType, StructureType } from '../types/world';
import { STRUCTURE_COSTS } from '../engine/simulation';

export type ActiveTool = 'select' | DesignationType | StructureType;

interface LeftToolbarProps {
  activeTool: ActiveTool;
  setActiveTool: (t: ActiveTool) => void;
  sandboxMode: boolean;
  onSandboxEvent: (e: 'wolf_pack' | 'cold_snap' | 'harvest_blessing' | 'rumor_storm') => void;
}

export function LeftToolbar({
  activeTool,
  setActiveTool,
  sandboxMode,
  onSandboxEvent,
}: LeftToolbarProps) {
  const designations: { id: ActiveTool; label: string; icon: typeof MousePointer }[] = [
    { id: 'select', label: 'Inspect', icon: MousePointer },
    { id: 'chop', label: 'Chop', icon: Axe },
    { id: 'forage', label: 'Forage', icon: Sprout },
    { id: 'farm', label: 'Farm', icon: Wheat },
    { id: 'mine', label: 'Quarry', icon: Pickaxe },
  ];

  const structures: { id: StructureType; icon: typeof Home }[] = [
    { id: 'campfire', icon: Flame },
    { id: 'stockpile', icon: Package },
    { id: 'hut', icon: Home },
    { id: 'granary', icon: Warehouse },
    { id: 'workshop', icon: Wrench },
    { id: 'infirmary', icon: HeartPulse },
    { id: 'shrine', icon: Sparkles },
    { id: 'bridge', icon: Waves },
    { id: 'palisade', icon: Shield },
    { id: 'stone_house', icon: Home },
    { id: 'watchtower', icon: TowerControl },
    { id: 'tavern', icon: Beer },
  ];

  return (
    <aside className="w-48 bg-stone-900 border-r border-stone-800 p-2.5 flex flex-col gap-3 text-xs overflow-y-auto shrink-0">
      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1.5 px-1">
          Orders (Drag Box)
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {designations.map((d) => {
            const Icon = d.icon;
            const active = activeTool === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setActiveTool(d.id)}
                className={`flex flex-col items-center justify-center gap-1 p-2 rounded border transition ${
                  active
                    ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                    : 'bg-stone-800/60 border-stone-800 text-stone-300 hover:bg-stone-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{d.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1.5 px-1">
          Build Structures
        </div>
        <div className="flex flex-col gap-1">
          {structures.map((s) => {
            const Icon = s.icon;
            const cost = STRUCTURE_COSTS[s.id];
            const active = activeTool === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setActiveTool(s.id)}
                className={`flex items-center justify-between p-1.5 rounded border text-left transition ${
                  active
                    ? 'bg-amber-600/20 border-amber-500 text-amber-200'
                    : 'bg-stone-800/60 border-stone-800 text-stone-300 hover:bg-stone-800'
                }`}
                title={cost.desc}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <Icon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="font-medium truncate">{cost.label}</span>
                </div>
                <span className="text-[10px] text-stone-400 font-mono shrink-0">
                  {cost.wood}W {cost.stone}S
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {sandboxMode && (
        <div className="border-t border-purple-900/50 pt-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400 mb-1.5 px-1 flex items-center gap-1">
            <Sparkles className="w-3 h-3" /> Sandbox Powers
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => onSandboxEvent('harvest_blessing')}
              className="flex items-center gap-2 p-2 rounded bg-purple-950/40 hover:bg-purple-900/50 border border-purple-800/50 text-purple-200"
            >
              <Sprout className="w-3.5 h-3.5 text-emerald-400" />
              <span>Bountiful Harvest</span>
            </button>
            <button
              onClick={() => onSandboxEvent('rumor_storm')}
              className="flex items-center gap-2 p-2 rounded bg-purple-950/40 hover:bg-purple-900/50 border border-purple-800/50 text-purple-200"
            >
              <MessageSquareWarning className="w-3.5 h-3.5 text-amber-400" />
              <span>Spark Rumor</span>
            </button>
            <button
              onClick={() => onSandboxEvent('cold_snap')}
              className="flex items-center gap-2 p-2 rounded bg-purple-950/40 hover:bg-purple-900/50 border border-purple-800/50 text-purple-200"
            >
              <CloudSnow className="w-3.5 h-3.5 text-sky-400" />
              <span>Cold Snap</span>
            </button>
            <button
              onClick={() => onSandboxEvent('wolf_pack')}
              className="flex items-center gap-2 p-2 rounded bg-purple-950/40 hover:bg-purple-900/50 border border-purple-800/50 text-purple-200"
            >
              <Dog className="w-3.5 h-3.5 text-rose-400" />
              <span>Wolf Pack</span>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
