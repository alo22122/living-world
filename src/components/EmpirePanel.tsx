import { useState } from 'react';
import { Castle, Crown, Eye, Flag, Plus, Shield, Swords } from 'lucide-react';
import { PlotType, TownMandate, WorldState } from '../types/world';

interface EmpirePanelProps {
  state: WorldState;
  onFoundVassal: (name: string, governorId: string) => void;
  onUpdateVassal: (id: string, mandate: TownMandate, tribute: number) => void;
  onRaiseArmy: (name: string) => void;
  onMarchArmy: (armyId: string, targetId: string) => void;
  onResolveSiege: (armyId: string, mode: 'auto' | 'live') => void;
  onVictoryChoice: (choice: 'execute_replace' | 'force_tribute' | 'annex') => void;
  onStartPlot: (type: PlotType, targetId: string) => void;
}

export function EmpirePanel({
  state,
  onFoundVassal,
  onUpdateVassal,
  onRaiseArmy,
  onMarchArmy,
  onResolveSiege,
  onVictoryChoice,
  onStartPlot,
}: EmpirePanelProps) {
  const [vassalName, setVassalName] = useState('Newmarch');
  const [govId, setGovId] = useState(state.villagers[0]?.id ?? '');
  const [armyName, setArmyName] = useState('1st Iron Levy');

  const activeVillagers = state.villagers.filter((v) => v.alive && !v.exiled);
  const pendingTarget = state.settlements.find((s) => s.id === state.pendingVictorySettlementId);

  return (
    <div className="w-88 bg-stone-900 border-l border-stone-800 flex flex-col h-full text-xs overflow-y-auto p-3 space-y-4 shrink-0">
      {/* Realm Header */}
      <div className="bg-stone-950/70 border border-amber-800/50 rounded-lg p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-amber-300 font-bold text-sm">
            <Crown className="w-4 h-4" />
            <span className="capitalize">{state.realmTier} of {state.villageName}</span>
          </div>
          <span className="text-[11px] font-mono text-amber-200">{state.resources.gold}g</span>
        </div>
        <div className="text-[11px] text-stone-400 mt-1">
          Crown Authority: <strong className="text-stone-200">{state.crownAuthority}%</strong> · Vassals:{' '}
          <strong className="text-emerald-400">{state.settlements.filter((s) => s.kind === 'vassal').length}</strong>
        </div>
      </div>

      {/* Pending Victory Choice */}
      {pendingTarget && (
        <div className="bg-rose-950/50 border border-rose-500 rounded-lg p-3 space-y-2">
          <div className="font-bold text-rose-200">Victory at {pendingTarget.name}!</div>
          <p className="text-[11px] text-stone-300">Choose the fate of {pendingTarget.name}:</p>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => onVictoryChoice('execute_replace')}
              className="py-1.5 px-2 rounded bg-rose-700 hover:bg-rose-600 text-white font-medium"
            >
              Execute Rebel & Appoint Loyal Warden
            </button>
            <button
              onClick={() => onVictoryChoice('force_tribute')}
              className="py-1.5 px-2 rounded bg-amber-700 hover:bg-amber-600 text-white font-medium"
            >
              Force Vassalage + 40g Reparations
            </button>
            <button
              onClick={() => onVictoryChoice('annex')}
              className="py-1.5 px-2 rounded bg-stone-700 hover:bg-stone-600 text-white font-medium"
            >
              Annex Directly (+60g, +25W)
            </button>
          </div>
        </div>
      )}

      {/* Found Daughter / Vassal Town */}
      <div className="bg-stone-950/60 border border-stone-800 rounded-lg p-2.5 space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
          <Castle className="w-3.5 h-3.5 text-emerald-400" /> Found Vassal Town (20W · 30g)
        </div>
        <input
          value={vassalName}
          onChange={(e) => setVassalName(e.target.value)}
          placeholder="Town Name"
          className="w-full bg-stone-900 border border-stone-700 rounded px-2 py-1 text-stone-100"
        />
        <div className="flex gap-1.5">
          <select
            value={govId}
            onChange={(e) => setGovId(e.target.value)}
            className="flex-1 bg-stone-900 border border-stone-700 rounded px-2 py-1 text-stone-200"
          >
            {activeVillagers.map((v) => (
              <option key={v.id} value={v.id}>
                Gov: {v.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => onFoundVassal(vassalName, govId)}
            className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Found
          </button>
        </div>
      </div>

      {/* Armies & Levies */}
      <div className="bg-stone-950/60 border border-stone-800 rounded-lg p-2.5 space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
          <Swords className="w-3.5 h-3.5 text-amber-400" /> Armies & Levies (25g · 2 Weapons)
        </div>
        <div className="flex gap-1.5">
          <input
            value={armyName}
            onChange={(e) => setArmyName(e.target.value)}
            className="flex-1 bg-stone-900 border border-stone-700 rounded px-2 py-1 text-stone-100"
          />
          <button
            onClick={() => onRaiseArmy(armyName)}
            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold"
          >
            Raise
          </button>
        </div>

        {state.armies.map((a) => (
          <div key={a.id} className="p-2 rounded bg-stone-900 border border-stone-800 space-y-1.5">
            <div className="flex justify-between font-semibold text-stone-200">
              <span>{a.name}</span>
              <span className="text-amber-300">{a.soldiers} troops · Str {a.strength}</span>
            </div>
            {a.status === 'garrisoned' && (
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) onMarchArmy(a.id, e.target.value);
                }}
                className="w-full bg-stone-950 border border-stone-700 rounded px-2 py-1 text-stone-300"
              >
                <option value="">March to target...</option>
                {state.settlements
                  .filter((s) => s.kind !== 'capital')
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      Attack {s.name} ({s.kind})
                    </option>
                  ))}
              </select>
            )}
            {a.status === 'marching' && <div className="text-[10px] text-amber-400">Marching across the realm...</div>}
            {a.status === 'besieging' && (
              <div className="flex gap-1.5">
                <button
                  onClick={() => onResolveSiege(a.id, 'auto')}
                  className="flex-1 py-1 rounded bg-rose-700 hover:bg-rose-600 text-white font-semibold"
                >
                  Auto-Resolve Siege
                </button>
                <button
                  onClick={() => onResolveSiege(a.id, 'live')}
                  className="flex-1 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white font-semibold"
                >
                  Live Skirmish
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Vassals, Rebels & AI Realms */}
      <div className="space-y-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1">
          <Flag className="w-3.5 h-3.5 text-sky-400" /> Territories & Realms
        </div>
        {state.settlements
          .filter((s) => s.kind !== 'capital')
          .map((s) => (
            <div key={s.id} className="p-2.5 rounded bg-stone-950/70 border border-stone-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-stone-100">{s.name}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-bold ${
                    s.kind === 'vassal'
                      ? 'bg-emerald-950 text-emerald-300'
                      : s.kind === 'rebel'
                        ? 'bg-rose-950 text-rose-300'
                        : 'bg-sky-950 text-sky-300'
                  }`}
                >
                  {s.kind.replace('_', ' ')}
                </span>
              </div>
              <div className="text-[11px] text-stone-400 flex justify-between">
                <span>Lord: {s.governorName}</span>
                <span>Pop {s.population} · Def {s.defense}</span>
              </div>

              {s.kind === 'vassal' && (
                <div className="space-y-1.5 pt-1 border-t border-stone-800">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-stone-400">Loyalty: {Math.round(s.loyalty)}%</span>
                    <span className="text-amber-300">Tribute: {s.tributeRate}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    value={s.tributeRate}
                    onChange={(e) => onUpdateVassal(s.id, s.mandate, Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                  <select
                    value={s.mandate}
                    onChange={(e) => onUpdateVassal(s.id, e.target.value as TownMandate, s.tributeRate)}
                    className="w-full bg-stone-900 border border-stone-700 rounded px-2 py-1 text-stone-200"
                  >
                    <option value="balanced">Mandate: Balanced</option>
                    <option value="food_basket">Mandate: Food Basket</option>
                    <option value="timber_stone">Mandate: Timber & Stone</option>
                    <option value="fortress">Mandate: Fortress</option>
                    <option value="trade_hub">Mandate: Trade Hub</option>
                  </select>
                </div>
              )}

              {/* CK-Style Intrigue Plots */}
              <div className="flex flex-wrap gap-1 pt-1">
                <button
                  onClick={() => onStartPlot('bribe_vassal', s.id)}
                  className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-[10px] text-amber-200"
                  title="20g: Increase Loyalty & Relation"
                >
                  Bribe (20g)
                </button>
                <button
                  onClick={() => onStartPlot('political_marriage', s.id)}
                  className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-[10px] text-pink-200"
                  title="20g: Seal Alliance & Trade Pact"
                >
                  Marriage (20g)
                </button>
                <button
                  onClick={() => onStartPlot('assassinate', s.id)}
                  className="px-2 py-0.5 rounded bg-stone-800 hover:bg-rose-900 text-[10px] text-rose-300"
                  title="20g: Plot against Lord"
                >
                  Assassinate (20g)
                </button>
              </div>
            </div>
          ))}
      </div>

      {/* Active Plots */}
      {state.plots.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1">
            <Eye className="w-3.5 h-3.5" /> Active Plots
          </div>
          {state.plots.map((p) => (
            <div key={p.id} className="p-2 rounded bg-purple-950/30 border border-purple-800/50 text-[11px]">
              <div className="flex justify-between">
                <span className="capitalize text-purple-200">{p.type.replace('_', ' ')}</span>
                <span>{p.progress}%</span>
              </div>
              <div className="text-[10px] text-stone-400">Target: {p.targetName}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
