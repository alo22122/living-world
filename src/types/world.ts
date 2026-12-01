export type JobType = 'forager' | 'woodcutter' | 'builder' | 'hunter' | 'chronicler';

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

export type WeatherType = 'clear' | 'rain' | 'storm' | 'cold_snap';

export type TileType =
  | 'grass'
  | 'forest'
  | 'berries'
  | 'water'
  | 'stone'
  | 'fertile'
  | 'sand';

export type StructureType =
  | 'campfire'
  | 'hut'
  | 'granary'
  | 'workshop'
  | 'shrine'
  | 'palisade';

export type DesignationType = 'chop' | 'forage' | 'mine' | 'hunt';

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
  | 'blood_oath'
  | 'mentor'
  | 'rival'
  | 'blood_feud';

export type FearType = 'darkness' | 'fire' | 'wolves' | 'isolation';

export type DreamType =
  | 'grand_hall'
  | 'elder'
  | 'master_hunter'
  | 'great_chronicle'
  | 'sacred_grove';

export type TemperamentType =
  | 'Stoic'
  | 'Mercurial'
  | 'Gentle'
  | 'Fierce'
  | 'Curious'
  | 'Suspicious';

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

export interface Worldview {
  /** -100 (Tradition) to +100 (Curiosity) */
  traditionVsCuriosity: number;
  /** -100 (Generosity) to +100 (Ambition) */
  generosityVsAmbition: number;
  /** -100 (Harmony) to +100 (Courage) */
  harmonyVsCourage: number;
  /** -100 (Nature) to +100 (Industry) */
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
  trust: number; // -100 to 100
  respect: number; // -100 to 100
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

export interface Villager {
  id: string;
  name: string;
  age: number;
  job: JobType;
  temperament: TemperamentType;
  fear: FearType;
  dream: DreamType;
  dreamFulfilled: boolean;
  worldview: Worldview;
  appearance: VillagerAppearance;
  keepsakeId: string | null;

  // Position & Movement
  x: number;
  y: number;
  targetX: number | null;
  targetY: number | null;

  // Survival & State
  health: number; // 0-100
  hunger: number; // 0-100 (100 = full)
  energy: number; // 0-100
  warmth: number; // 0-100
  spirit: number; // 0-100
  alive: boolean;
  exiled: boolean;

  // Skills (1-20)
  skills: Record<JobType, number>;
  prestige: number; // Drives leadership / Elder election
  reputation: PublicReputation;
  cliqueId: string | null;

  // Current action
  currentAction: string;
  thoughtBubble: string | null;
  thoughtTimer: number;
  carrying: { type: 'food' | 'wood' | 'stone' | 'herbs'; amount: number } | null;
  actionCooldown: number;

  // Relationships & Knowledge
  relationships: Record<string, Relationship>;
  knownRumorIds: string[];
  lawViolations: number;
}

export interface Tile {
  x: number;
  y: number;
  type: TileType;
  resourceAmount: number; // Trees, berries, stone
  maxResource: number;
  designation: DesignationType | null;
  fertility: number; // 0-100
  landmarkId: string | null;
}

export interface Structure {
  id: string;
  type: StructureType;
  x: number;
  y: number;
  built: boolean;
  progress: number; // 0-100
  integrity: number; // 0-100
  builderId: string | null;
}

export interface Landmark {
  id: string;
  name: string;
  type: LandmarkType;
  x: number;
  y: number;
  sacredness: number; // 0-100
  namedBy: string;
}

export interface Wildlife {
  id: string;
  kind: 'deer' | 'wolf';
  x: number;
  y: number;
  health: number;
  state: 'wandering' | 'fleeing' | 'hunting';
  targetId: string | null;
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
  type: 'event' | 'rumor' | 'law' | 'politics' | 'ecology' | 'tragedy' | 'milestone';
  title: string;
  text: string;
  involvedIds: string[];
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
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  caption: string;
  highlightType: ChronicleEntry['type'];
  tiles: { type: TileType; resourceAmount: number }[]; // Flattened width*height
  structures: { type: StructureType; x: number; y: number; built: boolean }[];
  villagers: ReplayVillagerSnapshot[];
  resources: Resources;
  elderName: string | null;
  activeLawCount: number;
}

export interface Resources {
  food: number;
  wood: number;
  stone: number;
  herbs: number;
  tools: number;
}

export interface WorldState {
  width: number;
  height: number;
  day: number;
  tickInDay: number; // 0..239 (60 ticks per phase)
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  villageName: string;
  elderId: string | null;
  ecologyHealth: number; // 0-100 (affected by over-chopping/over-hunting)
  wolfThreat: number; // 0-100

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
}
