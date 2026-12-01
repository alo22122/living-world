import {
  Clock,
  CloudRain,
  CloudSnow,
  Coins,
  Crown,
  Film,
  Flame,
  Globe,
  MapPin,
  Moon,
  Mountain,
  Pause,
  Play,
  FastForward,
  PlusCircle,
  Save,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  TreePine,
  Volume2,
  VolumeX,
  Wheat,
  Wrench,
} from 'lucide-react';
import { WorldState } from '../types/world';

interface TopBarProps {
  state: WorldState;
  viewMode: 'settlement' | 'empire';
  setViewMode: (m: 'settlement' | 'empire') => void;
  speed: 0 | 1 | 2 | 4;
  setSpeed: (s: 0 | 1 | 2 | 4) => void;
  sandboxMode: boolean;
  setSandboxMode: (v: boolean) => void;
  muted: boolean;
  onToggleMute: () => void;
  onOpenSchedule: () => void;
  onOpenSaves: () => void;
  onOpenReplay: () => void;
  onOpenNewWorld: () => void;
}

export function TopBar({
  state,
  viewMode,
  setViewMode,
  speed,
  setSpeed,
  sandboxMode,
  setSandboxMode,
  muted,
  onToggleMute,
  onOpenSchedule,
  onOpenSaves,
  onOpenReplay,
  onOpenNewWorld,
}: TopBarProps) {
  const aliveCount = state.villagers.filter((v) => v.alive && !v.exiled).length;

  const TimeIcon =
    state.timeOfDay === 'dawn'
      ? Sunrise
      : state.timeOfDay === 'day'
        ? Sun
        : state.timeOfDay === 'dusk'
          ? Sunset
          : Moon;

  const WeatherIcon =
    state.weather === 'cold_snap'
      ? CloudSnow
      : state.weather === 'rain' || state.weather === 'storm'
        ? CloudRain
        : Sun;

  return (
    <header className="h-12 bg-stone-900 border-b border-stone-800 px-3 flex items-center justify-between gap-2 text-xs shrink-0 overflow-x-auto">
      {/* Left: View Toggle + Realm + Time */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center bg-stone-800 rounded p-0.5">
          <button
            onClick={() => setViewMode('settlement')}
            className={`px-2 py-1 rounded flex items-center gap-1 font-semibold ${
              viewMode === 'settlement' ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" /> Town
          </button>
          <button
            onClick={() => setViewMode('empire')}
            className={`px-2 py-1 rounded flex items-center gap-1 font-semibold ${
              viewMode === 'empire' ? 'bg-emerald-600 text-white' : 'text-stone-400 hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" /> Empire
          </button>
        </div>

        <div className="flex items-center gap-1.5 text-amber-300 font-bold">
          <Crown className="w-3.5 h-3.5" />
          <span>{state.villageName}</span>
          <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-800/60">
            {state.realmTier}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-stone-300 bg-stone-800/70 px-2 py-1 rounded">
          <TimeIcon className="w-3.5 h-3.5 text-amber-300" />
          <span className="font-semibold">
            Yr {state.year} · {state.season} D{state.day}
          </span>
          <span className="text-stone-400 font-mono">{String(state.hour).padStart(2, '0')}:00</span>
        </div>

        <div className="hidden xl:flex items-center gap-1 text-stone-300 bg-stone-800/70 px-2 py-1 rounded">
          <WeatherIcon className="w-3.5 h-3.5 text-sky-300" />
          <span className="capitalize">{state.weather.replace('_', ' ')}</span>
        </div>
      </div>

      {/* Center: Resources */}
      <div className="flex items-center gap-2.5 bg-stone-950/70 border border-stone-800 px-2.5 py-1 rounded-md shrink-0">
        <div className="flex items-center gap-1 text-amber-300" title="Food">
          <Wheat className="w-3.5 h-3.5" />
          <span className="font-mono font-semibold">{state.resources.food}</span>
        </div>
        <div className="flex items-center gap-1 text-emerald-400" title="Wood">
          <TreePine className="w-3.5 h-3.5" />
          <span className="font-mono font-semibold">{state.resources.wood}</span>
        </div>
        <div className="flex items-center gap-1 text-stone-300" title="Stone">
          <Mountain className="w-3.5 h-3.5" />
          <span className="font-mono font-semibold">{state.resources.stone}</span>
        </div>
        <div className="flex items-center gap-1 text-yellow-400" title="Gold Treasury">
          <Coins className="w-3.5 h-3.5" />
          <span className="font-mono font-semibold">{state.resources.gold}g</span>
        </div>
        <div className="flex items-center gap-1 text-sky-300" title="Tools & Weapons">
          <Wrench className="w-3.5 h-3.5" />
          <span className="font-mono font-semibold">{state.resources.tools}</span>
          <Swords className="w-3.5 h-3.5 ml-1 text-rose-300" />
          <span className="font-mono font-semibold">{state.resources.weapons}</span>
        </div>
        <div className="flex items-center gap-1 text-stone-300" title="Population">
          <Flame className="w-3.5 h-3.5 text-orange-400" />
          <span className="font-mono font-semibold">{aliveCount}</span>
        </div>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex items-center bg-stone-800 rounded p-0.5">
          <button
            onClick={() => setSpeed(0)}
            className={`px-1.5 py-1 rounded ${speed === 0 ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'}`}
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setSpeed(1)}
            className={`px-1.5 py-1 rounded font-mono ${speed === 1 ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'}`}
          >
            <Play className="w-3 h-3 inline" />1x
          </button>
          <button
            onClick={() => setSpeed(2)}
            className={`px-1.5 py-1 rounded font-mono ${speed === 2 ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'}`}
          >
            2x
          </button>
          <button
            onClick={() => setSpeed(4)}
            className={`px-1.5 py-1 rounded font-mono ${speed === 4 ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'}`}
          >
            <FastForward className="w-3 h-3 inline" />4x
          </button>
        </div>

        <button
          onClick={onOpenSchedule}
          className="px-2 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1"
          title="24-Hour Schedule Grid"
        >
          <Clock className="w-3.5 h-3.5 text-amber-300" />
          <span className="hidden lg:inline">Schedule</span>
        </button>

        <button
          onClick={onOpenSaves}
          className="px-2 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1"
          title="Save & Load"
        >
          <Save className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden lg:inline">Saves</span>
        </button>

        <button
          onClick={onOpenReplay}
          className="px-2 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold flex items-center gap-1"
        >
          <Film className="w-3.5 h-3.5" />
          <span>Chronicle</span>
        </button>

        <button
          onClick={() => setSandboxMode(!sandboxMode)}
          className={`p-1.5 rounded border ${
            sandboxMode ? 'bg-purple-900/60 border-purple-500 text-purple-200' : 'bg-stone-800 border-stone-700 text-stone-400'
          }`}
          title="Toggle Sandbox Powers"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={onToggleMute}
          className="p-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-300"
          title={muted ? 'Unmute Sound' : 'Mute Sound'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        <button
          onClick={onOpenNewWorld}
          className="p-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-300"
          title="New World / Seed"
        >
          <PlusCircle className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
