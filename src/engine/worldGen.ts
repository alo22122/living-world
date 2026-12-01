import {
  ChronicleEntry,
  DreamType,
  FearType,
  JobType,
  Keepsake,
  Landmark,
  RegionSettlement,
  ReplayFrame,
  ScenarioId,
  ScheduleActivity,
  Structure,
  TemperamentType,
  Tile,
  TileType,
  Villager,
  VillagerAppearance,
  Wildlife,
  WorldState,
  Worldview,
} from '../types/world';
import { SeededRNG } from './prng';

const VILLAGE_NAMES = ['Oakhaven', 'Ashford', 'Emberbrook', 'Thornhollow', 'Mistvale', 'Stonehearth', 'Cinderford'];
const REALM_NAMES = ['Highwatch', 'Frostmere', 'Silverwood', 'Ironcrest', 'Sunspire'];
const FIRST_NAMES = [
  'Kael', 'Mira', 'Dorian', 'Lyra', 'Theron', 'Sera', 'Garrick', 'Nia',
  'Vance', 'Elara', 'Rowan', 'Bram', 'Freya', 'Cyrus', 'Talia', 'Orin',
];

const KEEPSAKE_TEMPLATES = [
  { name: 'Carved Wolf Fang', origin: 'Whittled during a winter survival trek.' },
  { name: 'Amber Hearthstone', origin: 'Warm to the touch, passed down through elders.' },
  { name: 'Silver Astrolabe Shard', origin: 'Found half-buried near the Whispering Stones.' },
  { name: 'Woven Cedar Charm', origin: 'Braided from the first sapling of a lost grove.' },
  { name: 'Obsidian Flint', origin: 'Strikes blue sparks even in damp rain.' },
  { name: 'Painted Sparrow Feather', origin: 'A token of a childhood promise.' },
];

const SKIN_TONES = ['#f5d0b5', '#e5b899', '#d29972', '#a86b47', '#7a492e'];
const HAIR_COLORS = ['#1c1917', '#451a03', '#78350f', '#b45309', '#d97706', '#d6d3d1', '#7f1d1d'];
const TUNIC_COLORS = ['#d97706', '#16a34a', '#2563eb', '#9333ea', '#e11d48', '#0d9488'];
const CLOAK_COLORS = ['#44403c', '#365314', '#1e3a8a', '#581c87', '#881337'];
const HAIR_STYLES: VillagerAppearance['hairStyle'][] = ['short', 'long', 'braid', 'bald', 'mohawk'];
const TEMPERAMENTS: TemperamentType[] = ['Stoic', 'Mercurial', 'Gentle', 'Fierce', 'Curious', 'Suspicious'];
const FEARS: FearType[] = ['darkness', 'fire', 'wolves', 'isolation'];
const DREAMS: DreamType[] = ['grand_hall', 'elder', 'master_hunter', 'sacred_grove', 'dynasty'];

export function createDefaultSchedule(): ScheduleActivity[] {
  // Hours 0..5 sleep, 6..16 work, 17..19 hearth, 20..21 free, 22..23 sleep
  return Array.from({ length: 24 }, (_, h) => {
    if (h < 6 || h >= 22) return 'sleep';
    if (h >= 17 && h <= 19) return 'hearth';
    if (h >= 20) return 'free';
    return 'work';
  });
}

export function createReplayFrame(
  state: WorldState,
  caption: string,
  highlightType: ChronicleEntry['type']
): ReplayFrame {
  const elder = state.villagers.find((v) => v.id === state.elderId);
  return {
    id: `rf-${state.day}-${state.tickInDay}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
    season: state.season,
    timeOfDay: state.timeOfDay,
    weather: state.weather,
    caption,
    highlightType,
    tiles: state.tiles.map((t) => ({ type: t.type, resourceAmount: t.resourceAmount })),
    structures: state.structures.map((s) => ({ type: s.type, x: s.x, y: s.y, built: s.built })),
    villagers: state.villagers.map((v) => {
      const clique = state.cliques.find((c) => c.id === v.cliqueId);
      return {
        id: v.id,
        name: v.name,
        x: v.x,
        y: v.y,
        job: v.job,
        alive: v.alive,
        exiled: v.exiled,
        cliqueColor: clique ? clique.color : null,
        tunicColor: v.appearance.tunicColor,
        reputation: v.reputation,
      };
    }),
    resources: { ...state.resources },
    elderName: elder ? elder.name : null,
    realmTier: state.realmTier,
    vassalCount: state.settlements.filter((s) => s.kind === 'vassal').length,
  };
}

export function generateWorld(seed = 'OAK-7742', scenario: ScenarioId = 'wanderers'): WorldState {
  const rng = new SeededRNG(seed);
  const width = 64;
  const height = 48;
  const tiles: Tile[] = [];

  const cx = 26;
  const cy = 24;

  // Winding River around x ~ 44..48
  const riverCenterX: number[] = [];
  let rx = 45;
  for (let y = 0; y < height; y++) {
    rx += rng.int(-1, 1);
    rx = Math.max(40, Math.min(52, rx));
    riverCenterX.push(rx);
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const distToCenter = Math.hypot(x - cx, y - cy);
      const distToRiver = Math.abs(x - riverCenterX[y]);

      let type: TileType = 'grass';
      let resourceAmount = 0;
      let maxResource = 0;
      let fertility = rng.int(45, 78);

      if (distToRiver <= 1) {
        type = 'water';
        fertility = 0;
      } else if (distToRiver === 2 && rng.next() < 0.7) {
        type = 'sand';
        fertility = 20;
      } else if (distToCenter < 6) {
        type = rng.next() < 0.4 ? 'fertile' : 'grass';
        fertility = rng.int(75, 98);
      } else {
        const roll = rng.next();
        if (roll < 0.29) {
          type = 'forest';
          resourceAmount = rng.int(5, 8);
          maxResource = 8;
        } else if (roll < 0.37) {
          type = 'berries';
          resourceAmount = rng.int(4, 7);
          maxResource = 7;
        } else if (roll < 0.43 && (x < 12 || y < 8 || y > 40 || x > 54)) {
          type = 'stone';
          resourceAmount = rng.int(6, 10);
          maxResource = 10;
        } else if (roll < 0.52) {
          type = 'fertile';
          fertility = rng.int(75, 100);
        }
      }

      tiles.push({
        x,
        y,
        type,
        resourceAmount,
        maxResource,
        cropGrowth: 0,
        designation: null,
        fertility,
        landmarkId: null,
      });
    }
  }

  const landmarks: Landmark[] = [
    { id: 'lm-oak', name: 'The Elder Oak', type: 'ancient_oak', x: 14, y: 14, sacredness: 85, namedBy: 'Founders' },
    { id: 'lm-stones', name: 'Whispering Stones', type: 'whispering_stones', x: 12, y: 36, sacredness: 75, namedBy: 'Founders' },
    { id: 'lm-ford', name: 'Silver Ford', type: 'river_ford', x: riverCenterX[cy], y: cy, sacredness: 50, namedBy: 'Founders' },
    { id: 'lm-clearing', name: 'Sunlit Commons', type: 'sunlit_clearing', x: cx, y: cy, sacredness: 60, namedBy: 'Founders' },
  ];

  for (const lm of landmarks) {
    const idx = lm.y * width + lm.x;
    if (tiles[idx]) {
      tiles[idx].landmarkId = lm.id;
      if (lm.type === 'ancient_oak') {
        tiles[idx].type = 'forest';
        tiles[idx].resourceAmount = 12;
        tiles[idx].maxResource = 12;
      } else if (lm.type === 'whispering_stones') {
        tiles[idx].type = 'stone';
        tiles[idx].resourceAmount = 12;
        tiles[idx].maxResource = 12;
      } else if (lm.type === 'sunlit_clearing') {
        tiles[idx].type = 'fertile';
        tiles[idx].resourceAmount = 0;
      }
    }
  }

  const structures: Structure[] = [
    { id: 'str-campfire-0', type: 'campfire', x: cx, y: cy, built: true, progress: 100, integrity: 100 },
    { id: 'str-stockpile-0', type: 'stockpile', x: cx + 2, y: cy, built: true, progress: 100, integrity: 100 },
  ];

  // 4 Starting Founders!
  const names = rng.shuffle(FIRST_NAMES).slice(0, 4);
  const jobs: JobType[] = ['forager', 'woodcutter', 'builder', 'hunter'];
  const keepsakes: Keepsake[] = [];

  const villagers: Villager[] = names.map((name, i) => {
    const id = `vil-${i + 1}`;
    const job = jobs[i];
    const ksTemplate = KEEPSAKE_TEMPLATES[i % KEEPSAKE_TEMPLATES.length];
    const ksId = `ks-${i + 1}`;
    keepsakes.push({
      id: ksId,
      name: ksTemplate.name,
      originStory: ksTemplate.origin,
      ownerId: id,
      holderId: id,
    });

    const worldview: Worldview = {
      traditionVsCuriosity: rng.int(-85, 85),
      generosityVsAmbition: scenario === 'exiled_nobles' ? rng.int(10, 85) : rng.int(-85, 85),
      harmonyVsCourage: rng.int(-85, 85),
      natureVsIndustry: rng.int(-85, 85),
    };

    const skills: Record<JobType, number> = {
      forager: rng.int(2, 6),
      woodcutter: rng.int(2, 6),
      builder: rng.int(2, 6),
      hunter: rng.int(2, 6),
      healer: rng.int(2, 5),
      soldier: rng.int(2, 5),
    };
    skills[job] = rng.int(8, 13);

    return {
      id,
      name,
      age: rng.int(20, 36),
      ageStage: 'adult',
      parentIds: [],
      spouseId: null,
      job,
      temperament: rng.pick(TEMPERAMENTS),
      fear: rng.pick(FEARS),
      dream: rng.pick(DREAMS),
      dreamFulfilled: false,
      worldview,
      appearance: {
        skin: rng.pick(SKIN_TONES),
        hairColor: rng.pick(HAIR_COLORS),
        hairStyle: rng.pick(HAIR_STYLES),
        tunicColor: TUNIC_COLORS[i % TUNIC_COLORS.length],
        cloakColor: rng.pick(CLOAK_COLORS),
      },
      keepsakeId: ksId,
      schedule: createDefaultSchedule(),
      x: cx + (i % 2 === 0 ? -1 : 1) * 2,
      y: cy + (i < 2 ? -1 : 1) * 2,
      path: [],
      task: null,
      health: 100,
      hunger: 85,
      energy: 90,
      warmth: 90,
      spirit: 80,
      injury: 'none',
      alive: true,
      exiled: false,
      skills,
      prestige: scenario === 'exiled_nobles' ? rng.int(20, 35) : rng.int(8, 18),
      reputation: 'Unknown',
      cliqueId: null,
      currentAction: 'Settling camp',
      thoughtBubble: null,
      thoughtTimer: 0,
      carrying: null,
      actionCooldown: 0,
      relationships: {},
      knownRumorIds: [],
      lawViolations: 0,
    };
  });

  // Seed initial relationships
  for (let i = 0; i < villagers.length; i++) {
    for (let j = 0; j < villagers.length; j++) {
      if (i === j) continue;
      const a = villagers[i];
      const b = villagers[j];
      let baseTrust = rng.int(-5, 25);
      if (scenario === 'blood_feud' && ((i === 0 && j === 1) || (i === 1 && j === 0))) {
        baseTrust = -65;
      }
      a.relationships[b.id] = {
        targetId: b.id,
        trust: baseTrust,
        respect: rng.int(0, 20),
        bondType: baseTrust <= -60 ? 'blood_feud' : baseTrust >= 20 ? 'friend' : 'neutral',
        memories: [],
      };
    }
  }

  // Wildlife
  const wildlife: Wildlife[] = [];
  for (let i = 0; i < 10; i++) {
    wildlife.push({
      id: `deer-${i + 1}`,
      kind: 'deer',
      x: rng.int(4, 38),
      y: rng.int(4, 42),
      health: 40,
      state: 'wandering',
    });
  }
  for (let i = 0; i < 2; i++) {
    wildlife.push({
      id: `wolf-${i + 1}`,
      kind: 'wolf',
      x: rng.int(4, 12),
      y: rng.int(4, 12),
      health: 65,
      state: 'wandering',
    });
  }

  const villageName = rng.pick(VILLAGE_NAMES);
  const startSeason = scenario === 'harsh_frost' ? 'Winter' : 'Spring';

  // Empire Map: Capital + 3 Neighboring AI Realms
  const aiNames = rng.shuffle(REALM_NAMES).slice(0, 3);
  const settlements: RegionSettlement[] = [
    {
      id: 'set-capital',
      name: villageName,
      kind: 'capital',
      x: 48,
      y: 52,
      population: 4,
      governorName: villagers[0].name,
      governorId: villagers[0].id,
      loyalty: 100,
      tributeRate: 0,
      mandate: 'balanced',
      defense: 15,
      relation: 100,
      tradePact: false,
      color: '#f59e0b',
    },
    {
      id: 'set-ai-1',
      name: aiNames[0],
      kind: 'ai_realm',
      x: 20,
      y: 26,
      population: 14,
      governorName: 'Lord Cedric',
      governorId: null,
      loyalty: 60,
      tributeRate: 0,
      mandate: 'timber_stone',
      defense: 30,
      relation: 25,
      tradePact: false,
      color: '#3b82f6',
    },
    {
      id: 'set-ai-2',
      name: aiNames[1],
      kind: 'ai_realm',
      x: 78,
      y: 28,
      population: 18,
      governorName: 'Lady Vespera',
      governorId: null,
      loyalty: 50,
      tributeRate: 0,
      mandate: 'trade_hub',
      defense: 35,
      relation: 10,
      tradePact: false,
      color: '#ec4899',
    },
    {
      id: 'set-ai-3',
      name: aiNames[2],
      kind: 'ai_realm',
      x: 74,
      y: 78,
      population: 16,
      governorName: 'Warlord Torin',
      governorId: null,
      loyalty: 40,
      tributeRate: 0,
      mandate: 'fortress',
      defense: 45,
      relation: -20,
      tradePact: false,
      color: '#ef4444',
    },
  ];

  const state: WorldState = {
    seed,
    scenario,
    width,
    height,
    day: 1,
    year: 1,
    season: startSeason,
    tickInDay: 60, // Start at 6am dawn/morning work
    hour: 6,
    timeOfDay: 'dawn',
    weather: scenario === 'harsh_frost' ? 'cold_snap' : 'clear',
    villageName,
    realmTier: 'camp',
    crownAuthority: 45,
    elderId: villagers[0].id,
    ecologyHealth: 88,
    wolfThreat: 18,
    tiles,
    structures,
    landmarks,
    villagers,
    wildlife,
    keepsakes,
    rumors: [],
    cliques: [],
    laws: [],
    chronicle: [
      {
        id: 'chr-0',
        day: 1,
        timeOfDay: 'dawn',
        type: 'milestone',
        title: `Founding of ${villageName} (${scenario.replace('_', ' ')})`,
        text: `Four founders lit the first hearth at Sunlit Commons (Seed: ${seed}). From this humble camp, a future realm will rise.`,
        involvedIds: villagers.map((v) => v.id),
      },
    ],
    replayFrames: [],
    resources: {
      food: scenario === 'harsh_frost' ? 24 : 30,
      wood: 28,
      stone: 12,
      herbs: 8,
      tools: 3,
      gold: scenario === 'exiled_nobles' ? 120 : 40,
      weapons: 2,
    },
    settlements,
    armies: [],
    plots: [],
    pendingVictorySettlementId: null,
  };

  state.replayFrames.push(
    createReplayFrame(state, `Year 1 ${startSeason}, Day 1: Four founders establish ${villageName}.`, 'milestone')
  );

  return state;
}
