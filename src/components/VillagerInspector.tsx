import { Crown, Gem, Heart, ShieldAlert, Sparkles, X } from 'lucide-react';
import { JobType, Villager, WorldState } from '../types/world';

interface VillagerInspectorProps {
  villager: Villager;
  state: WorldState;
  onAssignJob: (id: string, job: JobType) => void;
  onSelectVillager: (id: string) => void;
  onClose: () => void;
}

const JOBS: { id: JobType; label: string }[] = [
  { id: 'forager', label: 'Forager / Farmer' },
  { id: 'woodcutter', label: 'Woodcutter' },
  { id: 'builder', label: 'Builder' },
  { id: 'hunter', label: 'Hunter' },
  { id: 'healer', label: 'Healer / Herbalist' },
  { id: 'soldier', label: 'Soldier / Guard' },
];

function WorldviewBar({ left, right, value }: { left: string; right: string; value: number }) {
  const pct = ((value + 100) / 200) * 100;
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-[10px] text-stone-400">
        <span className={value < -20 ? 'text-amber-300 font-semibold' : ''}>{left}</span>
        <span className={value > 20 ? 'text-sky-300 font-semibold' : ''}>{right}</span>
      </div>
      <div className="h-1.5 bg-stone-800 rounded-full relative overflow-hidden">
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-stone-600" />
        <div
          className="absolute top-0 bottom-0 w-2 rounded-full bg-amber-400 -translate-x-1/2"
          style={{ left: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function NeedBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-stone-400 mb-0.5">
        <span>{label}</span>
        <span className="font-mono">{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 bg-stone-800 rounded-full overflow-hidden">
        <div className={`h-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

export function VillagerInspector({
  villager,
  state,
  onAssignJob,
  onSelectVillager,
  onClose,
}: VillagerInspectorProps) {
  const isElder = state.elderId === villager.id;
  const clique = state.cliques.find((c) => c.id === villager.cliqueId);
  const ownedKeepsake = state.keepsakes.find((k) => k.id === villager.keepsakeId);
  const heldKeepsakes = state.keepsakes.filter((k) => k.holderId === villager.id);
  const holderName =
    ownedKeepsake && ownedKeepsake.holderId !== villager.id
      ? state.villagers.find((x) => x.id === ownedKeepsake.holderId)?.name
      : null;

  const relationships = Object.values(villager.relationships)
    .sort((a, b) => Math.abs(b.trust) - Math.abs(a.trust))
    .slice(0, 6);

  const knownRumors = state.rumors.filter((r) => villager.knownRumorIds.includes(r.id)).slice(0, 4);

  return (
    <div className="w-80 bg-stone-900 border-l border-stone-800 flex flex-col h-full text-xs overflow-hidden shrink-0">
      {/* Header */}
      <div className="p-3 border-b border-stone-800 flex items-start justify-between gap-2 bg-stone-950/50">
        <div>
          <div className="flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-sm inline-block border border-stone-700"
              style={{ backgroundColor: villager.appearance.tunicColor }}
            />
            <h2 className="font-bold text-sm text-stone-100">{villager.name}</h2>
            <span className="text-stone-500">· {villager.age}y</span>
            {isElder && (
              <span title="Village Elder">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
              </span>
            )}
          </div>
          <p className="text-[11px] text-amber-300/90 mt-0.5">{villager.currentAction}</p>
          <div className="flex flex-wrap gap-1 mt-1.5">
            <span className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-300 text-[10px]">
              Rep: <strong>{villager.reputation}</strong>
            </span>
            {clique && (
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-medium border"
                style={{ borderColor: clique.color, color: clique.color }}
              >
                {clique.name}
              </span>
            )}
            {villager.exiled && (
              <span className="px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-700 text-[10px]">
                Exiled
              </span>
            )}
          </div>
        </div>
        <button onClick={onClose} className="text-stone-400 hover:text-white p-1">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* Job */}
        <div>
          <label className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block mb-1">
            Assigned Role
          </label>
          <select
            value={villager.job}
            onChange={(e) => onAssignJob(villager.id, e.target.value as JobType)}
            className="w-full bg-stone-800 border border-stone-700 rounded px-2 py-1.5 text-stone-100 text-xs"
          >
            {JOBS.map((j) => (
              <option key={j.id} value={j.id}>
                {j.label} (Lv {Math.floor(villager.skills[j.id])})
              </option>
            ))}
          </select>
        </div>

        {/* Identity: Temperament, Fear, Dream, Keepsake */}
        <div className="bg-stone-950/60 border border-stone-800 rounded p-2.5 space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Identity</div>
          <div className="flex justify-between">
            <span className="text-stone-400">Temperament</span>
            <span className="text-stone-200 font-medium">{villager.temperament}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-400 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-rose-400" /> Fear
            </span>
            <span className="text-rose-300 capitalize">{villager.fear}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-400 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" /> Dream
            </span>
            <span className="text-amber-200 capitalize">
              {villager.dream.replace('_', ' ')} {villager.dreamFulfilled ? '✓' : ''}
            </span>
          </div>
          {ownedKeepsake && (
            <div className="pt-1 border-t border-stone-800/80">
              <div className="flex items-center gap-1 text-sky-300 font-medium">
                <Gem className="w-3 h-3" /> {ownedKeepsake.name}
              </div>
              <p className="text-[10px] text-stone-400">{ownedKeepsake.originStory}</p>
              {holderName && (
                <p className="text-[10px] text-rose-400 mt-0.5">Currently held by {holderName}!</p>
              )}
            </div>
          )}
          {heldKeepsakes.filter((k) => k.ownerId !== villager.id).length > 0 && (
            <div className="text-[10px] text-amber-400">
              Possesses stolen keepsake:{' '}
              {heldKeepsakes
                .filter((k) => k.ownerId !== villager.id)
                .map((k) => k.name)
                .join(', ')}
            </div>
          )}
        </div>

        {/* Worldview Compass */}
        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
            Worldview Compass
          </div>
          <WorldviewBar left="Tradition" right="Curiosity" value={villager.worldview.traditionVsCuriosity} />
          <WorldviewBar left="Generosity" right="Ambition" value={villager.worldview.generosityVsAmbition} />
          <WorldviewBar left="Harmony" right="Courage" value={villager.worldview.harmonyVsCourage} />
          <WorldviewBar left="Nature" right="Industry" value={villager.worldview.natureVsIndustry} />
        </div>

        {/* Needs */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Survival & Spirit</div>
          <NeedBar label="Health" value={villager.health} color="bg-rose-500" />
          <NeedBar label="Hunger" value={villager.hunger} color="bg-amber-500" />
          <NeedBar label="Energy" value={villager.energy} color="bg-sky-500" />
          <NeedBar label="Warmth" value={villager.warmth} color="bg-orange-500" />
          <NeedBar label="Spirit" value={villager.spirit} color="bg-emerald-500" />
        </div>

        {/* Relationships */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1">
            <Heart className="w-3 h-3 text-rose-400" /> Social Ties
          </div>
          {relationships.map((rel) => {
            const other = state.villagers.find((x) => x.id === rel.targetId);
            if (!other) return null;
            return (
              <button
                key={rel.targetId}
                onClick={() => onSelectVillager(other.id)}
                className="w-full text-left bg-stone-950/60 hover:bg-stone-800 border border-stone-800 rounded p-2 transition"
              >
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-stone-200">{other.name}</span>
                  <span
                    className={`text-[10px] font-mono ${
                      rel.trust >= 25 ? 'text-emerald-400' : rel.trust <= -20 ? 'text-rose-400' : 'text-stone-400'
                    }`}
                  >
                    Trust {rel.trust > 0 ? `+${rel.trust}` : rel.trust} · {rel.bondType.replace('_', ' ')}
                  </span>
                </div>
                {rel.memories[0] && (
                  <p className="text-[10px] text-stone-400 mt-0.5 truncate">{rel.memories[0].summary}</p>
                )}
              </button>
            );
          })}
        </div>

        {/* Known Rumors */}
        {knownRumors.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Known Rumors</div>
            {knownRumors.map((r) => (
              <div key={r.id} className="bg-stone-950/60 border border-stone-800 rounded p-2 text-[11px] text-stone-300">
                <span className="text-amber-400 font-semibold">Day {r.dayCreated}: </span>
                {r.text}
                {r.mutationCount > 0 && (
                  <span className="ml-1 text-[9px] text-purple-400">(mutated ×{r.mutationCount})</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
