import {
  Club,
  Fixture,
  FormationId,
  GameState,
  LineupSlot,
  Player,
  PlayerAppearance,
  PlayerAttributes,
  Position,
} from '../types/game';
import { FORMATIONS, NATIONALITIES, POSITION_GROUP, TRAIT_POOL } from '../data/constants';
import { calculateMarketValue, calculateOVR, calculateWeeklyWage, getPositionFamiliarity } from './attributes';

const NAME_POOLS: Record<string, { first: string[]; last: string[] }> = {
  KR: {
    first: ['민수', '지훈', '서준', '도윤', '현우', '태양', '시우', '강인', '재성', '준호', '우영', '성민', '승호', '예준'],
    last: ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '황', '손'],
  },
  GB: {
    first: ['Harry', 'Jude', 'Bukayo', 'Phil', 'Declan', 'Jack', 'Mason', 'Marcus', 'Cole', 'Ollie', 'Luke', 'Ben'],
    last: ['Walker', 'Sterling', 'Stones', 'Foden', 'Rice', 'Palmer', 'Ward', 'Brooks', 'Turner', 'Bennett', 'Shaw', 'Reed'],
  },
  ES: {
    first: ['Pedri', 'Gavi', 'Lamine', 'Nico', 'Dani', 'Alvaro', 'Mikel', 'Rodri', 'Iker', 'Carlos', 'Hugo', 'Sergio'],
    last: ['Torres', 'Navarro', 'Silva', 'Moreno', 'Ruiz', 'Soler', 'Vega', 'Ramos', 'Delgado', 'Serrano', 'Molina'],
  },
  BR: {
    first: ['Gabriel', 'Lucas', 'Matheus', 'Rafael', 'Vinicius', 'Bruno', 'Kaio', 'Pedro', 'Thiago', 'Danilo', 'Igor'],
    last: ['Silva', 'Santos', 'Oliveira', 'Costa', 'Pereira', 'Almeida', 'Ferreira', 'Ribeiro', 'Mendes', 'Teixeira'],
  },
  FR: {
    first: ['Kylian', 'Antoine', 'Theo', 'Jules', 'Eduardo', 'Ousmane', 'Rayan', 'Mathis', 'Lucas', 'Enzo', 'Malo'],
    last: ['Laurent', 'Moreau', 'Girard', 'Dubois', 'Bernard', 'Mercier', 'Lefevre', 'Roux', 'Chevalier', 'Benoit'],
  },
  DE: {
    first: ['Florian', 'Jamal', 'Kai', 'Joshua', 'Leon', 'Nico', 'Julian', 'Lukas', 'Max', 'Timo', 'Felix'],
    last: ['Weber', 'Wagner', 'Becker', 'Hoffmann', 'Richter', 'Klein', 'Brandt', 'Keller', 'Vogel', 'Baumann'],
  },
  JP: {
    first: ['타케후사', '카오루', '리츠', '다이치', '아오', '타쿠미', '코우', '유키', '렌', '소라'],
    last: ['사토', '타나카', '스즈키', '타카하시', '와타나베', '나카무라', '코바야시', '야마모토', '쿠보', '미토마'],
  },
  AR: {
    first: ['Julian', 'Enzo', 'Lautaro', 'Alexis', 'Thiago', 'Mateo', 'Franco', 'Nahuel', 'Lisandro', 'Valentin'],
    last: ['Alvarez', 'Fernandez', 'Romero', 'Gomez', 'Diaz', 'Sosa', 'Molina', 'Acosta', 'Paz', 'Correa'],
  },
  IT: {
    first: ['Nicolo', 'Federico', 'Alessandro', 'Sandro', 'Matteo', 'Lorenzo', 'Marco', 'Davide', 'Luca', 'Simone'],
    last: ['Conti', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Esposito', 'Romano', 'Rossi', 'Bianchi'],
  },
  NL: {
    first: ['Frenkie', 'Cody', 'Xavi', 'Tijjani', 'Denzel', 'Matthijs', 'Jurrien', 'Daan', 'Sem', 'Bram'],
    last: ['de Vries', 'van Dijk', 'Bakker', 'Jansen', 'Visser', 'Smit', 'Meijer', 'de Boer', 'Mulder', 'Bos'],
  },
  PT: {
    first: ['Bruno', 'Rafael', 'Joao', 'Pedro', 'Diogo', 'Goncalo', 'Tiago', 'Nuno', 'Ruben', 'Andre'],
    last: ['Silva', 'Ferreira', 'Costa', 'Martins', 'Sousa', 'Lopes', 'Marques', 'Gomes', 'Pinto', 'Mendes'],
  },
  NG: {
    first: ['Victor', 'Ademola', 'Samuel', 'Alex', 'Wilfred', 'Taiwo', 'Kelechi', 'Chuba', 'Emeka', 'Tunde'],
    last: ['Osimhen', 'Okafor', 'Adeyemi', 'Balogun', 'Ndidi', 'Iwobi', 'Chukwu', 'Eze', 'Bassey', 'Iheanacho'],
  },
};

const SKIN_TONES: Record<string, string[]> = {
  KR: ['#f4d1b8', '#ecc4a5', '#e4b794'],
  JP: ['#f4d1b8', '#ecc4a5', '#e4b794'],
  GB: ['#f7d9c4', '#ecc4a5', '#b9825c'],
  DE: ['#f7d9c4', '#ecc4a5', '#d9a57c'],
  NL: ['#f7d9c4', '#ecc4a5', '#b9825c'],
  ES: ['#ecc4a5', '#dfb08b', '#c9936b'],
  IT: ['#ecc4a5', '#dfb08b', '#c9936b'],
  PT: ['#ecc4a5', '#dfb08b', '#c9936b'],
  AR: ['#ecc4a5', '#dfb08b', '#c9936b'],
  FR: ['#f2cfb6', '#c9936b', '#8d5524', '#6b3e1b'],
  BR: ['#dfb08b', '#b9825c', '#8d5524', '#6b3e1b'],
  NG: ['#7c4722', '#64371a', '#4d2912'],
};

const HAIR_COLORS = ['#18181b', '#27201c', '#4a3222', '#78512b', '#b88b4a', '#994726', '#cbd5e1'];

let idCounter = 1;
export function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function randInt(min: number, max: number): number {
  return Math.floor(rand(min, max + 1));
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function generateName(natCode: string): string {
  const pool = NAME_POOLS[natCode] ?? NAME_POOLS.GB;
  const f = pick(pool.first);
  const l = pick(pool.last);
  if (natCode === 'KR' || natCode === 'JP') {
    return `${l}${f}`;
  }
  return `${f} ${l}`;
}

export function generateAppearance(natCode: string, age: number): PlayerAppearance {
  const tones = SKIN_TONES[natCode] ?? SKIN_TONES.GB;
  const hairColors = natCode === 'KR' || natCode === 'JP' || natCode === 'NG'
    ? ['#141417', '#1e1b18', '#2c221e']
    : HAIR_COLORS;

  return {
    seed: randInt(1, 999999),
    skinTone: pick(tones),
    hairStyle: randInt(0, 7),
    hairColor: pick(hairColors),
    beardStyle: age <= 19 ? (Math.random() < 0.08 ? 1 : 0) : age <= 24 ? (Math.random() < 0.35 ? randInt(1, 2) : 0) : (Math.random() < 0.6 ? randInt(1, 4) : 0),
    eyebrowStyle: randInt(0, 2),
  };
}

const SECONDARY_MAP: Record<Position, Position[]> = {
  GK: [],
  CB: ['CDM', 'LB', 'RB'],
  LB: ['RB', 'LW', 'CB'],
  RB: ['LB', 'RW', 'CB'],
  CDM: ['CM', 'CB'],
  CM: ['CDM', 'CAM'],
  CAM: ['CM', 'LW', 'RW', 'ST'],
  LW: ['RW', 'CAM', 'ST', 'LB'],
  RW: ['LW', 'CAM', 'ST', 'RB'],
  ST: ['LW', 'RW', 'CAM'],
};

export function generatePlayer(options: {
  clubId: string;
  position: Position;
  targetOvr: number;
  age?: number;
  isYouth?: boolean;
  jerseyNumber?: number;
  nationality?: string;
  season?: number;
  week?: number;
}): Player {
  const nat = options.nationality ?? (Math.random() < 0.32 ? 'KR' : pick(NATIONALITIES).code);
  const isYouth = options.isYouth ?? false;
  const age = options.age ?? (isYouth ? randInt(16, 19) : randInt(20, 32));
  const base20 = clamp((options.targetOvr - 3) / 4.8, 4.5, 18.5);
  const posGroup = POSITION_GROUP[options.position];

  const rollAttr = (bias: number) => clamp(Number((base20 + bias + rand(-2.4, 2.4)).toFixed(2)), 2, 19.5);

  const isGK = posGroup === 'GK';
  const isDEF = posGroup === 'DEF';
  const isMID = posGroup === 'MID';
  const isFWD = posGroup === 'FWD';

  const attributes: PlayerAttributes = {
    // Technical
    finishing: rollAttr(isFWD ? 2.1 : isMID ? 0.2 : isDEF ? -3.0 : -6.0),
    passing: rollAttr(isMID ? 2.0 : isDEF ? 0.2 : isFWD ? 0.4 : -1.5),
    dribbling: rollAttr(isFWD ? 1.6 : isMID ? 1.2 : isDEF ? -1.2 : -5.0),
    firstTouch: rollAttr(isMID ? 1.5 : isFWD ? 1.3 : isDEF ? 0.0 : -1.5),
    crossing: rollAttr(options.position === 'LB' || options.position === 'RB' || options.position === 'LW' || options.position === 'RW' ? 2.0 : isMID ? 0.6 : -2.2),
    longShots: rollAttr(isMID ? 1.2 : isFWD ? 1.0 : -2.2),
    tackling: rollAttr(isDEF ? 2.4 : options.position === 'CDM' ? 2.0 : isMID ? 0.2 : -3.8),
    marking: rollAttr(isDEF ? 2.3 : options.position === 'CDM' ? 1.6 : isMID ? -0.4 : -4.2),
    // Mental
    decisions: rollAttr(0.4 + (age - 22) * 0.12),
    offTheBall: rollAttr(isFWD ? 2.0 : isMID ? 1.0 : -1.4),
    composure: rollAttr(0.3 + (age - 22) * 0.14),
    vision: rollAttr(isMID ? 1.8 : options.position === 'CAM' ? 2.4 : isFWD ? 0.5 : -1.2),
    workRate: rollAttr(isMID ? 1.2 : 0.4),
    positioning: rollAttr(isDEF || isGK ? 1.8 : options.position === 'CDM' ? 1.5 : -0.4),
    leadership: rollAttr((age - 23) * 0.25),
    // Physical
    pace: rollAttr(options.position === 'LW' || options.position === 'RW' || options.position === 'LB' || options.position === 'RB' ? 1.8 : isFWD ? 1.2 : isGK ? -2.5 : 0.2),
    acceleration: rollAttr(options.position === 'LW' || options.position === 'RW' ? 1.9 : isFWD ? 1.2 : isGK ? -2.2 : 0.3),
    stamina: rollAttr(isMID || options.position === 'LB' || options.position === 'RB' ? 1.5 : 0.5),
    strength: rollAttr(options.position === 'CB' || options.position === 'ST' ? 1.6 : 0.0),
    agility: rollAttr(isFWD || isMID ? 1.1 : isGK ? 0.8 : -0.4),
    jumping: rollAttr(options.position === 'CB' || options.position === 'ST' || isGK ? 1.5 : -0.4),
    // GK
    reflexes: rollAttr(isGK ? 2.6 : -9.0),
    handling: rollAttr(isGK ? 2.4 : -9.0),
    aerialReach: rollAttr(isGK ? 2.1 : -9.0),
  };

  const ovr = calculateOVR(attributes, options.position);
  const potentialBoost = isYouth
    ? randInt(12, 28)
    : age <= 21
      ? randInt(6, 18)
      : age <= 25
        ? randInt(1, 8)
        : 0;
  const potential = clamp(ovr + potentialBoost, ovr, 97);

  const traits: string[] = [];
  if (isYouth && potential >= 80) traits.push('원더키드');
  if (Math.random() < 0.45) {
    const t = pick(TRAIT_POOL.filter((x) => x !== '원더키드'));
    if (!traits.includes(t)) traits.push(t);
  }
  if (ovr >= 72 && Math.random() < 0.35) {
    const t = pick(TRAIT_POOL.filter((x) => !traits.includes(x) && x !== '원더키드'));
    traits.push(t);
  }

  const secondaryCandidates = SECONDARY_MAP[options.position];
  const secondaryPositions: Position[] =
    secondaryCandidates.length > 0 && Math.random() < 0.65 ? [pick(secondaryCandidates)] : [];

  const season = options.season ?? 1;
  const week = options.week ?? 1;

  return {
    id: uid('pl'),
    name: generateName(nat),
    nationality: nat,
    age,
    position: options.position,
    secondaryPositions,
    preferredFoot: Math.random() < 0.72 ? 'R' : Math.random() < 0.85 ? 'L' : 'B',
    jerseyNumber: options.jerseyNumber ?? randInt(1, 45),
    clubId: options.clubId,
    isYouth,
    attributes,
    prevAttributes: { ...attributes },
    seasonStartAttributes: { ...attributes },
    hidden: {
      potential,
      professionalism: randInt(7, 20),
      injuryProneness: randInt(3, 16),
      bigMatches: randInt(6, 19),
      ambition: randInt(6, 19),
    },
    traits,
    appearance: generateAppearance(nat, age),
    ovr,
    ovrHistory: [{ season, week, ovr }],
    stamina: randInt(88, 100),
    morale: randInt(72, 88),
    form: 6.8,
    injuryWeeks: 0,
    wage: calculateWeeklyWage(ovr, age),
    contractYears: randInt(2, 5),
    marketValue: calculateMarketValue(ovr, potential, age),
    individualFocus: 'NONE',
    seasonStats: {
      apps: 0,
      goals: 0,
      assists: 0,
      ratingSum: 0,
      avgRating: 0,
      cleanSheets: 0,
      minutes: 0,
    },
    scoutedAccuracy: 100,
  };
}

export function autoPickLineup(
  club: Club,
  allPlayers: Record<string, Player>,
  formationId?: FormationId
): { lineup: LineupSlot[]; subs: string[] } {
  const formId = formationId ?? club.formation;
  const template = FORMATIONS[formId];
  const clubPlayers = Object.values(allPlayers).filter(
    (p) => p.clubId === club.id && !p.isYouth && p.injuryWeeks === 0
  );
  // Fallback include youth if squad is thin
  const available =
    clubPlayers.length >= 11
      ? clubPlayers
      : Object.values(allPlayers).filter((p) => p.clubId === club.id && p.injuryWeeks === 0);

  const used = new Set<string>();
  const lineup: LineupSlot[] = template.slots.map((slot, idx) => {
    let bestPlayer: Player | null = null;
    let bestScore = -1;
    for (const p of available) {
      if (used.has(p.id)) continue;
      const fam = getPositionFamiliarity(p, slot.position);
      const score = p.ovr * (0.45 + (fam / 100) * 0.55) * (0.65 + (p.stamina / 100) * 0.35);
      if (score > bestScore) {
        bestScore = score;
        bestPlayer = p;
      }
    }
    if (bestPlayer) used.add(bestPlayer.id);
    return {
      slotIndex: idx,
      position: slot.position,
      x: slot.x,
      y: slot.y,
      playerId: bestPlayer ? bestPlayer.id : null,
      role: slot.defaultRole,
    };
  });

  const subs = available
    .filter((p) => !used.has(p.id))
    .sort((a, b) => b.ovr - a.ovr)
    .slice(0, 7)
    .map((p) => p.id);

  return { lineup, subs };
}

interface ClubSeed {
  name: string;
  shortName: string;
  division: 1 | 2 | 3;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  kitPattern: 'solid' | 'stripes' | 'hoops' | 'sash';
  reputation: number;
  formation: FormationId;
}

const CLUB_SEEDS: ClubSeed[] = [
  // Division 1 (Premier — 8 clubs)
  { name: 'FC 서울 노바', shortName: 'SNV', division: 1, primaryColor: '#dc2626', secondaryColor: '#111827', accentColor: '#fbbf24', kitPattern: 'stripes', reputation: 86, formation: '4-3-3' },
  { name: '로열 마드리드 시티', shortName: 'RMC', division: 1, primaryColor: '#f8fafc', secondaryColor: '#1e3a8a', accentColor: '#f59e0b', kitPattern: 'solid', reputation: 92, formation: '4-2-3-1' },
  { name: '맨체스터 아펙스', shortName: 'MAP', division: 1, primaryColor: '#0284c7', secondaryColor: '#f8fafc', accentColor: '#38bdf8', kitPattern: 'solid', reputation: 90, formation: '4-3-3' },
  { name: '바이에른 타이탄스', shortName: 'BYT', division: 1, primaryColor: '#b91c1c', secondaryColor: '#f8fafc', accentColor: '#fca5a5', kitPattern: 'sash', reputation: 89, formation: '4-2-3-1' },
  { name: '파리 루미에르', shortName: 'PLM', division: 1, primaryColor: '#1d4ed8', secondaryColor: '#dc2626', accentColor: '#ffffff', kitPattern: 'stripes', reputation: 87, formation: '4-3-3' },
  { name: '밀라노 네로아쭈리', shortName: 'MNA', division: 1, primaryColor: '#1e40af', secondaryColor: '#09090b', accentColor: '#facc15', kitPattern: 'stripes', reputation: 85, formation: '3-5-2' },
  { name: '도쿄 스카이즈', shortName: 'TKS', division: 1, primaryColor: '#0f766e', secondaryColor: '#0f172a', accentColor: '#2dd4bf', kitPattern: 'hoops', reputation: 82, formation: '4-4-2' },
  { name: '리버사이드 유나이티드', shortName: 'RVU', division: 1, primaryColor: '#991b1b', secondaryColor: '#fef2f2', accentColor: '#fbbf24', kitPattern: 'solid', reputation: 84, formation: '4-3-3' },

  // Division 2 (Championship — 8 clubs)
  { name: '부산 마린즈 FC', shortName: 'BSM', division: 2, primaryColor: '#0369a1', secondaryColor: '#f8fafc', accentColor: '#38bdf8', kitPattern: 'hoops', reputation: 72, formation: '4-2-3-1' },
  { name: '발렌시아 솔라', shortName: 'VLS', division: 2, primaryColor: '#ea580c', secondaryColor: '#18181b', accentColor: '#fde047', kitPattern: 'sash', reputation: 74, formation: '4-4-2' },
  { name: '리옹 아카데믹', shortName: 'LYA', division: 2, primaryColor: '#f8fafc', secondaryColor: '#2563eb', accentColor: '#ef4444', kitPattern: 'sash', reputation: 73, formation: '4-3-3' },
  { name: '함부르크 노르트', shortName: 'HBN', division: 2, primaryColor: '#1d4ed8', secondaryColor: '#0f172a', accentColor: '#93c5fd', kitPattern: 'solid', reputation: 71, formation: '4-2-3-1' },
  { name: '포르투 아틀란틱', shortName: 'PTA', division: 2, primaryColor: '#2563eb', secondaryColor: '#ffffff', accentColor: '#60a5fa', kitPattern: 'stripes', reputation: 75, formation: '4-3-3' },
  { name: '암스테르담 영스타', shortName: 'AYS', division: 2, primaryColor: '#dc2626', secondaryColor: '#ffffff', accentColor: '#f87171', kitPattern: 'solid', reputation: 74, formation: '4-3-3' },
  { name: '브라이튼 웨이브', shortName: 'BRW', division: 2, primaryColor: '#0284c7', secondaryColor: '#ffffff', accentColor: '#facc15', kitPattern: 'stripes', reputation: 70, formation: '3-5-2' },
  { name: '오사카 피닉스', shortName: 'OSP', division: 2, primaryColor: '#be123c', secondaryColor: '#1e1b4b', accentColor: '#fda4af', kitPattern: 'solid', reputation: 69, formation: '4-4-2' },

  // Division 3 (National — 8 clubs, user starts here!)
  { name: '아펙스 유스 유나이티드', shortName: 'AYU', division: 3, primaryColor: '#10b981', secondaryColor: '#0f172a', accentColor: '#fbbf24', kitPattern: 'sash', reputation: 58, formation: '4-3-3' },
  { name: '인천 하버 FC', shortName: 'ICH', division: 3, primaryColor: '#1d4ed8', secondaryColor: '#111827', accentColor: '#60a5fa', kitPattern: 'stripes', reputation: 57, formation: '4-4-2' },
  { name: '대전 크라운즈', shortName: 'DJC', division: 3, primaryColor: '#7c2d12', secondaryColor: '#fef3c7', accentColor: '#f59e0b', kitPattern: 'solid', reputation: 56, formation: '4-2-3-1' },
  { name: '세비야 아틀레티코 B', shortName: 'SVB', division: 3, primaryColor: '#dc2626', secondaryColor: '#f8fafc', accentColor: '#fbbf24', kitPattern: 'sash', reputation: 59, formation: '4-3-3' },
  { name: '리즈 발키리', shortName: 'LZV', division: 3, primaryColor: '#f8fafc', secondaryColor: '#eab308', accentColor: '#2563eb', kitPattern: 'solid', reputation: 58, formation: '4-4-2' },
  { name: '브레멘 리버', shortName: 'BMR', division: 3, primaryColor: '#15803d', secondaryColor: '#f8fafc', accentColor: '#86efac', kitPattern: 'hoops', reputation: 55, formation: '5-3-2' },
  { name: '파르마 헤리티지', shortName: 'PMH', division: 3, primaryColor: '#eab308', secondaryColor: '#1e3a8a', accentColor: '#ffffff', kitPattern: 'hoops', reputation: 57, formation: '3-5-2' },
  { name: '광주 피오니어', shortName: 'GJP', division: 3, primaryColor: '#ca8a04', secondaryColor: '#1c1917', accentColor: '#fde047', kitPattern: 'stripes', reputation: 54, formation: '4-3-3' },
];

const SQUAD_POSITIONS: Position[] = [
  'GK', 'GK',
  'CB', 'CB', 'CB', 'CB',
  'LB', 'LB', 'RB', 'RB',
  'CDM', 'CM', 'CM', 'CM', 'CAM',
  'LW', 'RW', 'ST', 'ST',
];

const YOUTH_POSITIONS: Position[] = ['GK', 'CB', 'LB', 'CM', 'CAM', 'LW', 'ST'];

export function generateDivisionFixtures(
  division: 1 | 2 | 3,
  clubIds: string[],
  season: number
): Fixture[] {
  const teams = [...clubIds];
  const n = teams.length;
  const fixtures: Fixture[] = [];
  const halfRounds = n - 1;

  // Standard circle method double round-robin (14 weeks for 8 teams)
  for (let round = 0; round < halfRounds; round++) {
    const week1 = round + 1;
    const week2 = round + 1 + halfRounds;

    for (let i = 0; i < n / 2; i++) {
      const home = teams[i];
      const away = teams[n - 1 - i];
      const swap = round % 2 === 1 && i === 0;
      const h1 = swap ? away : home;
      const a1 = swap ? home : away;

      fixtures.push({
        id: uid('fix'),
        season,
        week: week1,
        division,
        homeClubId: h1,
        awayClubId: a1,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });

      fixtures.push({
        id: uid('fix'),
        season,
        week: week2,
        division,
        homeClubId: a1,
        awayClubId: h1,
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });
    }

    // Rotate all except index 0
    const last = teams.pop()!;
    teams.splice(1, 0, last);
  }

  return fixtures;
}

export function createNewGame(customClubName?: string): GameState {
  const clubs: Record<string, Club> = {};
  const players: Record<string, Player> = {};
  let userClubId = '';

  for (const seed of CLUB_SEEDS) {
    const clubId = uid('club');
    const isUser = seed.shortName === 'AYU';
    if (isUser) userClubId = clubId;

    const divBaseOvr = seed.division === 1 ? 76 : seed.division === 2 ? 66 : 57;
    const clubName = isUser && customClubName?.trim() ? customClubName.trim() : seed.name;

    const club: Club = {
      id: clubId,
      name: clubName,
      shortName: seed.shortName,
      division: seed.division,
      primaryColor: seed.primaryColor,
      secondaryColor: seed.secondaryColor,
      accentColor: seed.accentColor,
      kitPattern: seed.kitPattern,
      budget: seed.division === 1 ? 25_000_000 : seed.division === 2 ? 6_500_000 : 1_800_000,
      reputation: seed.reputation,
      facilities: {
        training: seed.division === 1 ? 4 : seed.division === 2 ? 3 : isUser ? 2 : 2,
        youth: seed.division === 1 ? 4 : seed.division === 2 ? 2 : isUser ? 2 : 1,
        scouting: seed.division === 1 ? 4 : seed.division === 2 ? 2 : 2,
        medical: seed.division === 1 ? 4 : seed.division === 2 ? 2 : 2,
      },
      formation: seed.formation,
      tactics: {
        mentality: 'BALANCED',
        pressing: 'MEDIUM',
        tempo: 'NORMAL',
        passing: 'MIXED',
      },
      lineup: [],
      subs: [],
      stats: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0, form: [] },
    };

    // First-team squad (19 players)
    SQUAD_POSITIONS.forEach((pos, idx) => {
      const variance = randInt(-4, 5);
      const p = generatePlayer({
        clubId,
        position: pos,
        targetOvr: divBaseOvr + variance + (isUser && idx === 17 ? 4 : 0),
        jerseyNumber: idx + 1,
        isYouth: false,
      });
      p.scoutedAccuracy = isUser ? 100 : randInt(35, 65);
      players[p.id] = p;
    });

    // Youth Academy prospects (user gets 6 exciting prospects, AI gets 3)
    const youthCount = isUser ? 6 : 3;
    for (let y = 0; y < youthCount; y++) {
      const pos = YOUTH_POSITIONS[y % YOUTH_POSITIONS.length];
      const yp = generatePlayer({
        clubId,
        position: pos,
        targetOvr: divBaseOvr - randInt(5, 11),
        age: randInt(16, 18),
        isYouth: true,
        jerseyNumber: 30 + y,
      });
      // Give user at least 2 high-potential wonderkids to nurture!
      if (isUser && y < 2) {
        yp.hidden.potential = randInt(82, 92);
        if (!yp.traits.includes('원더키드')) yp.traits.unshift('원더키드');
        yp.marketValue = calculateMarketValue(yp.ovr, yp.hidden.potential, yp.age);
      }
      yp.scoutedAccuracy = isUser ? 100 : 30;
      players[yp.id] = yp;
    }

    const picked = autoPickLineup(club, players);
    club.lineup = picked.lineup;
    club.subs = picked.subs;
    clubs[clubId] = club;
  }

  // Generate fixtures for all 3 divisions
  const fixtures: Fixture[] = [];
  ([1, 2, 3] as const).forEach((div) => {
    const ids = Object.values(clubs)
      .filter((c) => c.division === div)
      .map((c) => c.id);
    fixtures.push(...generateDivisionFixtures(div, ids, 1));
  });

  // Curate initial transfer market list (24 interesting players from other clubs)
  const otherPlayers = Object.values(players).filter((p) => p.clubId !== userClubId && !p.isYouth);
  const transferMarketIds = otherPlayers
    .sort(() => Math.random() - 0.5)
    .slice(0, 28)
    .map((p) => p.id);

  return {
    version: 1,
    clubCreatedAt: Date.now(),
    season: 1,
    week: 1,
    totalWeeks: 14,
    phase: 'WEEK_PREP',
    userClubId,
    clubs,
    players,
    fixtures,
    trainingPlan: {
      teamFocus: 'BALANCED',
      intensity: 'NORMAL',
    },
    news: [
      {
        id: uid('news'),
        season: 1,
        week: 1,
        category: 'BOARD',
        title: '감독 취임을 환영합니다! 시즌 1 개막',
        body: '3부 리그(APEX 내셔널 리그)에서 구단의 새로운 역사를 써 내려갈 시간입니다. 유스 아카데미의 원더키드들을 육성하고 상위 2위 안에 들어 2부 리그 승격을 노려보세요!',
        read: false,
      },
      {
        id: uid('news'),
        season: 1,
        week: 1,
        category: 'YOUTH',
        title: '유스 아카데미 스카우트 리포트 도착',
        body: '유스 팀에 잠재력이 뛰어난 유망주 6명이 대기 중입니다. [훈련 & 아카데미] 탭에서 1군 승격과 베테랑 멘토링을 배정해 보세요.',
        read: false,
      },
    ],
    transferMarketIds,
    history: [],
    lastTrainingHighlights: [],
  };
}
