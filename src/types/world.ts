export type JobType = 'forager' | 'woodcutter' | 'builder' | 'hunter' | 'healer' | 'soldier';

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';
export type SeasonType = 'Spring' | 'Summer' | 'Autumn' | 'Winter';
export type WeatherType = 'clear' | 'rain' | 'storm' | 'cold_snap';

export type RealmTier = 'camp' | 'settlement' | 'town' | 'city' | 'kingdom' | 'empire';
export type ScenarioId = 'wanderers' | 'exiled_nobles' | 'harsh_frost' | 'blood_feud';
export type ScheduleActivity = 'work' | 'hearth' | 'sleep' | 'free';

export type TileType =
  | 'grass'
  | 'forest'
  | 'berries'
  | 'water'
  | 'stone'
  | 'fertile'
  | 'sand'
  | 'crop';

export type StructureType =
  | 'campfire'
  | 'hut'
  | 'stone_house'
  | 'granary'
  | 'workshop'
  | 'infirmary'
  | 'shrine'
  | 'tavern'
  | 'palisade'
  | 'watchtower'
  | 'bridge'
  | 'stockpile'
  | 'grave';

export type DesignationType = 'chop' | 'forage' | 'mine' | 'farm';

export type LandmarkType =
  | 'ancient_oak'
  | 'whispering_stones'
  | 'river_ford'
  | 'sunlit_clearing';

export type PublicReputation =
  | 'Unknown'
  | 'Hero'
  | 'Peacemaker'
  | 'Wise'
  | 'Hoarder'
  | 'Thief'
  | 'Reckless'
  | 'Outcast';

export type BondType =
  | 'neutral'
  | 'friend'
  | 'spouse'
  | 'blood_oath'
  | 'rival'
  | 'blood_feud';

export type FearType = 'darkness' | 'fire' | 'wolves' | 'isolation';
export type DreamType = 'grand_hall' | 'elder' | 'master_hunter' | 'sacred_grove' | 'dynasty';
export type TemperamentType = 'Stoic' | 'Mercurial' | 'Gentle' | 'Fierce' | 'Curious' | 'Suspicious';
export type InjuryType = 'none' | 'wolf_bite' | 'frostbite' | 'marsh_fever';

export type RumorCategory =
  | 'heroism'
  | 'theft'
  | 'hoarding'
  | 'kindness'
  | 'sacrilege'
  | 'bravery'
  | 'betrayal';

export type LawType =
  | 'share_harvest'
  | 'protect_grove'
  | 'night_watch'
  | 'banish_hoarders'
  | 'hearth_festival';

export type TownMandate = 'balanced' | 'food_basket' | 'timber_stone' | 'fortress' | 'trade_hub';
export type PlotType = 'fabricate_rumor' | 'bribe_vassal' | 'assassinate' | 'political_marriage';

export interface Worldview {
  traditionVsCuriosity: number;
  generosityVsAmbition: number;
  harmonyVsCourage: number;
  natureVsIndustry: number;
}

export interface Keepsake {
  id: string;
  name: string;
  originStory: string;
  ownerId: string;
  holderId: string;
}

export interface VillagerAppearance {
  skin: string;
  hairColor: string;
  hairStyle: 'short' | 'long' | 'braid' | 'bald' | 'mohawk';
  tunicColor: string;
  cloakColor: string;
}

export interface SocialMemory {
  day: number;
  summary: string;
  trustDelta: number;
  respectDelta: number;
}

export interface Relationship {
  targetId: string;
  trust: number;
  respect: number;
  bondType: BondType;
  memories: SocialMemory[];
}

export interface Rumor {
  id: string;
  subjectId: string;
  originatorId: string;
  category: RumorCategory;
  truthful: boolean;
  mutationCount: number;
  text: string;
  knownBy: string[];
  dayCreated: number;
  opinionImpact: number;
}

export interface VillagerTask {
  id: string;
  kind: 'forage' | 'chop' | 'mine' | 'build' | 'farm' | 'hunt' | 'heal' | 'haul' | 'craft' | 'rest' | 'warm' | 'eat' | 'hearth' | 'patrol';
  targetX: number;
  targetY: number;
  stage: 'walk' | 'work' | 'haul';
  lockTicks: number;
  structureId?: string;
}

export interface Villager {
  id: string;
  name: string;
  age: number;
  ageStage: 'youth' | 'adult' | 'elder';
  parentIds: string[];
  spouseId: string | null;
  job: JobType;
  temperament: TemperamentType;
  fear: FearType;
  dream: DreamType;
  dreamFulfilled: boolean;
  worldview: Worldview;
  appearance: VillagerAppearance;
  keepsakeId: string | null;
  schedule: ScheduleActivity[]; // length 24

  x: number;
  y: number;
  path: { x: number; y: number }[];
  task: VillagerTask | null;

  health: number;
  hunger: number;
  energy: number;
  warmth: number;
  spirit: number;
  injury: InjuryType;
  alive: boolean;
  exiled: boolean;

  skills: Record<JobType, number>;
  prestige: number;
  reputation: PublicReputation;
  cliqueId: string | null;

  currentAction: string;
  thoughtBubble: string | null;
  thoughtTimer: number;
  carrying: { type: 'food' | 'wood' | 'stone' | 'herbs'; amount: number } | null;
  actionCooldown: number;

  relationships: Record<string, Relationship>;
  knownRumorIds: string[];
  lawViolations: number;
}

export interface Tile {
  x: number;
  y: number;
  type: TileType;
  resourceAmount: number;
  maxResource: number;
  cropGrowth: number; // 0-100
  designation: DesignationType | null;
  fertility: number;
  landmarkId: string | null;
}

export interface Structure {
  id: string;
  type: StructureType;
  x: number;
  y: number;
  built: boolean;
  progress: number;
  integrity: number;
  label?: string; // e.g. Grave inscription
}

export interface Landmark {
  id: string;
  name: string;
  type: LandmarkType;
  x: number;
  y: number;
  sacredness: number;
  namedBy: string;
}

export interface Wildlife {
  id: string;
  kind: 'deer' | 'wolf' | 'raider';
  x: number;
  y: number;
  health: number;
  state: 'wandering' | 'fleeing' | 'hunting';
}

export interface Clique {
  id: string;
  name: string;
  color: string;
  dominantAxis: string;
  leaderId: string;
  memberIds: string[];
}

export interface VillageLaw {
  id: string;
  type: LawType;
  title: string;
  description: string;
  active: boolean;
  enactedDay: number;
  enactedBy: string;
}

export interface ChronicleEntry {
  id: string;
  day: number;
  timeOfDay: TimeOfDay;
  type: 'event' | 'rumor' | 'law' | 'politics' | 'ecology' | 'tragedy' | 'milestone' | 'war';
  title: string;
  text: string;
  involvedIds: string[];
}

export interface RegionSettlement {
  id: string;
  name: string;
  kind: 'capital' | 'vassal' | 'ai_realm' | 'rebel';
  x: number; // 0..100 on Empire Map
  y: number; // 0..100 on Empire Map
  population: number;
  governorName: string;
  governorId: string | null;
  loyalty: number; // 0..100
  tributeRate: number; // 0..30 (%)
  mandate: TownMandate;
  defense: number;
  relation: number; // -100..100 for AI realms
  tradePact: boolean;
  color: string;
}

export interface ArmySquad {
  id: string;
  name: string;
  soldiers: number;
  strength: number;
  x: number; // Empire Map 0..100
  y: number;
  targetSettlementId: string | null;
  status: 'garrisoned' | 'marching' | 'besieging';
}

export interface ActivePlot {
  id: string;
  type: PlotType;
  targetSettlementId: string;
  targetName: string;
  progress: number; // 0..100
  successChance: number;
}

export interface ReplayVillagerSnapshot {
  id: string;
  name: string;
  x: number;
  y: number;
  job: JobType;
  alive: boolean;
  exiled: boolean;
  cliqueColor: string | null;
  tunicColor: string;
  reputation: PublicReputation;
}

export interface ReplayFrame {
  id: string;
  day: number;
  season: SeasonType;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  caption: string;
  highlightType: ChronicleEntry['type'];
  tiles: { type: TileType; resourceAmount: number }[];
  structures: { type: StructureType; x: number; y: number; built: boolean }[];
  villagers: ReplayVillagerSnapshot[];
  resources: Resources;
  elderName: string | null;
  realmTier: RealmTier;
  vassalCount: number;
}

export interface Resources {
  food: number;
  wood: number;
  stone: number;
  herbs: number;
  tools: number;
  gold: number;
  weapons: number;
}

export interface WorldState {
  seed: string;
  scenario: ScenarioId;
  width: number;
  height: number;
  day: number;
  year: number;
  season: SeasonType;
  tickInDay: number; // 0..239
  hour: number; // 0..23
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  villageName: string;
  realmTier: RealmTier;
  crownAuthority: number; // 0..100
  elderId: string | null;
  ecologyHealth: number;
  wolfThreat: number;

  tiles: Tile[];
  structures: Structure[];
  landmarks: Landmark[];
  villagers: Villager[];
  wildlife: Wildlife[];
  keepsakes: Keepsake[];
  rumors: Rumor[];
  cliques: Clique[];
  laws: VillageLaw[];
  chronicle: ChronicleEntry[];
  replayFrames: ReplayFrame[];
  resources: Resources;

  // Empire & Crusader Kings Layer
  settlements: RegionSettlement[];
  armies: ArmySquad[];
  plots: ActivePlot[];
  pendingVictorySettlementId: string | null;
}
