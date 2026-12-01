import {
  CloudRain,
  CloudSnow,
  Crown,
  Film,
  Flame,
  Hammer,
  Leaf,
  Pause,
  Play,
  FastForward,
  RotateCcw,
  Sparkles,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  TreePine,
  Wheat,
  Wrench,
  Mountain,
} from 'lucide-react';
import { WorldState } from '../types/world';

interface TopBarProps {
  state: WorldState;
  speed: 0 | 1 | 2 | 4;
  setSpeed: (s: 0 | 1 | 2 | 4) => void;
  sandboxMode: boolean;
  setSandboxMode: (v: boolean) => void;
  onOpenReplay: () => void;
  onNewWorld: () => void;
}

export function TopBar({
  state,
  speed,
  setSpeed,
  sandboxMode,
  setSandboxMode,
  onOpenReplay,
  onNewWorld,
}: TopBarProps) {
  const elder = state.villagers.find((v) => v.id === state.elderId);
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
    <header className="h-12 bg-stone-900 border-b border-stone-800 px-3 flex items-center justify-between gap-3 text-xs shrink-0">
      {/* Left: Village & Time */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-amber-400" />
          <span className="font-bold text-stone-100 text-sm tracking-tight">{state.villageName}</span>
        </div>

        <div className="h-4 w-px bg-stone-800" />

        <div className="flex items-center gap-1.5 text-stone-300 bg-stone-800/70 px-2 py-1 rounded">
          <TimeIcon className="w-3.5 h-3.5 text-amber-300" />
          <span className="font-semibold">Day {state.day}</span>
          <span className="text-stone-400 capitalize">· {state.timeOfDay}</span>
        </div>

        <div className="flex items-center gap-1.5 text-stone-300 bg-stone-800/70 px-2 py-1 rounded">
          <WeatherIcon className="w-3.5 h-3.5 text-sky-300" />
          <span className="capitalize">{state.weather.replace('_', ' ')}</span>
        </div>

        <div className="hidden lg:flex items-center gap-1.5 text-stone-300 bg-stone-800/70 px-2 py-1 rounded" title="Ecology Health">
          <Leaf className="w-3.5 h-3.5 text-emerald-400" />
          <span>Eco {Math.round(state.ecologyHealth)}%</span>
        </div>

        {elder && (
          <div className="hidden xl:flex items-center gap-1 text-amber-300 bg-amber-950/50 border border-amber-800/50 px-2 py-1 rounded">
            <Crown className="w-3.5 h-3.5" />
            <span>Elder {elder.name}</span>
          </div>
        )}
      </div>

      {/* Center: Resources */}
      <div className="flex items-center gap-2.5 bg-stone-950/70 border border-stone-800 px-3 py-1 rounded-md">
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
        <div className="flex items-center gap-1 text-sky-300" title="Tools">
          <Wrench className="w-3.5 h-3.5" />
          <span className="font-mono font-semibold">{state.resources.tools}</span>
        </div>
        <div className="h-3.5 w-px bg-stone-800" />
        <div className="flex items-center gap-1 text-stone-300" title="Active Villagers">
          <Hammer className="w-3.5 h-3.5 text-stone-400" />
          <span className="font-mono font-semibold">{aliveCount}/10</span>
        </div>
      </div>

      {/* Right: Speed, Mode, Replay, Reset */}
      <div className="flex items-center gap-2">
        <div className="flex items-center bg-stone-800 rounded p-0.5">
          <button
            onClick={() => setSpeed(0)}
            className={`px-2 py-1 rounded ${speed === 0 ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'}`}
            title="Pause"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setSpeed(1)}
            className={`px-2 py-1 rounded font-mono ${speed === 1 ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'}`}
          >
            <Play className="w-3.5 h-3.5 inline" /> 1x
          </button>
          <button
            onClick={() => setSpeed(2)}
            className={`px-2 py-1 rounded font-mono ${speed === 2 ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'}`}
          >
            2x
          </button>
          <button
            onClick={() => setSpeed(4)}
            className={`px-2 py-1 rounded font-mono ${speed === 4 ? 'bg-amber-600 text-white' : 'text-stone-400 hover:text-white'}`}
          >
            <FastForward className="w-3.5 h-3.5 inline" /> 4x
          </button>
        </div>

        <button
          onClick={() => setSandboxMode(!sandboxMode)}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded font-medium border transition ${
            sandboxMode
              ? 'bg-purple-900/60 border-purple-500 text-purple-200'
              : 'bg-stone-800 border-stone-700 text-stone-300 hover:bg-stone-700'
          }`}
          title="Toggle Sandbox God Powers"
        >
          <Sparkles className="w-3.5 h-3.5" />
          {sandboxMode ? 'Sandbox' : 'Standard'}
        </button>

        <button
          onClick={onOpenReplay}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded font-semibold bg-amber-600 hover:bg-amber-500 text-white transition"
        >
          <Film className="w-3.5 h-3.5" />
          Replay ({state.replayFrames.length})
        </button>

        <button
          onClick={onNewWorld}
          className="p-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-300"
          title="Generate New World"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
