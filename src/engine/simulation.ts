import {
  ChronicleEntry,
  Clique,
  DesignationType,
  JobType,
  LawType,
  PublicReputation,
  Rumor,
  RumorCategory,
  StructureType,
  TimeOfDay,
  Tile,
  VillageLaw,
  Villager,
  WeatherType,
  WorldState,
} from '../types/world';
import { createReplayFrame } from './worldGen';

export const STRUCTURE_COSTS: Record<StructureType, { wood: number; stone: number; label: string; desc: string }> = {
  campfire: { wood: 5, stone: 2, label: 'Campfire', desc: 'Warmth, night gathering & rumor hub' },
  hut: { wood: 10, stone: 2, label: 'Timber Hut', desc: 'Shelter from storms & faster rest' },
  granary: { wood: 12, stone: 4, label: 'Granary', desc: 'Preserves food & prevents spoilage' },
  workshop: { wood: 10, stone: 6, label: 'Workshop', desc: 'Crafts tools to boost work speed' },
  shrine: { wood: 6, stone: 10, label: 'Hearth Shrine', desc: 'Raises spirit & sacredness' },
  palisade: { wood: 6, stone: 2, label: 'Palisade', desc: 'Deters wolves from entering camp' },
};

export const LAW_CATALOG: Record<LawType, { title: string; description: string }> = {
  share_harvest: {
    title: 'Share the Harvest',
    description: 'All food must be shared equally. Hoarding becomes a punishable offense.',
  },
  protect_grove: {
    title: 'Protect the Sacred Grove',
    description: 'Forbids chopping trees near The Elder Oak. Preserves ecology & pleases Nature-aligned villagers.',
  },
  night_watch: {
    title: 'Night Watch',
    description: 'Hunters patrol at night instead of sleeping, deterring wolf attacks.',
  },
  banish_hoarders: {
    title: 'Law of Exile',
    description: 'Villagers with 3+ law violations or Outcast status face trial and exile.',
  },
  hearth_festival: {
    title: 'Dusk Hearth Stories',
    description: 'Villagers gather around campfires at dusk to boost spirit and spread tales.',
  },
};

const CLIQUE_NAMES = [
  'Keepers of the Oak',
  'Ironwrights',
  'Hearthbound Circle',
  ' Dawnseekers',
  'Stormwatch',
  'Amber Pact',
];
const CLIQUE_COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function dist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.hypot(x2 - x1, y2 - y1);
}

function getTile(state: WorldState, x: number, y: number): Tile | null {
  const tx = Math.round(x);
  const ty = Math.round(y);
  if (tx < 0 || ty < 0 || tx >= state.width || ty >= state.height) return null;
  return state.tiles[ty * state.width + tx] ?? null;
}

function addChronicle(
  state: WorldState,
  type: ChronicleEntry['type'],
  title: string,
  text: string,
  involvedIds: string[],
  captureReplay = false
) {
  state.chronicle.unshift({
    id: `chr-${state.day}-${state.tickInDay}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
    timeOfDay: state.timeOfDay,
    type,
    title,
    text,
    involvedIds,
  });
  if (state.chronicle.length > 120) state.chronicle.pop();

  if (captureReplay) {
    state.replayFrames.push(
      createReplayFrame(state, `Day ${state.day} (${state.timeOfDay}): ${title} — ${text}`, type)
    );
  }
}

function adjustRelationship(
  a: Villager,
  b: Villager,
  trustDelta: number,
  respectDelta: number,
  day: number,
  summary: string
) {
  const rel = a.relationships[b.id];
  if (!rel) return;
  rel.trust = clamp(rel.trust + trustDelta, -100, 100);
  rel.respect = clamp(rel.respect + respectDelta, -100, 100);
  rel.memories.unshift({ day, summary, trustDelta, respectDelta });
  if (rel.memories.length > 10) rel.memories.pop();

  if (rel.trust >= 65 && rel.respect >= 40) rel.bondType = 'blood_oath';
  else if (rel.trust >= 30) rel.bondType = 'friend';
  else if (rel.trust <= -60) rel.bondType = 'blood_feud';
  else if (rel.trust <= -25) rel.bondType = 'rival';
  else rel.bondType = 'neutral';
}

function updateReputation(v: Villager, state: WorldState) {
  const rumorsAbout = state.rumors.filter((r) => r.subjectId === v.id);
  let score = 0;
  let theftCount = 0;
  let heroCount = 0;
  let kindCount = 0;
  let hoardCount = 0;

  for (const r of rumorsAbout) {
    const weight = r.knownBy.length;
    score += r.opinionImpact * weight;
    if (r.category === 'theft' || r.category === 'betrayal') theftCount += weight;
    if (r.category === 'heroism' || r.category === 'bravery') heroCount += weight;
    if (r.category === 'kindness') kindCount += weight;
    if (r.category === 'hoarding' || r.category === 'sacrilege') hoardCount += weight;
  }

  if (v.exiled || v.lawViolations >= 3) v.reputation = 'Outcast';
  else if (theftCount >= 3) v.reputation = 'Thief';
  else if (hoardCount >= 3) v.reputation = 'Hoarder';
  else if (heroCount >= 3) v.reputation = 'Hero';
  else if (kindCount >= 3) v.reputation = 'Peacemaker';
  else if (v.prestige >= 35) v.reputation = 'Wise';
  else if (score <= -25) v.reputation = 'Reckless';
  else if (score >= 20) v.reputation = 'Peacemaker';
}

function spawnRumor(
  state: WorldState,
  subject: Villager,
  category: RumorCategory,
  baseText: string,
  opinionImpact: number,
  truthful = true
) {
  // Find nearby witnesses
  const witnesses = state.villagers.filter(
    (v) => v.alive && !v.exiled && v.id !== subject.id && dist(v.x, v.y, subject.x, subject.y) <= 7
  );
  if (witnesses.length === 0 && category !== 'heroism') return;

  const originator = witnesses[0] ?? subject;
  const rumor: Rumor = {
    id: `rum-${state.day}-${Math.random().toString(36).slice(2, 7)}`,
    subjectId: subject.id,
    originatorId: originator.id,
    category,
    truthful,
    mutationCount: 0,
    text: baseText,
    knownBy: witnesses.map((w) => w.id),
    dayCreated: state.day,
    opinionImpact,
  };
  state.rumors.unshift(rumor);
  if (state.rumors.length > 60) state.rumors.pop();

  for (const w of witnesses) {
    if (!w.knownRumorIds.includes(rumor.id)) w.knownRumorIds.push(rumor.id);
    adjustRelationship(w, subject, opinionImpact, Math.round(opinionImpact * 0.6), state.day, baseText);
  }
  updateReputation(subject, state);
}

function mutateRumorText(rumor: Rumor, teller: Villager, subjectName: string): string {
  if (teller.worldview.generosityVsAmbition > 30 && rumor.opinionImpact < 0) {
    return `${teller.name} claims ${subjectName} did far worse: "${rumor.text}" (exaggerated)`;
  }
  if (teller.worldview.harmonyVsCourage < -30 && rumor.opinionImpact < 0) {
    return `${teller.name} insists it was a misunderstanding: "${rumor.text}"`;
  }
  if (teller.worldview.traditionVsCuriosity < -30) {
    return `${teller.name} warns this is an omen: "${rumor.text}"`;
  }
  return rumor.text;
}

function spreadGossip(state: WorldState, teller: Villager, listener: Villager) {
  if (teller.knownRumorIds.length === 0) return;
  const unknown = teller.knownRumorIds.filter((id) => !listener.knownRumorIds.includes(id));
  if (unknown.length === 0) return;

  const rumorId = unknown[Math.floor(Math.random() * unknown.length)];
  const rumor = state.rumors.find((r) => r.id === rumorId);
  if (!rumor || rumor.subjectId === listener.id) return;

  listener.knownRumorIds.push(rumor.id);
  if (!rumor.knownBy.includes(listener.id)) rumor.knownBy.push(listener.id);

  const subject = state.villagers.find((v) => v.id === rumor.subjectId);
  if (!subject) return;

  // Rumor can mutate on retelling!
  if (Math.random() < 0.35 && rumor.mutationCount < 2) {
    rumor.mutationCount += 1;
    rumor.text = mutateRumorText(rumor, teller, subject.name);
    if (teller.worldview.generosityVsAmbition > 35 && rumor.opinionImpact < 0) {
      rumor.opinionImpact -= 3;
    }
  }

  adjustRelationship(
    listener,
    subject,
    Math.round(rumor.opinionImpact * 0.7),
    Math.round(rumor.opinionImpact * 0.4),
    state.day,
    `Heard from ${teller.name}: ${rumor.text}`
  );
  updateReputation(subject, state);

  listener.thoughtBubble = rumor.opinionImpact >= 0 ? '💬!' : '💬?';
  listener.thoughtTimer = 18;
}

function recalculateCliquesAndElder(state: WorldState) {
  const active = state.villagers.filter((v) => v.alive && !v.exiled);
  if (active.length === 0) return;

  // Elect Village Elder by prestige + average respect
  let bestElder = active[0];
  let bestScore = -9999;
  for (const v of active) {
    let avgRespect = 0;
    for (const other of active) {
      if (other.id !== v.id) avgRespect += other.relationships[v.id]?.respect ?? 0;
    }
    avgRespect /= Math.max(1, active.length - 1);
    const score = v.prestige + avgRespect * 0.8;
    if (score > bestScore) {
      bestScore = score;
      bestElder = v;
    }
  }

  if (state.elderId !== bestElder.id) {
    state.elderId = bestElder.id;
    bestElder.prestige += 5;
    if (bestElder.dream === 'elder' && !bestElder.dreamFulfilled) {
      bestElder.dreamFulfilled = true;
      bestElder.spirit = 100;
    }
    addChronicle(
      state,
      'politics',
      `${bestElder.name} Recognized as Elder`,
      `Through prestige and counsel, ${bestElder.name} rose to lead ${state.villageName}.`,
      [bestElder.id],
      true
    );
  }

  // Form up to 3 cliques based on top prestige villagers
  const sorted = [...active].sort((a, b) => b.prestige - a.prestige);
  const leaders = sorted.slice(0, Math.min(3, sorted.length));
  const cliques: Clique[] = leaders.map((leader, idx) => {
    const w = leader.worldview;
    const axes = [
      { label: w.traditionVsCuriosity < 0 ? 'Tradition' : 'Curiosity', val: Math.abs(w.traditionVsCuriosity) },
      { label: w.generosityVsAmbition < 0 ? 'Generosity' : 'Ambition', val: Math.abs(w.generosityVsAmbition) },
      { label: w.natureVsIndustry < 0 ? 'Nature' : 'Industry', val: Math.abs(w.natureVsIndustry) },
    ].sort((a, b) => b.val - a.val);

    return {
      id: `clq-${idx + 1}`,
      name: CLIQUE_NAMES[idx % CLIQUE_NAMES.length].trim(),
      color: CLIQUE_COLORS[idx % CLIQUE_COLORS.length],
      dominantAxis: axes[0].label,
      leaderId: leader.id,
      memberIds: [],
    };
  });

  for (const v of active) {
    let chosen = cliques[0];
    let bestAffinity = -9999;
    for (const c of cliques) {
      const leader = active.find((x) => x.id === c.leaderId)!;
      const trust = v.id === leader.id ? 100 : v.relationships[leader.id]?.trust ?? 0;
      const wDiff =
        Math.abs(v.worldview.traditionVsCuriosity - leader.worldview.traditionVsCuriosity) +
        Math.abs(v.worldview.generosityVsAmbition - leader.worldview.generosityVsAmbition) +
        Math.abs(v.worldview.natureVsIndustry - leader.worldview.natureVsIndustry);
      const affinity = trust * 1.5 - wDiff * 0.25;
      if (affinity > bestAffinity) {
        bestAffinity = affinity;
        chosen = c;
      }
    }
    chosen.memberIds.push(v.id);
    v.cliqueId = chosen.id;
  }

  state.cliques = cliques.filter((c) => c.memberIds.length > 0);
}

function checkExilesAndTrials(state: WorldState) {
  const banishLaw = state.laws.some((l) => l.active && l.type === 'banish_hoarders');
  if (!banishLaw) return;

  const active = state.villagers.filter((v) => v.alive && !v.exiled && v.id !== state.elderId);
  for (const v of active) {
    if (v.lawViolations >= 3 || v.reputation === 'Outcast') {
      v.exiled = true;
      v.targetX = 1;
      v.targetY = 1;
      v.currentAction = 'Exiled from the village';
      addChronicle(
        state,
        'politics',
        `Exile of ${v.name}`,
        `After repeated law violations, the council banished ${v.name} from ${state.villageName} under the Law of Exile.`,
        [v.id],
        true
      );
      break;
    }
  }
}

function moveToward(v: Villager, tx: number, ty: number, state: WorldState, speed = 0.24): boolean {
  const d = dist(v.x, v.y, tx, ty);
  if (d <= speed) {
    v.x = tx;
    v.y = ty;
    return true;
  }
  const nx = v.x + ((tx - v.x) / d) * speed;
  const ny = v.y + ((ty - v.y) / d) * speed;
  const tile = getTile(state, nx, ny);
  // Avoid deep water unless at Silver Ford
  if (tile && tile.type === 'water' && !tile.landmarkId) {
    v.x += ((tx - v.x) / d) * (speed * 0.5);
    v.y += ((ty - v.y) / d) * (speed * 0.5);
  } else {
    v.x = clamp(nx, 0.5, state.width - 1.5);
    v.y = clamp(ny, 0.5, state.height - 1.5);
  }
  return false;
}

function findNearestTile(
  state: WorldState,
  x: number,
  y: number,
  predicate: (t: Tile) => boolean
): Tile | null {
  let best: Tile | null = null;
  let bestD = 9999;
  for (const t of state.tiles) {
    if (!predicate(t)) continue;
    const d = dist(x, y, t.x, t.y);
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

function findNearestStructure(
  state: WorldState,
  x: number,
  y: number,
  type: StructureType
) {
  let best = null;
  let bestD = 9999;
  for (const s of state.structures) {
    if (s.type !== type || !s.built) continue;
    const d = dist(x, y, s.x, s.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function stepVillager(state: WorldState, v: Villager) {
  if (!v.alive) return;
  if (v.exiled) {
    moveToward(v, 1, 1, state, 0.16);
    v.currentAction = 'Wandering in exile';
    return;
  }

  if (v.thoughtTimer > 0) {
    v.thoughtTimer -= 1;
    if (v.thoughtTimer <= 0) v.thoughtBubble = null;
  }
  if (v.actionCooldown > 0) {
    v.actionCooldown -= 1;
  }

  // Drain needs
  v.hunger = clamp(v.hunger - 0.14, 0, 100);
  v.energy = clamp(v.energy - (state.timeOfDay === 'night' ? 0.12 : 0.1), 0, 100);

  const campfire = findNearestStructure(state, v.x, v.y, 'campfire');
  const nearFire = state.structures.some(
    (s) => s.type === 'campfire' && s.built && dist(v.x, v.y, s.x, s.y) <= 4.5
  );
  const nearHut = state.structures.some(
    (s) => s.type === 'hut' && s.built && dist(v.x, v.y, s.x, s.y) <= 2.5
  );

  const coldDrain = state.weather === 'cold_snap' ? 0.45 : state.timeOfDay === 'night' ? 0.2 : 0.04;
  if (nearFire || nearHut) {
    v.warmth = clamp(v.warmth + 0.65, 0, 100);
  } else {
    v.warmth = clamp(v.warmth - coldDrain, 0, 100);
  }

  // Fear penalties
  if (state.timeOfDay === 'night' && v.fear === 'darkness' && !nearFire) {
    v.spirit = clamp(v.spirit - 0.25, 0, 100);
  }

  // Starvation / Freezing health impact
  if (v.hunger <= 0 || v.warmth <= 0) {
    v.health = clamp(v.health - 0.35, 0, 100);
    if (v.health <= 0) {
      v.alive = false;
      v.currentAction = 'Perished';
      addChronicle(
        state,
        'tragedy',
        `${v.name} Perished`,
        `${v.name} succumbed to the harsh elements of ${state.villageName}.`,
        [v.id],
        true
      );
      return;
    }
  } else if (v.hunger > 50 && v.warmth > 50 && v.health < 100) {
    v.health = clamp(v.health + 0.15, 0, 100);
  }

  // 1. Urgent Eating
  if (v.hunger < 32 && state.resources.food > 0) {
    const shareLaw = state.laws.some((l) => l.active && l.type === 'share_harvest');
    state.resources.food -= 1;
    v.hunger = clamp(v.hunger + 48, 0, 100);
    v.currentAction = 'Eating rations';

    // Ambitious villagers may secretly take extra food!
    if (v.worldview.generosityVsAmbition > 40 && state.resources.food > 2 && Math.random() < 0.25) {
      state.resources.food -= 1;
      v.hunger = 100;
      if (shareLaw) v.lawViolations += 1;
      spawnRumor(
        state,
        v,
        'hoarding',
        `${v.name} secretly pocketed extra rations from the stores.`,
        -14
      );
    }
    return;
  }

  // 2. Urgent Warmth
  if (v.warmth < 28 && campfire) {
    v.currentAction = 'Warming by the hearth';
    if (dist(v.x, v.y, campfire.x, campfire.y) > 1.8) {
      moveToward(v, campfire.x, campfire.y, state);
    }
    return;
  }

  // 3. Nighttime / Rest behavior
  const isNightWatch = state.laws.some((l) => l.active && l.type === 'night_watch') && v.job === 'hunter';
  if ((state.timeOfDay === 'night' && !isNightWatch) || v.energy < 22) {
    const hut = findNearestStructure(state, v.x, v.y, 'hut');
    const restSpot = hut ?? campfire;
    if (restSpot) {
      const arrived = dist(v.x, v.y, restSpot.x, restSpot.y) <= (hut ? 1.2 : 1.8) || moveToward(v, restSpot.x, restSpot.y, state, 0.2);
      if (arrived) {
        v.energy = clamp(v.energy + (hut ? 0.9 : 0.55), 0, 100);
        v.currentAction = hut ? 'Sleeping in hut' : 'Resting by campfire';
      } else {
        v.currentAction = 'Heading to rest';
      }
      return;
    }
  }

  // 4. Dusk Hearth Gathering & Gossip
  if (state.timeOfDay === 'dusk' && campfire && Math.random() < 0.75) {
    const arrived = dist(v.x, v.y, campfire.x, campfire.y) <= 2.2 || moveToward(v, campfire.x, campfire.y, state, 0.22);
    v.currentAction = 'Gathering at the hearth';
    if (arrived) {
      v.spirit = clamp(v.spirit + 0.35, 0, 100);
      // Gossip with a nearby villager
      const listener = state.villagers.find(
        (o) => o.alive && !o.exiled && o.id !== v.id && dist(v.x, v.y, o.x, o.y) <= 3.5
      );
      if (listener && Math.random() < 0.15) {
        spreadGossip(state, v, listener);
      }
    }
    return;
  }

  // 5. Occasional Keepsake Theft or Gift (emergent drama!)
  if (v.actionCooldown === 0 && Math.random() < 0.008) {
    const nearby = state.villagers.find(
      (o) => o.alive && !o.exiled && o.id !== v.id && dist(v.x, v.y, o.x, o.y) <= 2.5
    );
    if (nearby) {
      if (v.worldview.generosityVsAmbition > 50 && (v.relationships[nearby.id]?.trust ?? 0) < -10) {
        const targetKs = state.keepsakes.find((k) => k.holderId === nearby.id);
        if (targetKs) {
          targetKs.holderId = v.id;
          v.actionCooldown = 60;
          spawnRumor(state, v, 'theft', `${v.name} stole ${nearby.name}'s ${targetKs.name}!`, -25);
          addChronicle(
            state,
            'event',
            `Keepsake Stolen!`,
            `${v.name} took ${nearby.name}'s treasured ${targetKs.name} in a quiet dispute.`,
            [v.id, nearby.id]
          );
          return;
        }
      } else if (v.worldview.generosityVsAmbition < -45 && state.resources.food > 5) {
        v.actionCooldown = 60;
        adjustRelationship(nearby, v, 14, 10, state.day, `${v.name} offered kind encouragement.`);
        spawnRumor(state, v, 'kindness', `${v.name} shared warmth and provisions with ${nearby.name}.`, 10);
      }
    }
  }

  // 6. Job Execution
  const toolBonus = state.resources.tools > 0 ? 1.35 : 1.0;

  if (v.job === 'forager') {
    const target =
      findNearestTile(state, v.x, v.y, (t) => t.designation === 'forage' && t.resourceAmount > 0) ??
      findNearestTile(state, v.x, v.y, (t) => t.type === 'berries' && t.resourceAmount > 0);
    if (target) {
      v.currentAction = 'Foraging berries';
      if (moveToward(v, target.x, target.y, state)) {
        if (v.actionCooldown === 0) {
          target.resourceAmount -= 1;
          const yieldAmt = Math.round((2 + v.skills.forager * 0.25) * toolBonus);
          state.resources.food += yieldAmt;
          if (Math.random() < 0.3) state.resources.herbs += 1;
          v.skills.forager = Math.min(20, v.skills.forager + 0.15);
          v.actionCooldown = 14;
          target.designation = null;
        }
      }
      return;
    }
  }

  if (v.job === 'woodcutter') {
    const protectGrove = state.laws.some((l) => l.active && l.type === 'protect_grove');
    const oak = state.landmarks.find((l) => l.type === 'ancient_oak');
    const target =
      findNearestTile(state, v.x, v.y, (t) => t.designation === 'chop' && t.resourceAmount > 0) ??
      findNearestTile(state, v.x, v.y, (t) => {
        if (t.type !== 'forest' || t.resourceAmount <= 0) return false;
        if (protectGrove && oak && dist(t.x, t.y, oak.x, oak.y) <= 3 && v.worldview.natureVsIndustry < 30) {
          return false;
        }
        return true;
      });

    if (target) {
      v.currentAction = 'Chopping timber';
      if (moveToward(v, target.x, target.y, state)) {
        if (v.actionCooldown === 0) {
          target.resourceAmount -= 1;
          if (target.resourceAmount <= 0) target.type = 'grass';
          const yieldAmt = Math.round((2 + v.skills.woodcutter * 0.25) * toolBonus);
          state.resources.wood += yieldAmt;
          state.ecologyHealth = clamp(state.ecologyHealth - 0.8, 0, 100);
          v.skills.woodcutter = Math.min(20, v.skills.woodcutter + 0.15);
          v.actionCooldown = 16;
          target.designation = null;

          if (protectGrove && oak && dist(target.x, target.y, oak.x, oak.y) <= 3) {
            v.lawViolations += 1;
            spawnRumor(state, v, 'sacrilege', `${v.name} chopped timber inside the Sacred Grove!`, -20);
          }
        }
      }
      return;
    }
  }

  if (v.job === 'builder') {
    const unbuilt = state.structures.find((s) => !s.built);
    if (unbuilt) {
      v.currentAction = `Building ${STRUCTURE_COSTS[unbuilt.type].label}`;
      if (moveToward(v, unbuilt.x, unbuilt.y, state)) {
        unbuilt.progress = clamp(unbuilt.progress + (8 + v.skills.builder * 0.8) * toolBonus, 0, 100);
        if (unbuilt.progress >= 100) {
          unbuilt.built = true;
          v.prestige += 6;
          v.skills.builder = Math.min(20, v.skills.builder + 0.5);
          addChronicle(
            state,
            'milestone',
            `${STRUCTURE_COSTS[unbuilt.type].label} Completed`,
            `${v.name} finished building a ${STRUCTURE_COSTS[unbuilt.type].label} for ${state.villageName}.`,
            [v.id],
            true
          );
          if (unbuilt.type === 'shrine' && v.dream === 'sacred_grove' && !v.dreamFulfilled) {
            v.dreamFulfilled = true;
            v.spirit = 100;
          }
        }
      }
      return;
    }

    // Otherwise craft tools at workshop or mine stone
    const workshop = state.structures.find((s) => s.type === 'workshop' && s.built);
    if (workshop && state.resources.wood >= 2 && state.resources.stone >= 2 && state.resources.tools < 10) {
      v.currentAction = 'Crafting tools';
      if (moveToward(v, workshop.x, workshop.y, state) && v.actionCooldown === 0) {
        state.resources.wood -= 2;
        state.resources.stone -= 2;
        state.resources.tools += 1;
        v.actionCooldown = 25;
      }
      return;
    }

    const stoneTile =
      findNearestTile(state, v.x, v.y, (t) => t.designation === 'mine' && t.resourceAmount > 0) ??
      findNearestTile(state, v.x, v.y, (t) => t.type === 'stone' && t.resourceAmount > 0);
    if (stoneTile) {
      v.currentAction = 'Quarrying stone';
      if (moveToward(v, stoneTile.x, stoneTile.y, state) && v.actionCooldown === 0) {
        stoneTile.resourceAmount -= 1;
        state.resources.stone += 2;
        stoneTile.designation = null;
        v.actionCooldown = 18;
      }
      return;
    }
  }

  if (v.job === 'hunter') {
    // Prioritize wolves near camp!
    const wolf = state.wildlife.find((w) => w.kind === 'wolf' && dist(w.x, w.y, 14, 12) < 12);
    if (wolf) {
      v.currentAction = 'Fending off wolf';
      if (moveToward(v, wolf.x, wolf.y, state, 0.28) && v.actionCooldown === 0) {
        wolf.health -= 22 + v.skills.hunter * 1.5;
        v.actionCooldown = 10;
        if (wolf.health <= 0) {
          state.wildlife = state.wildlife.filter((w) => w.id !== wolf.id);
          v.prestige += 10;
          state.resources.food += 5;
          if (v.dream === 'master_hunter' && !v.dreamFulfilled) {
            v.dreamFulfilled = true;
            v.spirit = 100;
          }
          spawnRumor(state, v, 'heroism', `${v.name} slew a prowling wolf near camp!`, 18);
          addChronicle(
            state,
            'event',
            `Wolf Slain by ${v.name}`,
            `${v.name} tracked and defeated a wolf threatening ${state.villageName}.`,
            [v.id],
            true
          );
        }
      }
      return;
    }

    const deer = state.wildlife.find((w) => w.kind === 'deer');
    if (deer) {
      v.currentAction = 'Hunting game';
      if (moveToward(v, deer.x, deer.y, state, 0.26) && v.actionCooldown === 0) {
        deer.health -= 20 + v.skills.hunter;
        v.actionCooldown = 12;
        if (deer.health <= 0) {
          state.wildlife = state.wildlife.filter((w) => w.id !== deer.id);
          state.resources.food += 7;
          state.wolfThreat = clamp(state.wolfThreat + 6, 0, 100);
          v.skills.hunter = Math.min(20, v.skills.hunter + 0.4);
        }
      }
      return;
    }
  }

  // Fallback: patrol / socialize near nearest campfire
  v.currentAction = 'Tending camp';
  if (campfire && dist(v.x, v.y, campfire.x, campfire.y) > 2.5) {
    moveToward(v, campfire.x, campfire.y, state, 0.14);
  }
}

function stepWildlife(state: WorldState) {
  for (const w of state.wildlife) {
    if (w.kind === 'deer') {
      const hunter = state.villagers.find((v) => v.alive && v.job === 'hunter' && dist(v.x, v.y, w.x, w.y) < 4);
      if (hunter) {
        const dx = w.x - hunter.x;
        const dy = w.y - hunter.y;
        const len = Math.max(0.1, Math.hypot(dx, dy));
        w.x = clamp(w.x + (dx / len) * 0.28, 1, state.width - 2);
        w.y = clamp(w.y + (dy / len) * 0.28, 1, state.height - 2);
        w.state = 'fleeing';
      } else if (Math.random() < 0.25) {
        w.x = clamp(w.x + (Math.random() - 0.5) * 0.8, 1, state.width - 2);
        w.y = clamp(w.y + (Math.random() - 0.5) * 0.8, 1, state.height - 2);
        w.state = 'wandering';
      }
    } else {
      // Wolf
      const palisades = state.structures.filter((s) => s.type === 'palisade' && s.built);
      const target = state.villagers.find((v) => v.alive && !v.exiled && dist(v.x, v.y, w.x, w.y) < 9);
      if (target && (state.timeOfDay === 'night' || state.wolfThreat > 45)) {
        const blocked = palisades.some((p) => dist(p.x, p.y, w.x, w.y) < 1.8);
        if (!blocked) {
          w.state = 'hunting';
          const d = dist(w.x, w.y, target.x, target.y);
          if (d > 0.6) {
            w.x += ((target.x - w.x) / d) * 0.2;
            w.y += ((target.y - w.y) / d) * 0.2;
          } else if (Math.random() < 0.18) {
            target.health = clamp(target.health - 6, 0, 100);
            target.thoughtBubble = '🐺!';
            target.thoughtTimer = 15;
          }
        }
      } else if (Math.random() < 0.2) {
        w.x = clamp(w.x + (Math.random() - 0.5) * 0.9, 1, state.width - 2);
        w.y = clamp(w.y + (Math.random() - 0.5) * 0.9, 1, state.height - 2);
        w.state = 'wandering';
      }
    }
  }
}

export function tickWorld(state: WorldState): void {
  state.tickInDay += 1;

  // Phase transitions
  if (state.tickInDay < 60) state.timeOfDay = 'dawn';
  else if (state.tickInDay < 150) state.timeOfDay = 'day';
  else if (state.tickInDay < 190) state.timeOfDay = 'dusk';
  else state.timeOfDay = 'night';

  // New Day!
  if (state.tickInDay >= 240) {
    state.tickInDay = 0;
    state.day += 1;
    state.timeOfDay = 'dawn';

    // Weather roll
    const wRoll = Math.random();
    if (wRoll < 0.58) state.weather = 'clear';
    else if (wRoll < 0.8) state.weather = 'rain';
    else if (wRoll < 0.92) state.weather = 'storm';
    else state.weather = 'cold_snap';

    // Ecology & regrowth
    if (state.ecologyHealth > 40) {
      for (const t of state.tiles) {
        if (t.type === 'berries' && t.resourceAmount < t.maxResource && Math.random() < (state.weather === 'rain' ? 0.35 : 0.18)) {
          t.resourceAmount += 1;
        }
      }
      state.ecologyHealth = clamp(state.ecologyHealth + 2, 0, 100);
    }

    // Wildlife balance
    const deerCount = state.wildlife.filter((w) => w.kind === 'deer').length;
    if (deerCount < 5 && state.ecologyHealth > 50) {
      state.wildlife.push({
        id: `deer-${state.day}-${Math.random().toString(36).slice(2, 5)}`,
        kind: 'deer',
        x: Math.floor(Math.random() * 20) + 2,
        y: Math.floor(Math.random() * 18) + 2,
        health: 40,
        state: 'wandering',
        targetId: null,
      });
    }
    const wolfCount = state.wildlife.filter((w) => w.kind === 'wolf').length;
    if (state.wolfThreat > 50 && wolfCount < 3) {
      state.wildlife.push({
        id: `wolf-${state.day}`,
        kind: 'wolf',
        x: 2,
        y: 2,
        health: 60,
        state: 'wandering',
        targetId: null,
      });
    }

    recalculateCliquesAndElder(state);
    checkExilesAndTrials(state);

    // Record daily dawn ReplayFrame
    state.replayFrames.push(
      createReplayFrame(
        state,
        `Day ${state.day} Dawn (${state.weather.replace('_', ' ')}): Food ${state.resources.food}, Wood ${state.resources.wood}.`,
        'event'
      )
    );
  }

  for (const v of state.villagers) {
    stepVillager(state, v);
  }
  stepWildlife(state);
}

// Player Actions
export function assignVillagerJob(state: WorldState, villagerId: string, job: JobType) {
  const v = state.villagers.find((x) => x.id === villagerId);
  if (v) v.job = job;
}

export function applyTileTool(
  state: WorldState,
  x: number,
  y: number,
  tool: DesignationType | StructureType
) {
  const tile = getTile(state, x, y);
  if (!tile || tile.type === 'water') return;

  if (tool === 'chop' || tool === 'forage' || tool === 'mine' || tool === 'hunt') {
    tile.designation = tile.designation === tool ? null : tool;
    return;
  }

  // Place structure blueprint
  const cost = STRUCTURE_COSTS[tool];
  if (state.resources.wood < cost.wood || state.resources.stone < cost.stone) return;
  const occupied = state.structures.some((s) => s.x === tile.x && s.y === tile.y);
  if (occupied) return;

  state.resources.wood -= cost.wood;
  state.resources.stone -= cost.stone;
  state.structures.push({
    id: `str-${tool}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    type: tool,
    x: tile.x,
    y: tile.y,
    built: false,
    progress: 0,
    integrity: 100,
    builderId: null,
  });
}

export function applyToolRect(
  state: WorldState,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  tool: DesignationType | StructureType
) {
  const minX = Math.max(0, Math.min(x1, x2));
  const maxX = Math.min(state.width - 1, Math.max(x1, x2));
  const minY = Math.max(0, Math.min(y1, y2));
  const maxY = Math.min(state.height - 1, Math.max(y1, y2));

  if (tool === 'chop' || tool === 'forage' || tool === 'mine' || tool === 'hunt') {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const tile = getTile(state, x, y);
        if (!tile || tile.type === 'water') continue;
        tile.designation = tool;
      }
    }
    return;
  }

  // For palisades, allow dragging a line/box; for other structures, place at end tile
  if (tool === 'palisade') {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        applyTileTool(state, x, y, 'palisade');
      }
    }
  } else {
    applyTileTool(state, x2, y2, tool);
  }
}

export function toggleVillageLaw(state: WorldState, lawType: LawType) {
  const existing = state.laws.find((l) => l.type === lawType);
  if (existing) {
    existing.active = !existing.active;
    addChronicle(
      state,
      'law',
      existing.active ? `Law Re-enacted: ${existing.title}` : `Law Repealed: ${existing.title}`,
      `${existing.title} was ${existing.active ? 'put back into force' : 'repealed'} in ${state.villageName}.`,
      state.elderId ? [state.elderId] : [],
      true
    );
  } else {
    const info = LAW_CATALOG[lawType];
    const elder = state.villagers.find((v) => v.id === state.elderId);
    const law: VillageLaw = {
      id: `law-${lawType}`,
      type: lawType,
      title: info.title,
      description: info.description,
      active: true,
      enactedDay: state.day,
      enactedBy: elder ? elder.name : 'Council',
    };
    state.laws.push(law);
    addChronicle(
      state,
      'law',
      `New Law: ${info.title}`,
      `${law.enactedBy} proclaimed "${info.title}": ${info.description}`,
      elder ? [elder.id] : [],
      true
    );
  }
}

export function triggerSandboxEvent(
  state: WorldState,
  event: 'wolf_pack' | 'cold_snap' | 'harvest_blessing' | 'rumor_storm'
) {
  if (event === 'wolf_pack') {
    for (let i = 0; i < 2; i++) {
      state.wildlife.push({
        id: `wolf-sb-${Date.now()}-${i}`,
        kind: 'wolf',
        x: 2 + i * 2,
        y: 2,
        health: 65,
        state: 'hunting',
        targetId: null,
      });
    }
    state.wolfThreat = 90;
    addChronicle(state, 'tragedy', 'Sandbox: Wolf Pack Approaches', 'A hungry pack of wolves descended upon the outskirts!', [], true);
  } else if (event === 'cold_snap') {
    state.weather = 'cold_snap';
    addChronicle(state, 'ecology', 'Sandbox: Sudden Cold Snap', 'Bitter frost swept across the valley.', [], true);
  } else if (event === 'harvest_blessing') {
    state.resources.food += 25;
    state.resources.wood += 20;
    addChronicle(state, 'milestone', 'Sandbox: Bountiful Harvest', 'The valley overflowed with fresh berries and timber.', [], true);
  } else if (event === 'rumor_storm') {
    const active = state.villagers.filter((v) => v.alive && !v.exiled);
    if (active.length >= 2) {
      const a = active[Math.floor(Math.random() * active.length)];
      spawnRumor(state, a, 'betrayal', `${a.name} was spotted whispering near the Whispering Stones at midnight.`, -18, false);
      addChronicle(state, 'rumor', 'Sandbox: Rumor Storm', `Dark whispers about ${a.name} began circulating through camp.`, [a.id], true);
    }
  }
}
