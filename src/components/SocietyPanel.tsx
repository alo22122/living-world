import { useState } from 'react';
import { BookOpen, Crown, Scale, Users, MessageCircle } from 'lucide-react';
import { JobType, LawType, WorldState } from '../types/world';
import { LAW_CATALOG } from '../engine/simulation';

interface SocietyPanelProps {
  state: WorldState;
  selectedVillagerId: string | null;
  onSelectVillager: (id: string) => void;
  onAssignJob: (id: string, job: JobType) => void;
  onToggleLaw: (law: LawType) => void;
}

export function SocietyPanel({
  state,
  selectedVillagerId,
  onSelectVillager,
  onAssignJob,
  onToggleLaw,
}: SocietyPanelProps) {
  const [tab, setTab] = useState<'chronicle' | 'politics' | 'villagers'>('chronicle');
  const elder = state.villagers.find((v) => v.id === state.elderId);

  return (
    <aside className="w-80 bg-stone-900 border-l border-stone-800 flex flex-col h-full text-xs shrink-0">
      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-stone-800 bg-stone-950/50">
        <button
          onClick={() => setTab('chronicle')}
          className={`py-2.5 flex items-center justify-center gap-1 font-medium border-b-2 transition ${
            tab === 'chronicle'
              ? 'border-amber-500 text-amber-300'
              : 'border-transparent text-stone-400 hover:text-stone-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" /> Chronicle
        </button>
        <button
          onClick={() => setTab('politics')}
          className={`py-2.5 flex items-center justify-center gap-1 font-medium border-b-2 transition ${
            tab === 'politics'
              ? 'border-amber-500 text-amber-300'
              : 'border-transparent text-stone-400 hover:text-stone-200'
          }`}
        >
          <Scale className="w-3.5 h-3.5" /> Society
        </button>
        <button
          onClick={() => setTab('villagers')}
          className={`py-2.5 flex items-center justify-center gap-1 font-medium border-b-2 transition ${
            tab === 'villagers'
              ? 'border-amber-500 text-amber-300'
              : 'border-transparent text-stone-400 hover:text-stone-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" /> People
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'chronicle' && (
          <div className="space-y-2">
            {state.chronicle.map((c) => {
              const badgeColor =
                c.type === 'tragedy'
                  ? 'text-rose-400 border-rose-800/60 bg-rose-950/30'
                  : c.type === 'law' || c.type === 'politics'
                    ? 'text-purple-300 border-purple-800/60 bg-purple-950/30'
                    : c.type === 'milestone'
                      ? 'text-amber-300 border-amber-800/60 bg-amber-950/30'
                      : 'text-stone-300 border-stone-800 bg-stone-950/50';
              return (
                <div key={c.id} className={`p-2.5 rounded border ${badgeColor}`}>
                  <div className="flex justify-between items-center text-[10px] opacity-80 mb-0.5">
                    <span className="uppercase font-bold">{c.type}</span>
                    <span>
                      Day {c.day} · {c.timeOfDay}
                    </span>
                  </div>
                  <div className="font-semibold text-stone-100">{c.title}</div>
                  <p className="text-[11px] text-stone-300 mt-0.5 leading-relaxed">{c.text}</p>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'politics' && (
          <div className="space-y-4">
            {/* Elder */}
            <div className="bg-stone-950/60 border border-stone-800 rounded p-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500 mb-1">
                Village Leadership
              </div>
              {elder ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
                    <Crown className="w-4 h-4" />
                    <span>Elder {elder.name}</span>
                  </div>
                  <span className="text-[10px] text-stone-400">Prestige {elder.prestige}</span>
                </div>
              ) : (
                <p className="text-stone-500">No elder recognized yet.</p>
              )}
            </div>

            {/* Cliques */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                Cliques & Factions
              </div>
              {state.cliques.length === 0 ? (
                <p className="text-stone-500 text-[11px]">Cliques form after Day 1 dawn.</p>
              ) : (
                state.cliques.map((clq) => (
                  <div key={clq.id} className="bg-stone-950/60 border border-stone-800 rounded p-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold" style={{ color: clq.color }}>
                        {clq.name}
                      </span>
                      <span className="text-[10px] text-stone-400">{clq.dominantAxis}</span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {clq.memberIds.map((id) => {
                        const m = state.villagers.find((v) => v.id === id);
                        if (!m) return null;
                        return (
                          <button
                            key={id}
                            onClick={() => onSelectVillager(id)}
                            className="px-1.5 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-[10px] text-stone-200"
                          >
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Laws & Taboos */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                Village Laws & Taboos
              </div>
              {(Object.keys(LAW_CATALOG) as LawType[]).map((lawType) => {
                const info = LAW_CATALOG[lawType];
                const active = state.laws.some((l) => l.type === lawType && l.active);
                return (
                  <div
                    key={lawType}
                    className={`p-2 rounded border ${
                      active ? 'bg-amber-950/30 border-amber-700/60' : 'bg-stone-950/50 border-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-200">{info.title}</span>
                      <button
                        onClick={() => onToggleLaw(lawType)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          active
                            ? 'bg-amber-600 text-white hover:bg-amber-500'
                            : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                        }`}
                      >
                        {active ? 'Repeal' : 'Enact'}
                      </button>
                    </div>
                    <p className="text-[10px] text-stone-400 mt-1">{info.description}</p>
                  </div>
                );
              })}
            </div>

            {/* Rumor Mill */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1">
                <MessageCircle className="w-3 h-3" /> Rumor Mill ({state.rumors.length})
              </div>
              {state.rumors.slice(0, 6).map((r) => (
                <div key={r.id} className="bg-stone-950/60 border border-stone-800 rounded p-2 text-[11px]">
                  <p className="text-stone-200">{r.text}</p>
                  <div className="text-[10px] text-stone-500 mt-1 flex justify-between">
                    <span>Known by {r.knownBy.length}/10</span>
                    <span>{r.mutationCount > 0 ? `Mutated ×${r.mutationCount}` : 'Original'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'villagers' && (
          <div className="space-y-1.5">
            {state.villagers.map((v) => {
              const selected = selectedVillagerId === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => onSelectVillager(v.id)}
                  className={`p-2 rounded border cursor-pointer transition ${
                    selected
                      ? 'bg-amber-950/30 border-amber-500'
                      : 'bg-stone-950/60 border-stone-800 hover:bg-stone-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm inline-block"
                        style={{ backgroundColor: v.appearance.tunicColor }}
                      />
                      <span className="font-semibold text-stone-100">{v.name}</span>
                      {!v.alive && <span className="text-[10px] text-rose-400">(Dead)</span>}
                      {v.exiled && <span className="text-[10px] text-amber-400">(Exiled)</span>}
                    </div>
                    <span className="text-[10px] text-stone-400">{v.reputation}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1.5 gap-2" onClick={(e) => e.stopPropagation()}>
                    <span className="text-[10px] text-stone-400 truncate">{v.currentAction}</span>
                    <select
                      value={v.job}
                      onChange={(e) => onAssignJob(v.id, e.target.value as JobType)}
                      className="bg-stone-800 border border-stone-700 rounded px-1.5 py-0.5 text-[10px] text-stone-200"
                    >
                      <option value="forager">Forager</option>
                      <option value="woodcutter">Woodcutter</option>
                      <option value="builder">Builder</option>
                      <option value="hunter">Hunter</option>
                      <option value="healer">Healer</option>
                      <option value="soldier">Soldier</option>
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
