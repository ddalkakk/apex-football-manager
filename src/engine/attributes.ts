import { AttributeKey, Player, PlayerAttributes, Position } from '../types/game';
import { POSITION_GROUP } from '../data/constants';

export const POSITION_WEIGHTS: Record<Position, Partial<Record<AttributeKey, number>>> = {
  GK: {
    reflexes: 0.25,
    handling: 0.22,
    aerialReach: 0.16,
    positioning: 0.14,
    decisions: 0.08,
    composure: 0.07,
    passing: 0.04,
    agility: 0.04,
  },
  CB: {
    tackling: 0.18,
    marking: 0.17,
    positioning: 0.14,
    strength: 0.12,
    jumping: 0.10,
    decisions: 0.08,
    composure: 0.07,
    pace: 0.07,
    passing: 0.07,
  },
  LB: {
    pace: 0.15,
    stamina: 0.13,
    tackling: 0.14,
    crossing: 0.12,
    positioning: 0.11,
    marking: 0.10,
    acceleration: 0.09,
    workRate: 0.08,
    passing: 0.08,
  },
  RB: {
    pace: 0.15,
    stamina: 0.13,
    tackling: 0.14,
    crossing: 0.12,
    positioning: 0.11,
    marking: 0.10,
    acceleration: 0.09,
    workRate: 0.08,
    passing: 0.08,
  },
  CDM: {
    tackling: 0.15,
    positioning: 0.14,
    passing: 0.13,
    decisions: 0.12,
    workRate: 0.11,
    stamina: 0.10,
    marking: 0.09,
    vision: 0.08,
    strength: 0.08,
  },
  CM: {
    passing: 0.16,
    vision: 0.13,
    decisions: 0.12,
    stamina: 0.12,
    firstTouch: 0.11,
    workRate: 0.10,
    dribbling: 0.09,
    tackling: 0.09,
    composure: 0.08,
  },
  CAM: {
    vision: 0.17,
    passing: 0.16,
    dribbling: 0.14,
    firstTouch: 0.12,
    decisions: 0.10,
    offTheBall: 0.10,
    finishing: 0.08,
    longShots: 0.07,
    agility: 0.06,
  },
  LW: {
    pace: 0.15,
    acceleration: 0.13,
    dribbling: 0.16,
    crossing: 0.11,
    finishing: 0.11,
    offTheBall: 0.10,
    agility: 0.09,
    firstTouch: 0.08,
    passing: 0.07,
  },
  RW: {
    pace: 0.15,
    acceleration: 0.13,
    dribbling: 0.16,
    crossing: 0.11,
    finishing: 0.11,
    offTheBall: 0.10,
    agility: 0.09,
    firstTouch: 0.08,
    passing: 0.07,
  },
  ST: {
    finishing: 0.22,
    offTheBall: 0.15,
    composure: 0.12,
    pace: 0.10,
    firstTouch: 0.10,
    dribbling: 0.08,
    strength: 0.08,
    jumping: 0.08,
    decisions: 0.07,
  },
};

export function calculateOVR(attrs: PlayerAttributes, pos: Position): number {
  const weights = POSITION_WEIGHTS[pos];
  let weightedSum = 0;
  let totalWeight = 0;
  for (const [key, w] of Object.entries(weights)) {
    const val = attrs[key as AttributeKey];
    weightedSum += val * (w ?? 0);
    totalWeight += w ?? 0;
  }
  const avg20 = totalWeight > 0 ? weightedSum / totalWeight : 10;
  // Map 1..20 scale cleanly to 30..99 OVR
  return Math.max(30, Math.min(99, Math.round(avg20 * 4.8 + 3)));
}

export interface SixAxisSummary {
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
}

export function calculateSixAxis(attrs: PlayerAttributes, pos: Position): SixAxisSummary {
  const to99 = (v: number) => Math.max(20, Math.min(99, Math.round(v * 4.8 + 2)));
  if (pos === 'GK') {
    return {
      pac: to99((attrs.reflexes * 0.7 + attrs.agility * 0.3)),
      sho: to99((attrs.handling * 0.7 + attrs.composure * 0.3)),
      pas: to99((attrs.passing * 0.6 + attrs.decisions * 0.4)),
      dri: to99((attrs.aerialReach * 0.7 + attrs.jumping * 0.3)),
      def: to99((attrs.positioning * 0.6 + attrs.reflexes * 0.4)),
      phy: to99((attrs.strength * 0.5 + attrs.stamina * 0.5)),
    };
  }
  return {
    pac: to99(attrs.pace * 0.55 + attrs.acceleration * 0.45),
    sho: to99(attrs.finishing * 0.5 + attrs.longShots * 0.25 + attrs.composure * 0.25),
    pas: to99(attrs.passing * 0.45 + attrs.vision * 0.35 + attrs.crossing * 0.2),
    dri: to99(attrs.dribbling * 0.45 + attrs.firstTouch * 0.3 + attrs.agility * 0.25),
    def: to99(attrs.tackling * 0.4 + attrs.marking * 0.35 + attrs.positioning * 0.25),
    phy: to99(attrs.stamina * 0.35 + attrs.strength * 0.35 + attrs.jumping * 0.15 + attrs.workRate * 0.15),
  };
}

/**
 * Returns position familiarity 0..100 (100 = Natural, 78 = Secondary, 58 = Same Group, 30 = Out of Position)
 */
export function getPositionFamiliarity(player: Player, targetPos: Position): number {
  if (player.position === targetPos) return 100;
  if (player.secondaryPositions.includes(targetPos)) return 82;
  if (player.position === 'GK' || targetPos === 'GK') return 15;
  if (POSITION_GROUP[player.position] === POSITION_GROUP[targetPos]) return 65;
  // Adjacent hybrid pairs
  const pairs: [Position, Position][] = [
    ['LB', 'LW'],
    ['RB', 'RW'],
    ['CDM', 'CB'],
    ['CAM', 'ST'],
    ['CAM', 'LW'],
    ['CAM', 'RW'],
  ];
  if (pairs.some(([a, b]) => (a === player.position && b === targetPos) || (b === player.position && a === targetPos))) {
    return 62;
  }
  return 38;
}

export function calculateMarketValue(ovr: number, potential: number, age: number): number {
  const effectiveRating = Math.max(ovr, ovr * 0.55 + potential * 0.45);
  const ageFactor =
    age <= 19 ? 1.45 : age <= 23 ? 1.25 : age <= 27 ? 1.05 : age <= 30 ? 0.78 : age <= 33 ? 0.45 : 0.22;
  const base = Math.pow(Math.max(1, (effectiveRating - 42) / 10), 3.05) * 45000;
  return Math.max(25000, Math.round((base * ageFactor) / 5000) * 5000);
}

export function calculateWeeklyWage(ovr: number, age: number): number {
  const base = Math.pow(Math.max(1, (ovr - 44) / 10), 2.55) * 350;
  const ageMult = age <= 19 ? 0.55 : age <= 22 ? 0.8 : 1.0;
  return Math.max(300, Math.round((base * ageMult) / 50) * 50);
}

/**
 * Attribute color tiering for 1..20 FM scale
 */
export function getAttrColorClass(val: number): string {
  const r = Math.round(val);
  if (r >= 17) return 'text-cyan-300 font-bold';
  if (r >= 14) return 'text-emerald-400 font-semibold';
  if (r >= 11) return 'text-amber-300 font-medium';
  if (r >= 8) return 'text-slate-300';
  return 'text-slate-500';
}

export function getAttrBgClass(val: number): string {
  const r = Math.round(val);
  if (r >= 17) return 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300';
  if (r >= 14) return 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300';
  if (r >= 11) return 'bg-amber-500/10 border-amber-400/25 text-amber-300';
  return 'bg-slate-800/70 border-slate-700/60 text-slate-400';
}

export function getPotentialStars(potential: number): number {
  if (potential >= 88) return 5;
  if (potential >= 82) return 4.5;
  if (potential >= 76) return 4;
  if (potential >= 70) return 3.5;
  if (potential >= 64) return 3;
  if (potential >= 58) return 2.5;
  if (potential >= 52) return 2;
  return 1.5;
}

export function formatMoney(amount: number): string {
  if (Math.abs(amount) >= 1_000_000) {
    return `€${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `€${Math.round(amount / 1_000)}K`;
  }
  return `€${amount}`;
}
