export type Position = 'GK' | 'CB' | 'LB' | 'RB' | 'CDM' | 'CM' | 'CAM' | 'LW' | 'RW' | 'ST';

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';

export type FormationId = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2' | '5-3-2';

export type Mentality = 'DEFENSIVE' | 'BALANCED' | 'ATTACKING' | 'ALL_OUT';

export type PressingLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type TempoLevel = 'SLOW' | 'NORMAL' | 'FAST';

export type PassingStyle = 'SHORT' | 'MIXED' | 'DIRECT';

export type PlayerRole =
  | 'SWEEPER_KEEPER'
  | 'SHOT_STOPPER'
  | 'BALL_PLAYING_DEF'
  | 'STOPPER'
  | 'WING_BACK'
  | 'FULL_BACK'
  | 'DEEP_PLAYMAKER'
  | 'BALL_WINNING_MID'
  | 'BOX_TO_BOX'
  | 'MEZZALA'
  | 'ADV_PLAYMAKER'
  | 'INSIDE_FORWARD'
  | 'WINGER'
  | 'ADV_FORWARD'
  | 'TARGET_FORWARD'
  | 'POACHER';

export interface PlayerAttributes {
  // Technical (8)
  finishing: number;
  passing: number;
  dribbling: number;
  firstTouch: number;
  crossing: number;
  longShots: number;
  tackling: number;
  marking: number;
  // Mental (7)
  decisions: number;
  offTheBall: number;
  composure: number;
  vision: number;
  workRate: number;
  positioning: number;
  leadership: number;
  // Physical (6)
  pace: number;
  acceleration: number;
  stamina: number;
  strength: number;
  agility: number;
  jumping: number;
  // Goalkeeping (3)
  reflexes: number;
  handling: number;
  aerialReach: number;
}

export type AttributeKey = keyof PlayerAttributes;

export interface HiddenAttributes {
  potential: number; // 45 - 99
  professionalism: number; // 1 - 20
  injuryProneness: number; // 1 - 20
  bigMatches: number; // 1 - 20
  ambition: number; // 1 - 20
}

export interface PlayerAppearance {
  seed: number;
  skinTone: string;
  hairStyle: number; // 0..7
  hairColor: string;
  beardStyle: number; // 0..4 (0 = none)
  eyebrowStyle: number; // 0..2
  customAvatarUrl?: string;
  realSearchName?: string;
}

export type TrainingFocus =
  | 'NONE'
  | 'FINISHING'
  | 'PLAYMAKING'
  | 'DRIBBLING'
  | 'DEFENDING'
  | 'PHYSICAL'
  | 'GOALKEEPING';

export type TeamTrainingType =
  | 'BALANCED'
  | 'ATTACKING'
  | 'DEFENDING'
  | 'TACTICAL'
  | 'FITNESS'
  | 'RECOVERY';

export type TrainingIntensity = 'LIGHT' | 'NORMAL' | 'INTENSE';

export interface PlayerSeasonStats {
  apps: number;
  goals: number;
  assists: number;
  ratingSum: number;
  avgRating: number;
  cleanSheets: number;
  minutes: number;
}

export interface Player {
  id: string;
  name: string;
  nationality: string;
  age: number;
  position: Position;
  secondaryPositions: Position[];
  preferredFoot: 'R' | 'L' | 'B';
  jerseyNumber: number;
  clubId: string;
  isYouth: boolean;
  attributes: PlayerAttributes;
  prevAttributes: PlayerAttributes;
  seasonStartAttributes: PlayerAttributes;
  hidden: HiddenAttributes;
  traits: string[];
  appearance: PlayerAppearance;
  ovr: number;
  ovrHistory: { season: number; week: number; ovr: number }[];
  stamina: number; // 0..100
  morale: number; // 0..100
  form: number; // 5.0..9.5
  injuryWeeks: number;
  wage: number; // weekly wage in €
  contractYears: number;
  marketValue: number; // in €
  individualFocus: TrainingFocus;
  mentorId?: string;
  seasonStats: PlayerSeasonStats;
  scoutedAccuracy: number; // 0..100
}

export interface LineupSlot {
  slotIndex: number;
  position: Position;
  x: number; // 0..100 (left to right on pitch)
  y: number; // 0..100 (top to bottom)
  playerId: string | null;
  role: PlayerRole;
}

export interface TeamTactics {
  mentality: Mentality;
  pressing: PressingLevel;
  tempo: TempoLevel;
  passing: PassingStyle;
}

export interface ClubFacilities {
  training: number; // 1..5
  youth: number; // 1..5
  scouting: number; // 1..5
  medical: number; // 1..5
}

export interface ClubStats {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
  form: ('W' | 'D' | 'L')[];
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  division: 1 | 2 | 3;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  kitPattern: 'solid' | 'stripes' | 'hoops' | 'sash';
  budget: number;
  reputation: number; // 1..100
  facilities: ClubFacilities;
  formation: FormationId;
  tactics: TeamTactics;
  lineup: LineupSlot[];
  subs: string[];
  stats: ClubStats;
}

export interface MatchEventSummary {
  minute: number;
  type: 'GOAL' | 'ASSIST' | 'SAVE' | 'YELLOW' | 'INJURY' | 'SUB' | 'CHANCE';
  clubId: string;
  playerId?: string;
  assistPlayerId?: string;
  text: string;
}

export interface Fixture {
  id: string;
  season: number;
  week: number;
  division: 1 | 2 | 3;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals: number;
  awayGoals: number;
  events: MatchEventSummary[];
}

export interface TrainingPlan {
  teamFocus: TeamTrainingType;
  intensity: TrainingIntensity;
}

export interface NewsItem {
  id: string;
  season: number;
  week: number;
  category: 'MATCH' | 'TRAINING' | 'TRANSFER' | 'YOUTH' | 'INJURY' | 'BOARD';
  title: string;
  body: string;
  read: boolean;
}

export interface SeasonHistoryEntry {
  season: number;
  division: 1 | 2 | 3;
  finishPosition: number;
  points: number;
  promoted: boolean;
  relegated: boolean;
  champion: boolean;
  topScorerName: string;
  topScorerGoals: number;
}

export interface GameState {
  version: number;
  clubCreatedAt: number;
  managerName: string;
  season: number;
  week: number;
  totalWeeks: number;
  phase: 'WEEK_PREP' | 'MATCH_DAY' | 'SEASON_END';
  userClubId: string;
  clubs: Record<string, Club>;
  players: Record<string, Player>;
  fixtures: Fixture[];
  trainingPlan: TrainingPlan;
  news: NewsItem[];
  transferMarketIds: string[];
  history: SeasonHistoryEntry[];
  lastTrainingHighlights: {
    playerId: string;
    playerName: string;
    gainedAttr: string;
    delta: number;
  }[];
}
