import {
  AttributeKey,
  FormationId,
  PlayerRole,
  Position,
  PositionGroup,
  TeamTrainingType,
  TrainingFocus,
  TrainingIntensity,
} from '../types/game';

export const POSITION_GROUP: Record<Position, PositionGroup> = {
  GK: 'GK',
  CB: 'DEF',
  LB: 'DEF',
  RB: 'DEF',
  CDM: 'MID',
  CM: 'MID',
  CAM: 'MID',
  LW: 'FWD',
  RW: 'FWD',
  ST: 'FWD',
};

export const POSITION_ORDER: Record<Position, number> = {
  GK: 0,
  CB: 1,
  LB: 2,
  RB: 3,
  CDM: 4,
  CM: 5,
  CAM: 6,
  LW: 7,
  RW: 8,
  ST: 9,
};

export const POSITION_COLORS: Record<PositionGroup, string> = {
  GK: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  DEF: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  MID: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  FWD: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
};

export const ATTRIBUTE_META: Record<
  AttributeKey,
  { label: string; category: 'TECH' | 'MENTAL' | 'PHYS' | 'GK'; short: string }
> = {
  finishing: { label: '골 결정력', category: 'TECH', short: '결정력' },
  passing: { label: '패스', category: 'TECH', short: '패스' },
  dribbling: { label: '드리블', category: 'TECH', short: '드리블' },
  firstTouch: { label: '퍼스트 터치', category: 'TECH', short: '터치' },
  crossing: { label: '크로스', category: 'TECH', short: '크로스' },
  longShots: { label: '중거리 슛', category: 'TECH', short: '중거리' },
  tackling: { label: '태클', category: 'TECH', short: '태클' },
  marking: { label: '일대일 마크', category: 'TECH', short: '마크' },

  decisions: { label: '판단력', category: 'MENTAL', short: '판단' },
  offTheBall: { label: '오프 더 볼', category: 'MENTAL', short: '움직임' },
  composure: { label: '침착성', category: 'MENTAL', short: '침착' },
  vision: { label: '시야', category: 'MENTAL', short: '시야' },
  workRate: { label: '활동량', category: 'MENTAL', short: '활동량' },
  positioning: { label: '위치 선정', category: 'MENTAL', short: '위치' },
  leadership: { label: '리더십', category: 'MENTAL', short: '리더십' },

  pace: { label: '주력', category: 'PHYS', short: '주력' },
  acceleration: { label: '가속력', category: 'PHYS', short: '가속' },
  stamina: { label: '지구력', category: 'PHYS', short: '지구력' },
  strength: { label: '몸싸움', category: 'PHYS', short: '힘' },
  agility: { label: '민첩성', category: 'PHYS', short: '민첩' },
  jumping: { label: '점프력', category: 'PHYS', short: '점프' },

  reflexes: { label: '반사 신경', category: 'GK', short: '반사' },
  handling: { label: '핸들링', category: 'GK', short: '핸들링' },
  aerialReach: { label: '공중볼 장악', category: 'GK', short: '공중볼' },
};

export const ROLE_META: Record<
  PlayerRole,
  { label: string; desc: string; validPositions: Position[]; keyAttrs: AttributeKey[] }
> = {
  SWEEPER_KEEPER: {
    label: '스위퍼 키퍼',
    desc: '후방 빌드업에 가담하고 뒷공간을 커버합니다.',
    validPositions: ['GK'],
    keyAttrs: ['reflexes', 'passing', 'decisions', 'pace'],
  },
  SHOT_STOPPER: {
    label: '클래식 골키퍼',
    desc: '골라인을 지키며 선방에 집중합니다.',
    validPositions: ['GK'],
    keyAttrs: ['reflexes', 'handling', 'aerialReach', 'positioning'],
  },
  BALL_PLAYING_DEF: {
    label: '볼 플레잉 수비수',
    desc: '안정적인 수비와 함께 전진 패스로 공격을 전개합니다.',
    validPositions: ['CB'],
    keyAttrs: ['tackling', 'marking', 'passing', 'composure'],
  },
  STOPPER: {
    label: '스토퍼',
    desc: '강력한 대인 마크와 공중볼 경합으로 상대를 압도합니다.',
    validPositions: ['CB'],
    keyAttrs: ['tackling', 'marking', 'strength', 'jumping'],
  },
  WING_BACK: {
    label: '공격형 윙백',
    desc: '측면을 왕복하며 오버래핑과 크로스를 공급합니다.',
    validPositions: ['LB', 'RB'],
    keyAttrs: ['pace', 'stamina', 'crossing', 'tackling'],
  },
  FULL_BACK: {
    label: '밸런스 풀백',
    desc: '측면 수비를 우선하며 균형 잡힌 지원을 제공합니다.',
    validPositions: ['LB', 'RB'],
    keyAttrs: ['tackling', 'positioning', 'workRate', 'passing'],
  },
  DEEP_PLAYMAKER: {
    label: '딥라잉 플레이메이커',
    desc: '3선에서 경기 템포를 조율하고 킬패스를 뿌립니다.',
    validPositions: ['CDM', 'CM'],
    keyAttrs: ['passing', 'vision', 'decisions', 'firstTouch'],
  },
  BALL_WINNING_MID: {
    label: '볼 위닝 미드필더',
    desc: '왕성한 활동량과 태클로 상대 공격을 차단합니다.',
    validPositions: ['CDM', 'CM'],
    keyAttrs: ['tackling', 'workRate', 'stamina', 'positioning'],
  },
  BOX_TO_BOX: {
    label: '박스 투 박스',
    desc: '공수 양면 페널티 박스를 오가며 팀에 에너지를 불어넣습니다.',
    validPositions: ['CM'],
    keyAttrs: ['stamina', 'workRate', 'passing', 'longShots'],
  },
  MEZZALA: {
    label: '메짤라',
    desc: '하프스페이스로 침투해 창의적인 공격을 지원합니다.',
    validPositions: ['CM', 'CAM'],
    keyAttrs: ['dribbling', 'offTheBall', 'passing', 'acceleration'],
  },
  ADV_PLAYMAKER: {
    label: '어드밴스드 플레이메이커',
    desc: '2선 중앙에서 결정적인 스루패스로 찬스를 창조합니다.',
    validPositions: ['CAM', 'CM'],
    keyAttrs: ['vision', 'passing', 'firstTouch', 'decisions'],
  },
  INSIDE_FORWARD: {
    label: '인사이드 포워드',
    desc: '측면에서 중앙으로 파고들어 직접 득점을 노립니다.',
    validPositions: ['LW', 'RW'],
    keyAttrs: ['dribbling', 'finishing', 'acceleration', 'offTheBall'],
  },
  WINGER: {
    label: '클래식 윙어',
    desc: '터치라인을 돌파해 날카로운 크로스를 올립니다.',
    validPositions: ['LW', 'RW'],
    keyAttrs: ['pace', 'crossing', 'dribbling', 'agility'],
  },
  ADV_FORWARD: {
    label: '어드밴스드 포워드',
    desc: '최전방에서 뒷공간을 침투하며 공격을 이끕니다.',
    validPositions: ['ST'],
    keyAttrs: ['finishing', 'offTheBall', 'pace', 'composure'],
  },
  TARGET_FORWARD: {
    label: '타겟 포워드',
    desc: '피지컬과 제공권으로 공을 지켜내고 동료에게 연결합니다.',
    validPositions: ['ST'],
    keyAttrs: ['strength', 'jumping', 'finishing', 'firstTouch'],
  },
  POACHER: {
    label: '포처 (박스 안 킬러)',
    desc: '페널티 박스 안에서 오직 득점 기회에 집중합니다.',
    validPositions: ['ST'],
    keyAttrs: ['finishing', 'composure', 'offTheBall', 'decisions'],
  },
};

export interface FormationTemplateSlot {
  position: Position;
  x: number; // 0..100 (left to right, GK at ~8, ST at ~88)
  y: number; // 0..100 (top to bottom)
  defaultRole: PlayerRole;
}

export const FORMATIONS: Record<FormationId, { label: string; desc: string; slots: FormationTemplateSlot[] }> = {
  '4-3-3': {
    label: '4-3-3 어택',
    desc: '측면 윙어와 3미드필더로 점유율과 전방 압박에 최적화',
    slots: [
      { position: 'GK', x: 8, y: 50, defaultRole: 'SWEEPER_KEEPER' },
      { position: 'LB', x: 25, y: 16, defaultRole: 'WING_BACK' },
      { position: 'CB', x: 22, y: 38, defaultRole: 'BALL_PLAYING_DEF' },
      { position: 'CB', x: 22, y: 62, defaultRole: 'STOPPER' },
      { position: 'RB', x: 25, y: 84, defaultRole: 'WING_BACK' },
      { position: 'CDM', x: 42, y: 50, defaultRole: 'DEEP_PLAYMAKER' },
      { position: 'CM', x: 56, y: 30, defaultRole: 'BOX_TO_BOX' },
      { position: 'CM', x: 56, y: 70, defaultRole: 'MEZZALA' },
      { position: 'LW', x: 78, y: 18, defaultRole: 'INSIDE_FORWARD' },
      { position: 'ST', x: 86, y: 50, defaultRole: 'ADV_FORWARD' },
      { position: 'RW', x: 78, y: 82, defaultRole: 'WINGER' },
    ],
  },
  '4-2-3-1': {
    label: '4-2-3-1 컨트롤',
    desc: '더블 볼란치와 10번 플레이메이커가 조화를 이루는 현대 축구 정석',
    slots: [
      { position: 'GK', x: 8, y: 50, defaultRole: 'SWEEPER_KEEPER' },
      { position: 'LB', x: 25, y: 16, defaultRole: 'FULL_BACK' },
      { position: 'CB', x: 22, y: 38, defaultRole: 'BALL_PLAYING_DEF' },
      { position: 'CB', x: 22, y: 62, defaultRole: 'STOPPER' },
      { position: 'RB', x: 25, y: 84, defaultRole: 'FULL_BACK' },
      { position: 'CDM', x: 43, y: 36, defaultRole: 'DEEP_PLAYMAKER' },
      { position: 'CDM', x: 43, y: 64, defaultRole: 'BALL_WINNING_MID' },
      { position: 'LW', x: 68, y: 18, defaultRole: 'INSIDE_FORWARD' },
      { position: 'CAM', x: 66, y: 50, defaultRole: 'ADV_PLAYMAKER' },
      { position: 'RW', x: 68, y: 82, defaultRole: 'WINGER' },
      { position: 'ST', x: 86, y: 50, defaultRole: 'ADV_FORWARD' },
    ],
  },
  '4-4-2': {
    label: '4-4-2 클래식',
    desc: '견고한 두 줄 수비와 투톱의 빠른 역습에 특화',
    slots: [
      { position: 'GK', x: 8, y: 50, defaultRole: 'SHOT_STOPPER' },
      { position: 'LB', x: 24, y: 16, defaultRole: 'FULL_BACK' },
      { position: 'CB', x: 22, y: 38, defaultRole: 'STOPPER' },
      { position: 'CB', x: 22, y: 62, defaultRole: 'BALL_PLAYING_DEF' },
      { position: 'RB', x: 24, y: 84, defaultRole: 'FULL_BACK' },
      { position: 'LW', x: 54, y: 15, defaultRole: 'WINGER' },
      { position: 'CM', x: 50, y: 38, defaultRole: 'BOX_TO_BOX' },
      { position: 'CM', x: 50, y: 62, defaultRole: 'BALL_WINNING_MID' },
      { position: 'RW', x: 54, y: 85, defaultRole: 'WINGER' },
      { position: 'ST', x: 84, y: 36, defaultRole: 'ADV_FORWARD' },
      { position: 'ST', x: 84, y: 64, defaultRole: 'TARGET_FORWARD' },
    ],
  },
  '3-5-2': {
    label: '3-5-2 중원 지배',
    desc: '쓰리백과 5명의 미드필더로 중원을 장악하는 공격적 시스템',
    slots: [
      { position: 'GK', x: 8, y: 50, defaultRole: 'SWEEPER_KEEPER' },
      { position: 'CB', x: 23, y: 24, defaultRole: 'BALL_PLAYING_DEF' },
      { position: 'CB', x: 20, y: 50, defaultRole: 'STOPPER' },
      { position: 'CB', x: 23, y: 76, defaultRole: 'BALL_PLAYING_DEF' },
      { position: 'LB', x: 48, y: 12, defaultRole: 'WING_BACK' },
      { position: 'CDM', x: 42, y: 50, defaultRole: 'DEEP_PLAYMAKER' },
      { position: 'CM', x: 56, y: 34, defaultRole: 'BOX_TO_BOX' },
      { position: 'CM', x: 56, y: 66, defaultRole: 'MEZZALA' },
      { position: 'RB', x: 48, y: 88, defaultRole: 'WING_BACK' },
      { position: 'ST', x: 84, y: 36, defaultRole: 'ADV_FORWARD' },
      { position: 'ST', x: 84, y: 64, defaultRole: 'POACHER' },
    ],
  },
  '5-3-2': {
    label: '5-3-2 철벽 역습',
    desc: '강팀 상대로 수비 안정성을 극대화하고 역습 한 방을 노림',
    slots: [
      { position: 'GK', x: 8, y: 50, defaultRole: 'SHOT_STOPPER' },
      { position: 'LB', x: 30, y: 12, defaultRole: 'WING_BACK' },
      { position: 'CB', x: 21, y: 31, defaultRole: 'STOPPER' },
      { position: 'CB', x: 19, y: 50, defaultRole: 'BALL_PLAYING_DEF' },
      { position: 'CB', x: 21, y: 69, defaultRole: 'STOPPER' },
      { position: 'RB', x: 30, y: 88, defaultRole: 'WING_BACK' },
      { position: 'CM', x: 48, y: 30, defaultRole: 'BALL_WINNING_MID' },
      { position: 'CM', x: 46, y: 50, defaultRole: 'DEEP_PLAYMAKER' },
      { position: 'CM', x: 48, y: 70, defaultRole: 'BOX_TO_BOX' },
      { position: 'ST', x: 82, y: 36, defaultRole: 'ADV_FORWARD' },
      { position: 'ST', x: 82, y: 64, defaultRole: 'TARGET_FORWARD' },
    ],
  },
};

export const TEAM_TRAINING_META: Record<
  TeamTrainingType,
  { label: string; desc: string; attrs: AttributeKey[] }
> = {
  BALANCED: {
    label: '종합 밸런스 훈련',
    desc: '포지션 핵심 능력치를 고르게 육성합니다.',
    attrs: ['passing', 'firstTouch', 'decisions', 'stamina', 'workRate'],
  },
  ATTACKING: {
    label: '공격 마무리 훈련',
    desc: '슈팅·침투·드리블 등 득점력을 집중 강화합니다.',
    attrs: ['finishing', 'longShots', 'dribbling', 'offTheBall', 'composure'],
  },
  DEFENDING: {
    label: '수비 조직력 훈련',
    desc: '태클·마크·위치선정 및 골키핑 안정성을 높입니다.',
    attrs: ['tackling', 'marking', 'positioning', 'strength', 'reflexes', 'handling'],
  },
  TACTICAL: {
    label: '전술 & 패스 워크',
    desc: '시야·패스·판단력·퍼스트터치를 끌어올립니다.',
    attrs: ['passing', 'vision', 'decisions', 'firstTouch', 'crossing'],
  },
  FITNESS: {
    label: '피지컬 & 컨디셔닝',
    desc: '주력·가속력·지구력·점프력을 강화합니다. (피로도 ↑)',
    attrs: ['pace', 'acceleration', 'stamina', 'strength', 'agility', 'jumping'],
  },
  RECOVERY: {
    label: '회복 & 리커버리',
    desc: '훈련 성장폭은 적지만 선수단 체력과 사기를 크게 회복합니다.',
    attrs: ['composure', 'decisions'],
  },
};

export const INDIVIDUAL_FOCUS_META: Record<
  TrainingFocus,
  { label: string; attrs: AttributeKey[] }
> = {
  NONE: { label: '자동 (포지션 맞춤)', attrs: [] },
  FINISHING: { label: '슈팅 & 결정력', attrs: ['finishing', 'longShots', 'composure', 'offTheBall'] },
  PLAYMAKING: { label: '패스 & 시야', attrs: ['passing', 'vision', 'decisions', 'firstTouch'] },
  DRIBBLING: { label: '드리블 & 돌파', attrs: ['dribbling', 'agility', 'acceleration', 'crossing'] },
  DEFENDING: { label: '수비 & 대인마크', attrs: ['tackling', 'marking', 'positioning', 'strength'] },
  PHYSICAL: { label: '스피드 & 피지컬', attrs: ['pace', 'acceleration', 'stamina', 'jumping'] },
  GOALKEEPING: { label: '골키핑 특화', attrs: ['reflexes', 'handling', 'aerialReach', 'positioning'] },
};

export const INTENSITY_META: Record<
  TrainingIntensity,
  { label: string; growthMult: number; staminaCost: number; injuryMult: number; desc: string }
> = {
  LIGHT: {
    label: '가벼움',
    growthMult: 0.72,
    staminaCost: -8, // recovers stamina
    injuryMult: 0.35,
    desc: '체력 회복 우선 · 부상 위험 최소',
  },
  NORMAL: {
    label: '보통',
    growthMult: 1.0,
    staminaCost: 2,
    injuryMult: 1.0,
    desc: '성장과 컨디션의 안정적 균형',
  },
  INTENSE: {
    label: '고강도',
    growthMult: 1.38,
    staminaCost: 11,
    injuryMult: 2.3,
    desc: '폭발적 성장 · 피로/부상 위험 증가',
  },
};

export const DIVISION_NAMES: Record<1 | 2 | 3, string> = {
  1: 'APEX 프리미어 디비전 (1부)',
  2: 'APEX 챔피언십 리그 (2부)',
  3: 'APEX 내셔널 리그 (3부)',
};

export const TRAIT_POOL = [
  '킬패스 장인',
  '강철 체력',
  '빅매치 플레이어',
  '원더키드',
  '프리킥 스페셜리스트',
  '공중전 지배자',
  '드리블 마술사',
  '수비 리더',
  '슈퍼 서브',
  '원터치 마스터',
  '압박 머신',
  '골문 앞 냉정함',
];

export const NATIONALITIES = [
  { code: 'KR', flag: '🇰🇷', name: '대한민국' },
  { code: 'GB', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', name: '잉글랜드' },
  { code: 'ES', flag: '🇪🇸', name: '스페인' },
  { code: 'BR', flag: '🇧🇷', name: '브라질' },
  { code: 'FR', flag: '🇫🇷', name: '프랑스' },
  { code: 'DE', flag: '🇩🇪', name: '독일' },
  { code: 'JP', flag: '🇯🇵', name: '일본' },
  { code: 'AR', flag: '🇦🇷', name: '아르헨티나' },
  { code: 'IT', flag: '🇮🇹', name: '이탈리아' },
  { code: 'NL', flag: '🇳🇱', name: '네덜란드' },
  { code: 'PT', flag: '🇵🇹', name: '포르투갈' },
  { code: 'NG', flag: '🇳🇬', name: '나이지리아' },
];
