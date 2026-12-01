import {
  ChronicleEntry,
  DreamType,
  FearType,
  JobType,
  Keepsake,
  Landmark,
  ReplayFrame,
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

const VILLAGE_NAMES = [
  'Oakhaven',
  'Ashford',
  'Emberbrook',
  'Thornhollow',
  'Mistvale',
  'Stonehearth',
  'Cinderford',
];

const FIRST_NAMES = [
  'Kael',
  'Mira',
  'Dorian',
  'Lyra',
  'Theron',
  'Sera',
  'Garrick',
  'Nia',
  'Vance',
  'Elara',
  'Rowan',
  'Bram',
  'Freya',
  'Cyrus',
  'Talia',
  'Orin',
];

const KEEPSAKE_TEMPLATES = [
  { name: 'Carved Wolf Fang', origin: 'Whittled during a winter survival trek.' },
  { name: 'Amber Hearthstone', origin: 'Warm to the touch, passed down through three elders.' },
  { name: 'Silver Astrolabe Shard', origin: 'Found half-buried near the Whispering Stones.' },
  { name: 'Woven Cedar Charm', origin: 'Braided from the first sapling of a lost grove.' },
  { name: 'Obsidian Flint', origin: 'Strikes blue sparks even in damp rain.' },
  { name: 'Painted Sparrow Feather', origin: 'A token of a childhood promise.' },
  { name: 'Brass Compass Ring', origin: 'Always points slightly off-north.' },
  { name: 'Runed River Pebble', origin: 'Smoothed by a thousand seasons of current.' },
  { name: 'Dried Sunblossom', origin: 'Pressed inside bark before the great frost.' },
  { name: 'Iron Signet', origin: 'Bears the crest of a forgotten valley.' },
];

const SKIN_TONES = ['#f5d0b5', '#e5b899', '#d29972', '#a86b47', '#7a492e'];
const HAIR_COLORS = ['#1c1917', '#451a03', '#78350f', '#b45309', '#d97706', '#d6d3d1', '#7f1d1d'];
const TUNIC_COLORS = ['#b45309', '#15803d', '#1d4ed8', '#7e22ce', '#be123c', '#0f766e', '#a16207', '#4338ca'];
const CLOAK_COLORS = ['#44403c', '#365314', '#1e3a8a', '#581c87', '#881337', '#292524'];
const HAIR_STYLES: VillagerAppearance['hairStyle'][] = ['short', 'long', 'braid', 'bald', 'mohawk'];
const TEMPERAMENTS: TemperamentType[] = ['Stoic', 'Mercurial', 'Gentle', 'Fierce', 'Curious', 'Suspicious'];
const FEARS: FearType[] = ['darkness', 'fire', 'wolves', 'isolation'];
const DREAMS: DreamType[] = ['grand_hall', 'elder', 'master_hunter', 'great_chronicle', 'sacred_grove'];

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomWorldview(): Worldview {
  return {
    traditionVsCuriosity: randInt(-85, 85),
    generosityVsAmbition: randInt(-85, 85),
    harmonyVsCourage: randInt(-85, 85),
    natureVsIndustry: randInt(-85, 85),
  };
}

export function createReplayFrame(state: WorldState, caption: string, highlightType: ChronicleEntry['type']): ReplayFrame {
  const elder = state.villagers.find((v) => v.id === state.elderId);
  return {
    id: `rf-${state.day}-${state.tickInDay}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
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
    activeLawCount: state.laws.filter((l) => l.active).length,
  };
}

export function generateWorld(): WorldState {
  const width = 36;
  const height = 24;
  const tiles: Tile[] = [];

  // River path along x ~ 26..29
  const riverCenterX: number[] = [];
  let rx = 27;
  for (let y = 0; y < height; y++) {
    rx += randInt(-1, 1);
    rx = Math.max(24, Math.min(31, rx));
    riverCenterX.push(rx);
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const distToCenter = Math.hypot(x - 14, y - 12);
      const distToRiver = Math.abs(x - riverCenterX[y]);

      let type: TileType = 'grass';
      let resourceAmount = 0;
      let maxResource = 0;
      let fertility = randInt(45, 75);

      if (distToRiver <= 1) {
        type = 'water';
        fertility = 0;
      } else if (distToRiver === 2 && Math.random() < 0.65) {
        type = 'sand';
        fertility = 20;
      } else if (distToCenter < 4.5) {
        type = Math.random() < 0.35 ? 'fertile' : 'grass';
        fertility = randInt(70, 95);
      } else {
        const roll = Math.random();
        if (roll < 0.28) {
          type = 'forest';
          resourceAmount = randInt(4, 7);
          maxResource = 7;
        } else if (roll < 0.38) {
          type = 'berries';
          resourceAmount = randInt(3, 6);
          maxResource = 6;
        } else if (roll < 0.44 && (x < 8 || y < 5 || y > 19)) {
          type = 'stone';
          resourceAmount = randInt(5, 9);
          maxResource = 9;
        } else if (roll < 0.52) {
          type = 'fertile';
          fertility = randInt(75, 100);
        }
      }

      tiles.push({
        x,
        y,
        type,
        resourceAmount,
        maxResource,
        designation: null,
        fertility,
        landmarkId: null,
      });
    }
  }

  // Place 4 Named Landmarks
  const landmarks: Landmark[] = [
    {
      id: 'lm-oak',
      name: 'The Elder Oak',
      type: 'ancient_oak',
      x: 7,
      y: 7,
      sacredness: 85,
      namedBy: 'Founders',
    },
    {
      id: 'lm-stones',
      name: 'Whispering Stones',
      type: 'whispering_stones',
      x: 6,
      y: 18,
      sacredness: 75,
      namedBy: 'Founders',
    },
    {
      id: 'lm-ford',
      name: 'Silver Ford',
      type: 'river_ford',
      x: riverCenterX[12],
      y: 12,
      sacredness: 50,
      namedBy: 'Founders',
    },
    {
      id: 'lm-clearing',
      name: 'Sunlit Commons',
      type: 'sunlit_clearing',
      x: 14,
      y: 12,
      sacredness: 60,
      namedBy: 'Founders',
    },
  ];

  for (const lm of landmarks) {
    const idx = lm.y * width + lm.x;
    if (tiles[idx]) {
      tiles[idx].landmarkId = lm.id;
      if (lm.type === 'ancient_oak') {
        tiles[idx].type = 'forest';
        tiles[idx].resourceAmount = 10;
        tiles[idx].maxResource = 10;
      } else if (lm.type === 'whispering_stones') {
        tiles[idx].type = 'stone';
        tiles[idx].resourceAmount = 10;
        tiles[idx].maxResource = 10;
      } else if (lm.type === 'sunlit_clearing') {
        tiles[idx].type = 'fertile';
        tiles[idx].resourceAmount = 0;
      }
    }
  }

  // Initial Campfire at center
  const structures: Structure[] = [
    {
      id: 'str-campfire-0',
      type: 'campfire',
      x: 14,
      y: 12,
      built: true,
      progress: 100,
      integrity: 100,
      builderId: null,
    },
  ];

  // 10 Unique Villagers (2 per job initially)
  const names = shuffle(FIRST_NAMES).slice(0, 10);
  const jobs: JobType[] = [
    'forager',
    'forager',
    'woodcutter',
    'woodcutter',
    'builder',
    'builder',
    'hunter',
    'hunter',
    'chronicler',
    'chronicler',
  ];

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

    const angle = (i / 10) * Math.PI * 2;
    const vx = Math.round(14 + Math.cos(angle) * 2.2);
    const vy = Math.round(12 + Math.sin(angle) * 2.2);

    const skills: Record<JobType, number> = {
      forager: randInt(2, 6),
      woodcutter: randInt(2, 6),
      builder: randInt(2, 6),
      hunter: randInt(2, 6),
      chronicler: randInt(2, 6),
    };
    skills[job] = randInt(7, 12);

    return {
      id,
      name,
      age: randInt(19, 54),
      job,
      temperament: pick(TEMPERAMENTS),
      fear: pick(FEARS),
      dream: pick(DREAMS),
      dreamFulfilled: false,
      worldview: randomWorldview(),
      appearance: {
        skin: pick(SKIN_TONES),
        hairColor: pick(HAIR_COLORS),
        hairStyle: pick(HAIR_STYLES),
        tunicColor: TUNIC_COLORS[i % TUNIC_COLORS.length],
        cloakColor: pick(CLOAK_COLORS),
      },
      keepsakeId: ksId,
      x: vx,
      y: vy,
      targetX: null,
      targetY: null,
      health: 100,
      hunger: randInt(75, 95),
      energy: randInt(80, 100),
      warmth: randInt(75, 95),
      spirit: randInt(65, 90),
      alive: true,
      exiled: false,
      skills,
      prestige: randInt(5, 20),
      reputation: 'Unknown',
      cliqueId: null,
      currentAction: 'Settling into camp',
      thoughtBubble: null,
      thoughtTimer: 0,
      carrying: null,
      actionCooldown: 0,
      relationships: {},
      knownRumorIds: [],
      lawViolations: 0,
    };
  });

  // Seed initial pairwise relationships with slight natural chemistry based on worldview similarity
  for (const a of villagers) {
    for (const b of villagers) {
      if (a.id === b.id) continue;
      const diff =
        Math.abs(a.worldview.traditionVsCuriosity - b.worldview.traditionVsCuriosity) +
        Math.abs(a.worldview.generosityVsAmbition - b.worldview.generosityVsAmbition) +
        Math.abs(a.worldview.harmonyVsCourage - b.worldview.harmonyVsCourage) +
        Math.abs(a.worldview.natureVsIndustry - b.worldview.natureVsIndustry);
      const baseTrust = Math.round(25 - diff / 14 + randInt(-10, 10));
      a.relationships[b.id] = {
        targetId: b.id,
        trust: Math.max(-40, Math.min(45, baseTrust)),
        respect: randInt(-10, 25),
        bondType: baseTrust > 24 ? 'friend' : 'neutral',
        memories: [],
      };
    }
  }

  // Initial Wildlife
  const wildlife: Wildlife[] = [];
  for (let i = 0; i < 6; i++) {
    wildlife.push({
      id: `deer-${i + 1}`,
      kind: 'deer',
      x: randInt(2, 22),
      y: randInt(2, 21),
      health: 40,
      state: 'wandering',
      targetId: null,
    });
  }
  wildlife.push({
    id: 'wolf-1',
    kind: 'wolf',
    x: 3,
    y: 3,
    health: 60,
    state: 'wandering',
    targetId: null,
  });

  const villageName = pick(VILLAGE_NAMES);
  const initialChronicle: ChronicleEntry[] = [
    {
      id: 'chr-0',
      day: 1,
      timeOfDay: 'dawn',
      type: 'milestone',
      title: `Founding of ${villageName}`,
      text: `Ten wanderers lit the first hearth at Sunlit Commons, each carrying a personal keepsake, secret fears, and competing visions for how ${villageName} should be ruled.`,
      involvedIds: villagers.map((v) => v.id),
    },
  ];

  const state: WorldState = {
    width,
    height,
    day: 1,
    tickInDay: 0,
    timeOfDay: 'dawn',
    weather: 'clear',
    villageName,
    elderId: villagers[0].id,
    ecologyHealth: 85,
    wolfThreat: 15,
    tiles,
    structures,
    landmarks,
    villagers,
    wildlife,
    keepsakes,
    rumors: [],
    cliques: [],
    laws: [],
    chronicle: initialChronicle,
    replayFrames: [],
    resources: {
      food: 28,
      wood: 22,
      stone: 8,
      herbs: 6,
      tools: 3,
    },
  };

  state.replayFrames.push(
    createReplayFrame(state, `Day 1 (Dawn): Ten founders light the first hearth at ${villageName}.`, 'milestone')
  );

  return state;
}
