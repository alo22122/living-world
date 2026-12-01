import {
  ChronicleEntry,
  Clique,
  DesignationType,
  JobType,
  LawType,
  PlotType,
  RealmTier,
  Rumor,
  RumorCategory,
  ScheduleActivity,
  SeasonType,
  StructureType,
  Tile,
  TownMandate,
  VillageLaw,
  Villager,
  VillagerTask,
  WorldState,
} from '../types/world';
import { findPath } from './pathfinding';
import { soundEngine } from './audio';
import { createDefaultSchedule, createReplayFrame } from './worldGen';

export const STRUCTURE_COSTS: Record<
  StructureType,
  { wood: number; stone: number; label: string; desc: string; minTier?: RealmTier }
> = {
  campfire: { wood: 5, stone: 2, label: 'Campfire', desc: 'Warmth & dusk hearth hub' },
  stockpile: { wood: 4, stone: 0, label: 'Stockpile', desc: 'Drop-off point for hauled wood & stone' },
  hut: { wood: 10, stone: 2, label: 'Timber Hut', desc: 'Shelter, rest & family home' },
  granary: { wood: 12, stone: 4, label: 'Granary', desc: 'Preserves food & prevents spoilage' },
  workshop: { wood: 10, stone: 6, label: 'Workshop', desc: 'Crafts tools & weapons' },
  infirmary: { wood: 10, stone: 6, label: 'Infirmary', desc: 'Healers treat wounds & fevers here' },
  shrine: { wood: 6, stone: 10, label: 'Hearth Shrine', desc: 'Raises spirit & sacredness' },
  palisade: { wood: 5, stone: 2, label: 'Palisade', desc: 'Defensive wooden wall' },
  bridge: { wood: 6, stone: 2, label: 'Bridge', desc: 'Crosses river water tiles' },
  stone_house: { wood: 8, stone: 14, label: 'Stone House', desc: 'Superior warmth & prestige', minTier: 'settlement' },
  watchtower: { wood: 10, stone: 10, label: 'Watchtower', desc: 'Boosts defense & spots raiders', minTier: 'town' },
  tavern: { wood: 14, stone: 10, label: 'Great Hall', desc: 'Generates Gold & boosts spirit', minTier: 'town' },
  grave: { wood: 2, stone: 3, label: 'Memorial', desc: 'Honors fallen villagers' },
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
    description: 'Hunters & Soldiers patrol at night, deterring wolf & raider attacks.',
  },
  banish_hoarders: {
    title: 'Law of Exile',
    description: 'Villagers with 3+ law violations or Outcast status face trial and exile.',
  },
  hearth_festival: {
    title: 'Dusk Hearth Stories',
    description: 'Villagers gather at campfires during hearth hours to boost spirit and spread tales.',
  },
};

const CLIQUE_NAMES = ['Keepers of the Oak', 'Ironwrights', 'Hearthbound Circle', 'Dawnseekers', 'Stormwatch'];
const CLIQUE_COLORS = ['#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6'];
const CHILD_NAMES = ['Aiden', 'Cora', 'Finn', 'Iris', 'Joren', 'Maeve', 'Soren', 'Wren', 'Elowen', 'Kieran'];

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
  if (state.chronicle.length > 140) state.chronicle.pop();

  if (captureReplay) {
    state.replayFrames.push(
      createReplayFrame(state, `Yr ${state.year} ${state.season} Day ${state.day}: ${title} — ${text}`, type)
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

  if (a.spouseId === b.id) rel.bondType = 'spouse';
  else if (rel.trust >= 65 && rel.respect >= 40) rel.bondType = 'blood_oath';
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
  else if (v.prestige >= 40) v.reputation = 'Wise';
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
  const witnesses = state.villagers.filter(
    (v) => v.alive && !v.exiled && v.id !== subject.id && dist(v.x, v.y, subject.x, subject.y) <= 9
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

function spreadGossip(state: WorldState, teller: Villager, listener: Villager) {
  if (teller.knownRumorIds.length === 0) return;
  const unknown = teller.knownRumorIds.filter((id) => !listener.knownRumorIds.includes(id));
  if (unknown.length === 0) return;

  const rumor = state.rumors.find((r) => r.id === unknown[0]);
  if (!rumor || rumor.subjectId === listener.id) return;

  listener.knownRumorIds.push(rumor.id);
  if (!rumor.knownBy.includes(listener.id)) rumor.knownBy.push(listener.id);

  const subject = state.villagers.find((v) => v.id === rumor.subjectId);
  if (!subject) return;

  if (Math.random() < 0.35 && rumor.mutationCount < 2) {
    rumor.mutationCount += 1;
    if (teller.worldview.generosityVsAmbition > 30 && rumor.opinionImpact < 0) {
      rumor.text = `${teller.name} claims ${subject.name} did worse: "${rumor.text}"`;
      rumor.opinionImpact -= 3;
    } else if (teller.worldview.harmonyVsCourage < -30 && rumor.opinionImpact < 0) {
      rumor.text = `${teller.name} insists it was exaggerated: "${rumor.text}"`;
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

function findNearestStructure(state: WorldState, x: number, y: number, types: StructureType[]) {
  let best = null;
  let bestD = 9999;
  for (const s of state.structures) {
    if (!s.built || !types.includes(s.type)) continue;
    const d = dist(x, y, s.x, s.y);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function findNearestTile(state: WorldState, x: number, y: number, predicate: (t: Tile) => boolean): Tile | null {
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

function assignTask(state: WorldState, v: Villager, task: VillagerTask) {
  v.task = task;
  v.path = findPath(state, v.x, v.y, task.targetX, task.targetY);
}

function followPath(v: Villager, speed = 0.25): boolean {
  if (v.path.length === 0) return true;
  const next = v.path[0];
  const d = dist(v.x, v.y, next.x, next.y);
  if (d <= speed) {
    v.x = next.x;
    v.y = next.y;
    v.path.shift();
    return v.path.length === 0;
  }
  v.x += ((next.x - v.x) / d) * speed;
  v.y += ((next.y - v.y) / d) * speed;
  return false;
}

function selectNextTask(state: WorldState, v: Villager) {
  const dropOff = findNearestStructure(state, v.x, v.y, ['granary', 'stockpile', 'campfire']);

  // If carrying something, haul it to storage!
  if (v.carrying && dropOff) {
    v.currentAction = `Hauling ${v.carrying.type}`;
    assignTask(state, v, {
      id: `tsk-haul-${Date.now()}`,
      kind: 'haul',
      targetX: dropOff.x,
      targetY: dropOff.y,
      stage: 'haul',
      lockTicks: 30,
    });
    return;
  }

  // Critical survival needs
  if (v.hunger < 28 && state.resources.food > 0 && dropOff) {
    v.currentAction = 'Fetching rations';
    assignTask(state, v, {
      id: `tsk-eat-${Date.now()}`,
      kind: 'eat',
      targetX: dropOff.x,
      targetY: dropOff.y,
      stage: 'walk',
      lockTicks: 20,
    });
    return;
  }

  const campfire = findNearestStructure(state, v.x, v.y, ['campfire']);
  if (v.warmth < 28 && campfire) {
    v.currentAction = 'Warming by hearth';
    assignTask(state, v, {
      id: `tsk-warm-${Date.now()}`,
      kind: 'warm',
      targetX: campfire.x,
      targetY: campfire.y,
      stage: 'walk',
      lockTicks: 22,
    });
    return;
  }

  // Check 24-hour Schedule
  const sched = v.schedule[state.hour] ?? 'work';
  const isNightWatch =
    state.laws.some((l) => l.active && l.type === 'night_watch') &&
    (v.job === 'hunter' || v.job === 'soldier');

  if ((sched === 'sleep' && !isNightWatch) || v.energy < 20) {
    const home = findNearestStructure(state, v.x, v.y, ['stone_house', 'hut', 'campfire']);
    if (home) {
      v.currentAction = home.type === 'campfire' ? 'Resting by fire' : 'Sleeping in house';
      assignTask(state, v, {
        id: `tsk-rest-${Date.now()}`,
        kind: 'rest',
        targetX: home.x,
        targetY: home.y,
        stage: 'walk',
        lockTicks: 25,
      });
      return;
    }
  }

  if (sched === 'hearth' || sched === 'free') {
    const socialSpot = findNearestStructure(state, v.x, v.y, ['tavern', 'shrine', 'campfire']);
    if (socialSpot) {
      v.currentAction = 'Gathering at hearth';
      assignTask(state, v, {
        id: `tsk-hearth-${Date.now()}`,
        kind: 'hearth',
        targetX: socialSpot.x,
        targetY: socialSpot.y,
        stage: 'walk',
        lockTicks: 22,
      });
      return;
    }
  }

  // Job Tasks
  if (v.job === 'healer') {
    const patient = state.villagers.find(
      (p) => p.alive && !p.exiled && (p.injury !== 'none' || p.health < 75)
    );
    if (patient && state.resources.herbs > 0) {
      v.currentAction = `Tending ${patient.name}`;
      assignTask(state, v, {
        id: `tsk-heal-${Date.now()}`,
        kind: 'heal',
        targetX: Math.round(patient.x),
        targetY: Math.round(patient.y),
        stage: 'walk',
        lockTicks: 20,
        structureId: patient.id,
      });
      return;
    }
  }

  if (v.job === 'forager') {
    // Harvest ripe crops first, then designated farm/forage, then berries
    const ripeCrop = findNearestTile(state, v.x, v.y, (t) => t.type === 'crop' && t.cropGrowth >= 100);
    if (ripeCrop) {
      v.currentAction = 'Harvesting crops';
      assignTask(state, v, {
        id: `tsk-farm-${Date.now()}`,
        kind: 'farm',
        targetX: ripeCrop.x,
        targetY: ripeCrop.y,
        stage: 'walk',
        lockTicks: 25,
      });
      return;
    }

    const plantTile =
      state.season !== 'Winter'
        ? findNearestTile(state, v.x, v.y, (t) => t.designation === 'farm' && t.type !== 'crop')
        : null;
    if (plantTile) {
      v.currentAction = 'Planting crops';
      assignTask(state, v, {
        id: `tsk-farm-${Date.now()}`,
        kind: 'farm',
        targetX: plantTile.x,
        targetY: plantTile.y,
        stage: 'walk',
        lockTicks: 24,
      });
      return;
    }

    const berry =
      findNearestTile(state, v.x, v.y, (t) => t.designation === 'forage' && t.resourceAmount > 0) ??
      findNearestTile(state, v.x, v.y, (t) => t.type === 'berries' && t.resourceAmount > 0);
    if (berry) {
      v.currentAction = 'Foraging berries';
      assignTask(state, v, {
        id: `tsk-forage-${Date.now()}`,
        kind: 'forage',
        targetX: berry.x,
        targetY: berry.y,
        stage: 'walk',
        lockTicks: 24,
      });
      return;
    }
  }

  if (v.job === 'woodcutter') {
    const protectGrove = state.laws.some((l) => l.active && l.type === 'protect_grove');
    const oak = state.landmarks.find((l) => l.type === 'ancient_oak');
    const tree =
      findNearestTile(state, v.x, v.y, (t) => t.designation === 'chop' && t.resourceAmount > 0) ??
      findNearestTile(state, v.x, v.y, (t) => {
        if (t.type !== 'forest' || t.resourceAmount <= 0) return false;
        if (protectGrove && oak && dist(t.x, t.y, oak.x, oak.y) <= 3 && v.worldview.natureVsIndustry < 30) {
          return false;
        }
        return true;
      });
    if (tree) {
      v.currentAction = 'Chopping timber';
      assignTask(state, v, {
        id: `tsk-chop-${Date.now()}`,
        kind: 'chop',
        targetX: tree.x,
        targetY: tree.y,
        stage: 'walk',
        lockTicks: 26,
      });
      return;
    }
  }

  if (v.job === 'builder') {
    const unbuilt = state.structures.find((s) => !s.built);
    if (unbuilt) {
      v.currentAction = `Building ${STRUCTURE_COSTS[unbuilt.type].label}`;
      assignTask(state, v, {
        id: `tsk-build-${Date.now()}`,
        kind: 'build',
        targetX: unbuilt.x,
        targetY: unbuilt.y,
        stage: 'walk',
        lockTicks: 28,
        structureId: unbuilt.id,
      });
      return;
    }

    const workshop = findNearestStructure(state, v.x, v.y, ['workshop']);
    if (workshop && state.resources.wood >= 2 && state.resources.stone >= 2 && (state.resources.tools < 12 || state.resources.weapons < 8)) {
      v.currentAction = 'Crafting gear';
      assignTask(state, v, {
        id: `tsk-craft-${Date.now()}`,
        kind: 'craft',
        targetX: workshop.x,
        targetY: workshop.y,
        stage: 'walk',
        lockTicks: 24,
      });
      return;
    }

    const stone =
      findNearestTile(state, v.x, v.y, (t) => t.designation === 'mine' && t.resourceAmount > 0) ??
      findNearestTile(state, v.x, v.y, (t) => t.type === 'stone' && t.resourceAmount > 0);
    if (stone) {
      v.currentAction = 'Quarrying stone';
      assignTask(state, v, {
        id: `tsk-mine-${Date.now()}`,
        kind: 'mine',
        targetX: stone.x,
        targetY: stone.y,
        stage: 'walk',
        lockTicks: 26,
      });
      return;
    }
  }

  if (v.job === 'hunter' || v.job === 'soldier') {
    const threat = state.wildlife.find((w) => (w.kind === 'wolf' || w.kind === 'raider') && dist(w.x, w.y, 26, 24) < 22);
    if (threat) {
      v.currentAction = threat.kind === 'raider' ? 'Fighting raiders' : 'Fighting wolf';
      assignTask(state, v, {
        id: `tsk-hunt-${Date.now()}`,
        kind: 'hunt',
        targetX: Math.round(threat.x),
        targetY: Math.round(threat.y),
        stage: 'walk',
        lockTicks: 16,
        structureId: threat.id,
      });
      return;
    }

    if (v.job === 'hunter') {
      const deer = state.wildlife.find((w) => w.kind === 'deer');
      if (deer) {
        v.currentAction = 'Hunting game';
        assignTask(state, v, {
          id: `tsk-hunt-${Date.now()}`,
          kind: 'hunt',
          targetX: Math.round(deer.x),
          targetY: Math.round(deer.y),
          stage: 'walk',
          lockTicks: 18,
          structureId: deer.id,
        });
        return;
      }
    }

    const tower = findNearestStructure(state, v.x, v.y, ['watchtower', 'campfire']);
    if (tower) {
      v.currentAction = 'Patrolling perimeter';
      assignTask(state, v, {
        id: `tsk-patrol-${Date.now()}`,
        kind: 'patrol',
        targetX: tower.x,
        targetY: tower.y,
        stage: 'walk',
        lockTicks: 20,
      });
      return;
    }
  }

  // Default fallback
  if (campfire) {
    v.currentAction = 'Tending camp';
    assignTask(state, v, {
      id: `tsk-idle-${Date.now()}`,
      kind: 'hearth',
      targetX: campfire.x,
      targetY: campfire.y,
      stage: 'walk',
      lockTicks: 18,
    });
  }
}

function stepVillager(state: WorldState, v: Villager) {
  if (!v.alive) return;
  if (v.exiled) {
    v.currentAction = 'Wandering in exile';
    if (dist(v.x, v.y, 2, 2) > 1.5) {
      if (v.path.length === 0) v.path = findPath(state, v.x, v.y, 2, 2);
      followPath(v, 0.18);
    }
    return;
  }

  if (v.thoughtTimer > 0) {
    v.thoughtTimer -= 1;
    if (v.thoughtTimer <= 0) v.thoughtBubble = null;
  }
  if (v.actionCooldown > 0) v.actionCooldown -= 1;

  // Needs decay
  v.hunger = clamp(v.hunger - 0.12, 0, 100);
  v.energy = clamp(v.energy - 0.09, 0, 100);

  const nearFire = state.structures.some((s) => s.type === 'campfire' && s.built && dist(v.x, v.y, s.x, s.y) <= 4.5);
  const nearHouse = state.structures.some(
    (s) => (s.type === 'hut' || s.type === 'stone_house') && s.built && dist(v.x, v.y, s.x, s.y) <= 2.8
  );

  const coldDrain =
    state.season === 'Winter' || state.weather === 'cold_snap'
      ? 0.42
      : state.timeOfDay === 'night'
        ? 0.18
        : 0.03;

  if (nearFire || nearHouse) v.warmth = clamp(v.warmth + 0.75, 0, 100);
  else v.warmth = clamp(v.warmth - coldDrain, 0, 100);

  // Injuries / Cold / Fever
  if (v.warmth <= 5 && v.injury === 'none' && Math.random() < 0.02) {
    v.injury = 'frostbite';
  }
  if (v.injury !== 'none') {
    v.health = clamp(v.health - 0.18, 0, 100);
  } else if (v.hunger > 45 && v.warmth > 45 && v.health < 100) {
    v.health = clamp(v.health + 0.15, 0, 100);
  }

  if (v.hunger <= 0 || v.health <= 0) {
    handleVillagerDeath(state, v, v.hunger <= 0 ? 'starvation' : v.injury !== 'none' ? v.injury.replace('_', ' ') : 'the elements');
    return;
  }

  // Task Commitment Check!
  if (v.task) {
    if (v.task.lockTicks > 0) v.task.lockTicks -= 1;

    // Critical emergency interrupt only
    const emergency = (v.hunger < 12 && state.resources.food > 0 && v.task.kind !== 'eat') || (v.warmth < 12 && v.task.kind !== 'warm');
    if (emergency) {
      v.task = null;
      v.path = [];
    }
  }

  if (!v.task) {
    selectNextTask(state, v);
  }

  const task = v.task;
  if (!task) return;

  const toolBonus = state.resources.tools > 0 ? 1.35 : 1.0;

  if (task.stage === 'walk' || task.stage === 'haul') {
    const arrived = dist(v.x, v.y, task.targetX, task.targetY) <= 1.2 || followPath(v, 0.25);
    if (!arrived) return;

    if (task.kind === 'haul' && v.carrying) {
      state.resources[v.carrying.type] += v.carrying.amount;
      v.carrying = null;
      v.task = null;
      return;
    }

    task.stage = 'work';
  }

  // Execute 'work' stage
  if (task.kind === 'eat') {
    if (state.resources.food > 0) {
      state.resources.food -= 1;
      v.hunger = clamp(v.hunger + 55, 0, 100);
      const shareLaw = state.laws.some((l) => l.active && l.type === 'share_harvest');
      if (v.worldview.generosityVsAmbition > 40 && state.resources.food > 2 && Math.random() < 0.2) {
        state.resources.food -= 1;
        v.hunger = 100;
        if (shareLaw) v.lawViolations += 1;
        spawnRumor(state, v, 'hoarding', `${v.name} hoarded extra rations from the granary.`, -14);
      }
    }
    v.task = null;
    return;
  }

  if (task.kind === 'warm') {
    v.warmth = clamp(v.warmth + 1.5, 0, 100);
    if (v.warmth >= 80 || task.lockTicks <= 0) v.task = null;
    return;
  }

  if (task.kind === 'rest') {
    v.energy = clamp(v.energy + 1.4, 0, 100);
    if (v.energy >= 95 || (v.schedule[state.hour] !== 'sleep' && v.energy >= 60)) v.task = null;
    return;
  }

  if (task.kind === 'hearth') {
    v.spirit = clamp(v.spirit + 0.5, 0, 100);
    const listener = state.villagers.find(
      (o) => o.alive && !o.exiled && o.id !== v.id && dist(v.x, v.y, o.x, o.y) <= 3.5
    );
    if (listener && Math.random() < 0.12) {
      spreadGossip(state, v, listener);
      adjustRelationship(v, listener, 2, 1, state.day, 'Shared stories by the hearth.');
    }
    if (task.lockTicks <= 0) v.task = null;
    return;
  }

  if (task.kind === 'forage') {
    const tile = getTile(state, task.targetX, task.targetY);
    if (tile && tile.resourceAmount > 0) {
      tile.resourceAmount -= 1;
      tile.designation = null;
      const amt = Math.round((2 + v.skills.forager * 0.25) * toolBonus);
      v.carrying = { type: 'food', amount: amt };
      if (Math.random() < 0.3) state.resources.herbs += 1;
      v.skills.forager = Math.min(20, v.skills.forager + 0.2);
    }
    v.task = null;
    return;
  }

  if (task.kind === 'farm') {
    const tile = getTile(state, task.targetX, task.targetY);
    if (tile) {
      if (tile.type === 'crop' && tile.cropGrowth >= 100) {
        tile.cropGrowth = 0;
        v.carrying = { type: 'food', amount: Math.round(5 * toolBonus) };
      } else if (tile.type !== 'crop') {
        tile.type = 'crop';
        tile.cropGrowth = 10;
        tile.designation = null;
      }
      v.skills.forager = Math.min(20, v.skills.forager + 0.2);
    }
    v.task = null;
    return;
  }

  if (task.kind === 'chop') {
    const tile = getTile(state, task.targetX, task.targetY);
    if (tile && tile.resourceAmount > 0) {
      tile.resourceAmount -= 1;
      if (tile.resourceAmount <= 0) tile.type = 'grass';
      tile.designation = null;
      soundEngine.playChop();
      const amt = Math.round((2 + v.skills.woodcutter * 0.25) * toolBonus);
      v.carrying = { type: 'wood', amount: amt };
      state.ecologyHealth = clamp(state.ecologyHealth - 0.6, 0, 100);
      v.skills.woodcutter = Math.min(20, v.skills.woodcutter + 0.2);

      const protectGrove = state.laws.some((l) => l.active && l.type === 'protect_grove');
      const oak = state.landmarks.find((l) => l.type === 'ancient_oak');
      if (protectGrove && oak && dist(tile.x, tile.y, oak.x, oak.y) <= 3) {
        v.lawViolations += 1;
        spawnRumor(state, v, 'sacrilege', `${v.name} chopped timber inside the Sacred Grove!`, -20);
      }
    }
    v.task = null;
    return;
  }

  if (task.kind === 'mine') {
    const tile = getTile(state, task.targetX, task.targetY);
    if (tile && tile.resourceAmount > 0) {
      tile.resourceAmount -= 1;
      tile.designation = null;
      v.carrying = { type: 'stone', amount: 2 };
    }
    v.task = null;
    return;
  }

  if (task.kind === 'build') {
    const st = state.structures.find((s) => s.id === task.structureId);
    if (st && !st.built) {
      st.progress = clamp(st.progress + (12 + v.skills.builder) * toolBonus, 0, 100);
      if (st.progress >= 100) {
        st.built = true;
        v.prestige += 6;
        v.skills.builder = Math.min(20, v.skills.builder + 0.5);
        soundEngine.playBuild();
        addChronicle(
          state,
          'milestone',
          `${STRUCTURE_COSTS[st.type].label} Completed`,
          `${v.name} finished building a ${STRUCTURE_COSTS[st.type].label}.`,
          [v.id],
          true
        );
        v.task = null;
      }
    } else {
      v.task = null;
    }
    return;
  }

  if (task.kind === 'craft') {
    if (state.resources.wood >= 2 && state.resources.stone >= 2) {
      state.resources.wood -= 2;
      state.resources.stone -= 2;
      if (state.resources.tools <= state.resources.weapons) state.resources.tools += 1;
      else state.resources.weapons += 1;
    }
    v.task = null;
    return;
  }

  if (task.kind === 'heal') {
    const patient = state.villagers.find((p) => p.id === task.structureId);
    if (patient && state.resources.herbs > 0) {
      state.resources.herbs -= 1;
      patient.injury = 'none';
      patient.health = clamp(patient.health + 35, 0, 100);
      v.skills.healer = Math.min(20, v.skills.healer + 0.5);
      adjustRelationship(patient, v, 15, 12, state.day, `${v.name} tended my wounds.`);
    }
    v.task = null;
    return;
  }

  if (task.kind === 'hunt') {
    const target = state.wildlife.find((w) => w.id === task.structureId);
    if (target) {
      const dmg = (v.job === 'soldier' ? 30 : 22) + v.skills[v.job] * 1.5 + (state.resources.weapons > 0 ? 8 : 0);
      target.health -= dmg;
      if (target.health <= 0) {
        state.wildlife = state.wildlife.filter((w) => w.id !== target.id);
        if (target.kind === 'deer') {
          v.carrying = { type: 'food', amount: 7 };
          state.wolfThreat = clamp(state.wolfThreat + 5, 0, 100);
        } else {
          v.prestige += 10;
          state.resources.gold += 8;
          spawnRumor(state, v, 'heroism', `${v.name} defeated a ${target.kind} near camp!`, 18);
          addChronicle(state, 'event', `${target.kind === 'raider' ? 'Raider' : 'Wolf'} Defeated`, `${v.name} slew a ${target.kind} threatening ${state.villageName}.`, [v.id], true);
        }
      }
    }
    v.task = null;
    return;
  }

  if (task.kind === 'patrol') {
    if (task.lockTicks <= 0) v.task = null;
  }
}

function handleVillagerDeath(state: WorldState, v: Villager, cause: string) {
  v.alive = false;
  v.currentAction = `Perished (${cause})`;
  soundEngine.playAlert();

  // Place a Memorial Grave
  state.structures.push({
    id: `str-grave-${v.id}`,
    type: 'grave',
    x: Math.round(v.x),
    y: Math.round(v.y),
    built: true,
    progress: 100,
    integrity: 100,
    label: `Here lies ${v.name}`,
  });

  // Inherit Keepsake to spouse or child
  const heir = state.villagers.find(
    (o) => o.alive && !o.exiled && (o.id === v.spouseId || o.parentIds.includes(v.id))
  );
  if (heir && v.keepsakeId) {
    const ks = state.keepsakes.find((k) => k.id === v.keepsakeId);
    if (ks) ks.holderId = heir.id;
  }

  addChronicle(
    state,
    'tragedy',
    `${v.name} Perished`,
    `${v.name} died of ${cause} in ${state.villageName}. A memorial stone was raised.`,
    [v.id],
    true
  );
}

function stepWildlife(state: WorldState) {
  for (const w of state.wildlife) {
    if (w.kind === 'deer') {
      if (Math.random() < 0.25) {
        w.x = clamp(w.x + (Math.random() - 0.5) * 0.9, 1, state.width - 2);
        w.y = clamp(w.y + (Math.random() - 0.5) * 0.9, 1, state.height - 2);
      }
    } else {
      const target = state.villagers.find((v) => v.alive && !v.exiled && dist(v.x, v.y, w.x, w.y) < 10);
      if (target && (state.timeOfDay === 'night' || state.wolfThreat > 45 || w.kind === 'raider')) {
        const d = dist(w.x, w.y, target.x, target.y);
        if (d > 0.8) {
          w.x += ((target.x - w.x) / d) * 0.2;
          w.y += ((target.y - w.y) / d) * 0.2;
        } else if (Math.random() < 0.16) {
          target.health = clamp(target.health - 7, 0, 100);
          if (w.kind === 'wolf' && target.injury === 'none' && Math.random() < 0.35) {
            target.injury = 'wolf_bite';
          }
          target.thoughtBubble = '⚔️!';
          target.thoughtTimer = 15;
        }
      } else if (Math.random() < 0.2) {
        w.x = clamp(w.x + (Math.random() - 0.5) * 0.9, 1, state.width - 2);
        w.y = clamp(w.y + (Math.random() - 0.5) * 0.9, 1, state.height - 2);
      }
    }
  }
}

function handleMarriageAndBirths(state: WorldState) {
  const active = state.villagers.filter((v) => v.alive && !v.exiled && v.ageStage === 'adult');

  // Fast Pairing: Trust >= 50 => Spouse
  for (let i = 0; i < active.length; i++) {
    const a = active[i];
    if (a.spouseId) continue;
    for (let j = i + 1; j < active.length; j++) {
      const b = active[j];
      if (b.spouseId) continue;
      if ((a.relationships[b.id]?.trust ?? 0) >= 50) {
        a.spouseId = b.id;
        b.spouseId = a.id;
        a.relationships[b.id].bondType = 'spouse';
        b.relationships[a.id].bondType = 'spouse';
        addChronicle(state, 'event', `${a.name} & ${b.name} Bonded`, `${a.name} and ${b.name} became partners in ${state.villageName}.`, [a.id, b.id], true);
        break;
      }
    }
  }

  // Births if houses exist and food is healthy
  const houses = state.structures.filter((s) => (s.type === 'hut' || s.type === 'stone_house') && s.built).length;
  const cap = 4 + houses * 4;
  if (active.length < cap && state.resources.food >= 20 && Math.random() < 0.25) {
    const couple = active.find((a) => a.spouseId && state.villagers.find((b) => b.id === a.spouseId && b.alive));
    if (couple) {
      const partner = state.villagers.find((b) => b.id === couple.spouseId)!;
      const name = CHILD_NAMES[state.villagers.length % CHILD_NAMES.length];
      const childId = `vil-gen-${Date.now().toString(36)}`;
      const child: Villager = {
        ...couple,
        id: childId,
        name,
        age: 10,
        ageStage: 'youth',
        parentIds: [couple.id, partner.id],
        spouseId: null,
        job: 'forager',
        worldview: {
          traditionVsCuriosity: Math.round((couple.worldview.traditionVsCuriosity + partner.worldview.traditionVsCuriosity) / 2),
          generosityVsAmbition: Math.round((couple.worldview.generosityVsAmbition + partner.worldview.generosityVsAmbition) / 2),
          harmonyVsCourage: Math.round((couple.worldview.harmonyVsCourage + partner.worldview.harmonyVsCourage) / 2),
          natureVsIndustry: Math.round((couple.worldview.natureVsIndustry + partner.worldview.natureVsIndustry) / 2),
        },
        keepsakeId: null,
        schedule: createDefaultSchedule(),
        x: couple.x,
        y: couple.y,
        path: [],
        task: null,
        health: 100,
        hunger: 90,
        energy: 95,
        warmth: 90,
        spirit: 95,
        injury: 'none',
        prestige: 5,
        reputation: 'Unknown',
        relationships: {},
        knownRumorIds: [],
        lawViolations: 0,
      };
      for (const existing of state.villagers) {
        child.relationships[existing.id] = { targetId: existing.id, trust: 20, respect: 15, bondType: 'friend', memories: [] };
        existing.relationships[child.id] = { targetId: child.id, trust: 20, respect: 10, bondType: 'friend', memories: [] };
      }
      state.villagers.push(child);
      addChronicle(state, 'milestone', `Birth of ${name}`, `${couple.name} and ${partner.name} welcomed ${name} into ${state.villageName}.`, [child.id, couple.id, partner.id], true);
    }
  }
}

function stepEmpireMacro(state: WorldState) {
  // Update Realm Tier
  const pop = state.villagers.filter((v) => v.alive && !v.exiled).length;
  const vassals = state.settlements.filter((s) => s.kind === 'vassal').length;
  const builtCount = state.structures.filter((s) => s.built).length;

  let newTier: RealmTier = 'camp';
  if (vassals >= 3 && pop >= 14) newTier = 'empire';
  else if (vassals >= 2 || pop >= 12) newTier = 'kingdom';
  else if (vassals >= 1 || builtCount >= 10) newTier = 'city';
  else if (builtCount >= 6 || pop >= 7) newTier = 'town';
  else if (builtCount >= 3 || pop >= 5) newTier = 'settlement';

  if (newTier !== state.realmTier) {
    state.realmTier = newTier;
    state.crownAuthority = clamp(state.crownAuthority + 8, 0, 100);
    soundEngine.playMilestone();
    addChronicle(state, 'milestone', `Realm Ascended to ${newTier.toUpperCase()}!`, `${state.villageName} grew in stature and unlocked new realm powers.`, [], true);
  }

  // Capital summary update
  const cap = state.settlements.find((s) => s.kind === 'capital');
  if (cap) cap.population = pop;

  // Great Hall gold income
  const taverns = state.structures.filter((s) => s.type === 'tavern' && s.built).length;
  state.resources.gold += taverns * 8;

  // Vassal Tribute & Loyalty
  for (const s of state.settlements) {
    if (s.kind !== 'vassal') continue;
    const tribute = Math.round((s.population * s.tributeRate) / 5);
    state.resources.gold += tribute;
    if (s.mandate === 'food_basket') state.resources.food += 4;
    if (s.mandate === 'timber_stone') {
      state.resources.wood += 4;
      state.resources.stone += 2;
    }
    if (s.tradePact) state.resources.gold += 5;

    // Loyalty drift
    const taxPenalty = s.tributeRate > 15 ? -(s.tributeRate - 15) * 0.6 : 1.5;
    s.loyalty = clamp(s.loyalty + taxPenalty, 0, 100);

    if (s.loyalty < 22 && Math.random() < 0.35) {
      s.kind = 'rebel';
      soundEngine.playAlert();
      addChronicle(
        state,
        'war',
        `Rebellion in ${s.name}!`,
        `Vassal Lord ${s.governorName} renounced ${state.villageName}'s rule and declared ${s.name} independent!`,
        [],
        true
      );
    }
  }

  // Advance Intrigue Plots
  for (let i = state.plots.length - 1; i >= 0; i--) {
    const p = state.plots[i];
    p.progress += 25;
    if (p.progress >= 100) {
      const target = state.settlements.find((s) => s.id === p.targetSettlementId);
      const success = Math.random() * 100 < p.successChance;
      if (target && success) {
        if (p.type === 'bribe_vassal') {
          target.loyalty = clamp(target.loyalty + 35, 0, 100);
          target.relation = clamp(target.relation + 30, -100, 100);
        } else if (p.type === 'fabricate_rumor') {
          target.loyalty = clamp(target.loyalty - 25, 0, 100);
        } else if (p.type === 'political_marriage') {
          target.loyalty = 100;
          target.relation = clamp(target.relation + 50, -100, 100);
          target.tradePact = true;
        } else if (p.type === 'assassinate') {
          target.governorName = 'New Steward';
          target.loyalty = 65;
        }
        addChronicle(state, 'politics', `Plot Succeeded: ${p.type.replace('_', ' ')}`, `Your agents succeeded in ${p.targetName}.`, [], true);
      } else {
        addChronicle(state, 'politics', `Plot Discovered in ${p.targetName}!`, `Your scheme in ${p.targetName} was exposed.`, []);
      }
      state.plots.splice(i, 1);
    }
  }

  // March Armies
  for (const a of state.armies) {
    if (a.status !== 'marching' || !a.targetSettlementId) continue;
    const target = state.settlements.find((s) => s.id === a.targetSettlementId);
    if (!target) continue;
    const d = dist(a.x, a.y, target.x, target.y);
    if (d <= 8) {
      a.x = target.x;
      a.y = target.y;
      a.status = 'besieging';
      addChronicle(state, 'war', `${a.name} Besieges ${target.name}`, `${a.name} arrived outside ${target.name}. Resolve the siege in the Empire panel!`, [], true);
    } else {
      a.x += ((target.x - a.x) / d) * 10;
      a.y += ((target.y - a.y) / d) * 10;
    }
  }
}

function recalculateCliquesAndElder(state: WorldState) {
  const active = state.villagers.filter((v) => v.alive && !v.exiled);
  if (active.length === 0) return;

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
  state.elderId = bestElder.id;

  const sorted = [...active].sort((a, b) => b.prestige - a.prestige);
  const leaders = sorted.slice(0, Math.min(3, sorted.length));
  const cliques: Clique[] = leaders.map((leader, idx) => ({
    id: `clq-${idx + 1}`,
    name: CLIQUE_NAMES[idx % CLIQUE_NAMES.length],
    color: CLIQUE_COLORS[idx % CLIQUE_COLORS.length],
    dominantAxis: leader.worldview.natureVsIndustry < 0 ? 'Nature' : 'Industry',
    leaderId: leader.id,
    memberIds: [],
  }));

  for (const v of active) {
    let chosen = cliques[0];
    let bestAffinity = -9999;
    for (const c of cliques) {
      const leader = active.find((x) => x.id === c.leaderId)!;
      const trust = v.id === leader.id ? 100 : v.relationships[leader.id]?.trust ?? 0;
      if (trust > bestAffinity) {
        bestAffinity = trust;
        chosen = c;
      }
    }
    chosen.memberIds.push(v.id);
    v.cliqueId = chosen.id;
  }
  state.cliques = cliques.filter((c) => c.memberIds.length > 0);
}

export function tickWorld(state: WorldState): void {
  state.tickInDay += 1;
  state.hour = Math.floor(state.tickInDay / 10) % 24;

  if (state.tickInDay < 60) state.timeOfDay = 'dawn';
  else if (state.tickInDay < 150) state.timeOfDay = 'day';
  else if (state.tickInDay < 190) state.timeOfDay = 'dusk';
  else state.timeOfDay = 'night';

  if (state.tickInDay >= 240) {
    state.tickInDay = 0;
    state.day += 1;

    // Seasons: 5 days per season, 20 days per year
    const seasons: SeasonType[] = ['Spring', 'Summer', 'Autumn', 'Winter'];
    const seasonIdx = Math.floor(((state.day - 1) % 20) / 5);
    state.season = seasons[seasonIdx];
    state.year = Math.floor((state.day - 1) / 20) + 1;

    // Weather
    const wRoll = Math.random();
    if (state.season === 'Winter') state.weather = wRoll < 0.55 ? 'cold_snap' : 'clear';
    else if (wRoll < 0.62) state.weather = 'clear';
    else if (wRoll < 0.85) state.weather = 'rain';
    else state.weather = 'storm';

    // Crops & Spoilage
    for (const t of state.tiles) {
      if (t.type === 'crop' && state.season !== 'Winter') {
        t.cropGrowth = clamp(t.cropGrowth + (state.weather === 'rain' ? 40 : 25), 0, 100);
      }
      if (t.type === 'berries' && state.season !== 'Winter' && t.resourceAmount < t.maxResource && Math.random() < 0.25) {
        t.resourceAmount += 1;
      }
    }

    const hasGranary = state.structures.some((s) => s.type === 'granary' && s.built);
    if (!hasGranary && state.resources.food > 10) {
      state.resources.food = Math.max(0, state.resources.food - 2);
    }

    // Aging
    if (state.day % 20 === 0) {
      for (const v of state.villagers) {
        if (!v.alive) continue;
        v.age += 1;
        if (v.age >= 18) v.ageStage = 'adult';
        if (v.age >= 60) v.ageStage = 'elder';
        if (v.age >= 72 && Math.random() < 0.3) {
          handleVillagerDeath(state, v, 'old age');
        }
      }
    }

    handleMarriageAndBirths(state);
    recalculateCliquesAndElder(state);
    stepEmpireMacro(state);

    state.replayFrames.push(
      createReplayFrame(state, `Yr ${state.year} ${state.season} Day ${state.day}: Pop ${state.villagers.filter((v) => v.alive).length}, ${state.realmTier}.`, 'event')
    );
  }

  for (const v of state.villagers) stepVillager(state, v);
  stepWildlife(state);
}

// Player Actions
export function assignVillagerJob(state: WorldState, villagerId: string, job: JobType) {
  const v = state.villagers.find((x) => x.id === villagerId);
  if (v) {
    v.job = job;
    v.task = null;
  }
}

export function applyTileTool(state: WorldState, x: number, y: number, tool: DesignationType | StructureType) {
  const tile = getTile(state, x, y);
  if (!tile) return;
  if (tile.type === 'water' && tool !== 'bridge') return;

  if (tool === 'chop' || tool === 'forage' || tool === 'mine' || tool === 'farm') {
    tile.designation = tile.designation === tool ? null : tool;
    return;
  }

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

  if (tool === 'chop' || tool === 'forage' || tool === 'mine' || tool === 'farm') {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const tile = getTile(state, x, y);
        if (tile && tile.type !== 'water') tile.designation = tool;
      }
    }
    return;
  }

  if (tool === 'palisade' || tool === 'bridge') {
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        applyTileTool(state, x, y, tool);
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
    addChronicle(state, 'law', `Law Proclaimed: ${info.title}`, `${law.enactedBy} enacted "${info.title}".`, [], true);
  }
}

// Empire & CK Actions
export function foundVassalTown(state: WorldState, name: string, governorId: string) {
  if (state.resources.wood < 20 || state.resources.gold < 30) return;
  const gov = state.villagers.find((v) => v.id === governorId);
  state.resources.wood -= 20;
  state.resources.gold -= 30;
  state.settlements.push({
    id: `set-vas-${Date.now()}`,
    name: name || 'Newmarch',
    kind: 'vassal',
    x: Math.floor(15 + Math.random() * 70),
    y: Math.floor(15 + Math.random() * 70),
    population: 6,
    governorName: gov ? gov.name : 'Steward',
    governorId: gov ? gov.id : null,
    loyalty: 80,
    tributeRate: 10,
    mandate: 'balanced',
    defense: 20,
    relation: 70,
    tradePact: true,
    color: '#10b981',
  });
  addChronicle(state, 'milestone', `Vassal Town Founded: ${name}`, `Governor ${gov?.name ?? 'Steward'} established ${name} under your Crown.`, gov ? [gov.id] : [], true);
}

export function updateVassalSettings(state: WorldState, id: string, mandate: TownMandate, tributeRate: number) {
  const s = state.settlements.find((x) => x.id === id);
  if (s) {
    s.mandate = mandate;
    s.tributeRate = clamp(tributeRate, 0, 30);
  }
}

export function raiseArmySquad(state: WorldState, name: string) {
  if (state.resources.gold < 25 || state.resources.weapons < 2) return;
  state.resources.gold -= 25;
  state.resources.weapons -= 2;
  const cap = state.settlements.find((s) => s.kind === 'capital')!;
  state.armies.push({
    id: `arm-${Date.now()}`,
    name: name || `${state.villageName} Levy`,
    soldiers: 12,
    strength: 45,
    x: cap.x,
    y: cap.y,
    targetSettlementId: null,
    status: 'garrisoned',
  });
  addChronicle(state, 'war', `Army Raised: ${name}`, `A new levy squad marshaled at ${state.villageName}.`, []);
}

export function marchArmy(state: WorldState, armyId: string, targetId: string) {
  const a = state.armies.find((x) => x.id === armyId);
  if (a) {
    a.targetSettlementId = targetId;
    a.status = 'marching';
  }
}

export function resolveSiege(state: WorldState, armyId: string, mode: 'auto' | 'live') {
  const a = state.armies.find((x) => x.id === armyId);
  if (!a || !a.targetSettlementId) return;
  const target = state.settlements.find((s) => s.id === a.targetSettlementId);
  if (!target) return;

  if (mode === 'live') {
    // Spawn raiders at edge of 64x48 map for live pixel-art skirmish!
    for (let i = 0; i < 4; i++) {
      state.wildlife.push({
        id: `raider-${Date.now()}-${i}`,
        kind: 'raider',
        x: 5 + i * 2,
        y: 24,
        health: 75,
        state: 'hunting',
      });
    }
    state.pendingVictorySettlementId = target.id;
    a.status = 'garrisoned';
    a.targetSettlementId = null;
    addChronicle(state, 'war', `Live Skirmish vs ${target.name}!`, `Enemy raiders from ${target.name} clashed with your defenders!`, [], true);
    return;
  }

  const win = a.strength + Math.random() * 25 >= target.defense;
  if (win) {
    state.pendingVictorySettlementId = target.id;
    a.status = 'garrisoned';
    a.targetSettlementId = null;
    soundEngine.playMilestone();
  } else {
    a.soldiers = Math.max(3, a.soldiers - 5);
    a.strength = Math.max(15, a.strength - 15);
    a.status = 'garrisoned';
    a.targetSettlementId = null;
    addChronicle(state, 'war', `Siege Repulsed at ${target.name}`, `${a.name} was forced to retreat from ${target.name}.`, [], true);
  }
}

export function applyVictoryChoice(state: WorldState, choice: 'execute_replace' | 'force_tribute' | 'annex') {
  const target = state.settlements.find((s) => s.id === state.pendingVictorySettlementId);
  if (!target) return;

  if (choice === 'execute_replace') {
    target.kind = 'vassal';
    target.governorName = 'Loyal Warden';
    target.loyalty = 85;
    target.color = '#10b981';
    addChronicle(state, 'war', `${target.name} Pacified`, `The rebel lord was executed and replaced by a Loyal Warden.`, [], true);
  } else if (choice === 'force_tribute') {
    target.kind = 'vassal';
    target.tributeRate = 20;
    target.loyalty = 65;
    target.color = '#10b981';
    state.resources.gold += 40;
    addChronicle(state, 'war', `${target.name} Forced into Vassalage`, `${target.name} bent the knee and paid 40 Gold in war reparations.`, [], true);
  } else if (choice === 'annex') {
    state.resources.gold += 60;
    state.resources.wood += 25;
    state.settlements = state.settlements.filter((s) => s.id !== target.id);
    addChronicle(state, 'war', `${target.name} Annexed`, `${target.name} was absorbed directly into ${state.villageName}'s Crown.`, [], true);
  }
  state.pendingVictorySettlementId = null;
}

export function startPlot(state: WorldState, type: PlotType, targetSettlementId: string) {
  const target = state.settlements.find((s) => s.id === targetSettlementId);
  if (!target || state.resources.gold < 20) return;
  state.resources.gold -= 20;
  state.plots.push({
    id: `plt-${Date.now()}`,
    type,
    targetSettlementId,
    targetName: target.name,
    progress: 0,
    successChance: type === 'assassinate' ? 55 : 75,
  });
}

export function triggerSandboxEvent(
  state: WorldState,
  event: 'wolf_pack' | 'cold_snap' | 'harvest_blessing' | 'rumor_storm'
) {
  if (event === 'wolf_pack') {
    for (let i = 0; i < 2; i++) {
      state.wildlife.push({ id: `wolf-sb-${Date.now()}-${i}`, kind: 'wolf', x: 4 + i * 2, y: 6, health: 65, state: 'hunting' });
    }
    state.wolfThreat = 90;
  } else if (event === 'cold_snap') {
    state.weather = 'cold_snap';
  } else if (event === 'harvest_blessing') {
    state.resources.food += 30;
    state.resources.wood += 25;
    state.resources.gold += 50;
  } else if (event === 'rumor_storm') {
    const active = state.villagers.filter((v) => v.alive && !v.exiled);
    if (active.length >= 1) {
      const a = active[Math.floor(Math.random() * active.length)];
      spawnRumor(state, a, 'betrayal', `${a.name} was spotted whispering at Whispering Stones at midnight.`, -18, false);
    }
  }
}

export function updateVillagerSchedule(state: WorldState, villagerId: string | 'all', hour: number, act: ScheduleActivity) {
  for (const v of state.villagers) {
    if (villagerId === 'all' || v.id === villagerId) {
      v.schedule[hour] = act;
    }
  }
}
