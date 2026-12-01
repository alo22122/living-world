import { useState } from 'react';
import { Dices, Play, X } from 'lucide-react';
import { ScenarioId } from '../types/world';

interface NewWorldModalProps {
  onStart: (seed: string, scenario: ScenarioId) => void;
  onClose: () => void;
}

const SCENARIOS: { id: ScenarioId; title: string; desc: string }[] = [
  { id: 'wanderers', title: 'Wanderer Founders', desc: '4 balanced founders starting in Spring with modest supplies.' },
  { id: 'exiled_nobles', title: 'Exiled Nobles', desc: 'Ambitious, high-prestige founders starting with 120 Gold.' },
  { id: 'harsh_frost', title: 'Harsh Frost', desc: 'Begin in dead Winter during a Cold Snap. Warmth & food are critical.' },
  { id: 'blood_feud', title: 'Blood-Feud Founders', desc: 'Two founders begin in a bitter Blood Feud (-65 Trust).' },
];

export function NewWorldModal({ onStart, onClose }: NewWorldModalProps) {
  const [seed, setSeed] = useState(`OAK-${Math.floor(1000 + Math.random() * 9000)}`);
  const [scenario, setScenario] = useState<ScenarioId>('wanderers');

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-stone-900 border border-stone-700 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="px-4 py-3 border-b border-stone-800 flex items-center justify-between bg-stone-950/60">
          <h2 className="font-bold text-stone-100 text-sm">Create New Living World</h2>
          <button onClick={onClose} className="text-stone-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-4 text-xs">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block mb-1">
              Shareable World Seed
            </label>
            <div className="flex gap-2">
              <input
                value={seed}
                onChange={(e) => setSeed(e.target.value.toUpperCase())}
                className="flex-1 bg-stone-950 border border-stone-700 rounded px-3 py-1.5 text-amber-300 font-mono"
              />
              <button
                onClick={() => setSeed(`OAK-${Math.floor(1000 + Math.random() * 9000)}`)}
                className="px-2.5 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 flex items-center gap-1"
              >
                <Dices className="w-3.5 h-3.5" /> Random
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
              Starting Scenario (4 Founders)
            </label>
            {SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                onClick={() => setScenario(sc.id)}
                className={`w-full text-left p-2.5 rounded border transition ${
                  scenario === sc.id
                    ? 'bg-amber-950/40 border-amber-500 text-amber-200'
                    : 'bg-stone-950/60 border-stone-800 text-stone-300 hover:bg-stone-800'
                }`}
              >
                <div className="font-semibold">{sc.title}</div>
                <div className="text-[11px] text-stone-400 mt-0.5">{sc.desc}</div>
              </button>
            ))}
          </div>

          <button
            onClick={() => onStart(seed, scenario)}
            className="w-full py-2 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold flex items-center justify-center gap-1.5"
          >
            <Play className="w-4 h-4" /> Found New Realm
          </button>
        </div>
      </div>
    </div>
  );
}
