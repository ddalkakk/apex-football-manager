import React from 'react';
import {
  Dumbbell,
  Flame,
  GraduationCap,
  Building2,
  ArrowUpCircle,
  Star,
  Sparkles,
  Award,
  Play,
} from 'lucide-react';
import {
  Club,
  ClubFacilities,
  GameState,
  TeamTrainingType,
  TrainingFocus,
  TrainingIntensity,
} from '../../types/game';
import {
  INDIVIDUAL_FOCUS_META,
  INTENSITY_META,
  POSITION_COLORS,
  POSITION_GROUP,
  TEAM_TRAINING_META,
} from '../../data/constants';
import { formatMoney, getPotentialStars } from '../../engine/attributes';
import { getFacilityUpgradeCost } from '../../engine/simulation';
import { PlayerAvatar } from '../shared/PlayerAvatar';

interface TrainingAcademyViewProps {
  state: GameState;
  userClub: Club;
  onSelectPlayer: (playerId: string) => void;
  onUpdateTrainingPlan: (teamFocus: TeamTrainingType, intensity: TrainingIntensity) => void;
  onUpdatePlayerFocus: (playerId: string, focus: TrainingFocus) => void;
  onAssignMentor: (playerId: string, mentorId: string | undefined) => void;
  onPromoteYouth: (playerId: string) => void;
  onUpgradeFacility: (key: keyof ClubFacilities) => void;
  onRunTraining: () => void;
}

const FACILITY_INFO: {
  key: keyof ClubFacilities;
  label: string;
  desc: string;
  accent: string;
}[] = [
  {
    key: 'training',
    label: '훈련장 시설',
    desc: '1군 및 유스 선수단 전체의 주간 능력치 성장 속도를 높입니다.',
    accent: 'text-emerald-400',
  },
  {
    key: 'youth',
    label: '유스 아카데미',
    desc: '매 시즌 합류하는 신규 유스 유망주의 수와 잠재력 상한을 끌어올립니다.',
    accent: 'text-violet-400',
  },
  {
    key: 'scouting',
    label: '스카우팅 네트워크',
    desc: '타 구단 선수 정밀 스카우팅 시 정확도 상승폭이 커집니다.',
    accent: 'text-sky-400',
  },
  {
    key: 'medical',
    label: '메디컬 센터',
    desc: '고강도 훈련 및 경기 중 부상 발생 확률을 크게 낮춰줍니다.',
    accent: 'text-rose-400',
  },
];

export const TrainingAcademyView: React.FC<TrainingAcademyViewProps> = ({
  state,
  userClub,
  onSelectPlayer,
  onUpdateTrainingPlan,
  onUpdatePlayerFocus,
  onAssignMentor,
  onPromoteYouth,
  onUpgradeFacility,
  onRunTraining,
}) => {
  const userPlayers = Object.values(state.players).filter((p) => p.clubId === userClub.id);
  const youthPlayers = userPlayers
    .filter((p) => p.isYouth)
    .sort((a, b) => b.hidden.potential - a.hidden.potential);
  const firstTeamYoung = userPlayers
    .filter((p) => !p.isYouth)
    .sort((a, b) => a.age - b.age || b.ovr - a.ovr);
  const mentors = userPlayers
    .filter((p) => !p.isYouth && p.age >= 26)
    .sort((a, b) => b.attributes.leadership - a.attributes.leadership);

  return (
    <div className="space-y-5">
      {/* Weekly Team Training Plan */}
      <div className="panel-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Dumbbell size={18} className="text-emerald-400" /> 주간 팀 훈련 스케줄
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              팀 훈련 테마와 강도를 조절해 선수단 성장과 체력 관리를 조율하세요.
            </p>
          </div>
          {state.phase === 'WEEK_PREP' && (
            <button
              onClick={onRunTraining}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-lg shadow-emerald-500/20 cursor-pointer"
            >
              <Play size={14} className="fill-slate-950" /> 이 계획으로 주간 훈련 실행
            </button>
          )}
        </div>

        {/* Team Focus Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {(Object.keys(TEAM_TRAINING_META) as TeamTrainingType[]).map((key) => {
            const meta = TEAM_TRAINING_META[key];
            const active = state.trainingPlan.teamFocus === key;
            return (
              <button
                key={key}
                onClick={() => onUpdateTrainingPlan(key, state.trainingPlan.intensity)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 border-emerald-400 shadow-md shadow-emerald-500/10'
                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="text-xs font-bold text-white">{meta.label}</div>
                <div className="text-[11px] text-slate-400 mt-1 leading-relaxed">{meta.desc}</div>
              </button>
            );
          })}
        </div>

        {/* Intensity Selector */}
        <div className="pt-2 border-t border-slate-800/80">
          <div className="text-xs font-bold text-slate-300 mb-2 flex items-center gap-1.5">
            <Flame size={14} className="text-amber-400" /> 훈련 강도 (Intensity)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(Object.keys(INTENSITY_META) as TrainingIntensity[]).map((key) => {
              const meta = INTENSITY_META[key];
              const active = state.trainingPlan.intensity === key;
              return (
                <button
                  key={key}
                  onClick={() => onUpdateTrainingPlan(state.trainingPlan.teamFocus, key)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">{meta.label}</span>
                    <span className="text-[11px] font-semibold text-amber-300 tabular-nums">
                      성장 x{meta.growthMult.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{meta.desc}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Youth Academy Prospects */}
      <div className="panel-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <GraduationCap size={18} className="text-violet-400" /> 유스 아카데미 ({youthPlayers.length}명)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              잠재력이 뛰어난 유망주에게 베테랑 멘토와 개인 훈련을 배정하고, 준비가 되면 1군으로 승격시키세요.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-bold">
            아카데미 등급 Lv.{userClub.facilities.youth}
          </span>
        </div>

        {youthPlayers.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400 bg-slate-900/50 rounded-xl border border-slate-800">
            현재 유스 아카데미에 대기 중인 선수가 없습니다. 다음 시즌 개막 시 신규 유스 유망주가 합류합니다!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {youthPlayers.map((p) => {
              const potStars = getPotentialStars(p.hidden.potential);
              const isWonderkid = p.traits.includes('원더키드');
              return (
                <div
                  key={p.id}
                  className="bg-slate-900/75 border border-slate-800 hover:border-violet-500/40 rounded-xl p-4 flex flex-col justify-between space-y-3 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      onClick={() => onSelectPlayer(p.id)}
                      className="flex items-center gap-2.5 text-left cursor-pointer group"
                    >
                      <PlayerAvatar appearance={p.appearance} club={userClub} size={44} />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                            {p.name}
                          </span>
                          {isWonderkid && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                              <Sparkles size={10} /> 원더키드
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span
                            className={`px-1.5 py-0.2 text-[10px] font-bold rounded border ${
                              POSITION_COLORS[POSITION_GROUP[p.position]]
                            }`}
                          >
                            {p.position}
                          </span>
                          <span className="text-[11px] text-slate-400">{p.age}세</span>
                        </div>
                      </div>
                    </button>
                    <div className="text-right shrink-0">
                      <div className="text-lg font-black text-emerald-400 tabular-nums leading-none">{p.ovr}</div>
                      <div className="inline-flex items-center gap-0.5 text-amber-300 text-[10px] mt-1 tabular-nums">
                        <Star size={10} className="fill-amber-400 text-amber-400" /> 잠재 {p.hidden.potential} ({potStars.toFixed(1)}★)
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">개인 훈련</label>
                      <select
                        value={p.individualFocus}
                        onChange={(e) => onUpdatePlayerFocus(p.id, e.target.value as TrainingFocus)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-500"
                      >
                        {(Object.keys(INDIVIDUAL_FOCUS_META) as TrainingFocus[]).map((k) => (
                          <option key={k} value={k}>
                            {INDIVIDUAL_FOCUS_META[k].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">베테랑 멘토</label>
                      <select
                        value={p.mentorId ?? ''}
                        onChange={(e) => onAssignMentor(p.id, e.target.value || undefined)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-200 focus:outline-none focus:border-emerald-500"
                      >
                        <option value="">미배정</option>
                        {mentors.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.position})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    onClick={() => onPromoteYouth(p.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-violet-600/85 hover:bg-violet-500 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Award size={14} /> 1군 스쿼드 승격
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Club Facilities Upgrade */}
      <div className="panel-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-white flex items-center gap-2">
            <Building2 size={18} className="text-sky-400" /> 구단 시설 투자
          </h2>
          <span className="text-xs text-slate-300">
            가용 자금: <b className="text-emerald-400 tabular-nums">{formatMoney(userClub.budget)}</b>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {FACILITY_INFO.map((fac) => {
            const level = userClub.facilities[fac.key];
            const cost = getFacilityUpgradeCost(level);
            const isMax = level >= 5;
            const canAfford = !isMax && userClub.budget >= cost;

            return (
              <div
                key={fac.key}
                className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white">{fac.label}</span>
                    <span className={`text-sm font-black tabular-nums ${fac.accent}`}>Lv.{level} / 5</span>
                  </div>
                  {/* Level bars */}
                  <div className="flex gap-1 mt-2">
                    {[1, 2, 3, 4, 5].map((lv) => (
                      <div
                        key={lv}
                        className={`h-1.5 flex-1 rounded-full ${
                          lv <= level ? 'bg-emerald-400' : 'bg-slate-800'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2.5 leading-relaxed">{fac.desc}</p>
                </div>

                <button
                  disabled={!canAfford}
                  onClick={() => onUpgradeFacility(fac.key)}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-800 hover:bg-emerald-600 disabled:opacity-40 disabled:hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <ArrowUpCircle size={14} />
                  {isMax ? '최고 등급 달성' : `업그레이드 (${formatMoney(cost)})`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 1st Team Individual Training Table */}
      <div className="panel-card rounded-2xl p-5">
        <h3 className="text-sm font-bold text-white mb-3">1군 개인 훈련 & 멘토링 일괄 관리</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                <th className="py-2 px-2">선수</th>
                <th className="py-2 px-2">포지션</th>
                <th className="py-2 px-2 text-center">나이</th>
                <th className="py-2 px-2 text-center">OVR / 잠재</th>
                <th className="py-2 px-2">개인 집중 훈련</th>
                <th className="py-2 px-2">베테랑 멘토 (22세 이하)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {firstTeamYoung.map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/35">
                  <td className="py-2 px-2">
                    <button
                      onClick={() => onSelectPlayer(p.id)}
                      className="font-bold text-slate-100 hover:text-emerald-300 cursor-pointer"
                    >
                      {p.name}
                    </button>
                  </td>
                  <td className="py-2 px-2">
                    <span
                      className={`px-1.5 py-0.5 text-[10px] font-bold rounded border ${
                        POSITION_COLORS[POSITION_GROUP[p.position]]
                      }`}
                    >
                      {p.position}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-center tabular-nums text-slate-300">{p.age}</td>
                  <td className="py-2 px-2 text-center tabular-nums">
                    <span className="font-bold text-emerald-400">{p.ovr}</span>
                    <span className="text-slate-500"> / {p.hidden.potential}</span>
                  </td>
                  <td className="py-2 px-2">
                    <select
                      value={p.individualFocus}
                      onChange={(e) => onUpdatePlayerFocus(p.id, e.target.value as TrainingFocus)}
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200"
                    >
                      {(Object.keys(INDIVIDUAL_FOCUS_META) as TrainingFocus[]).map((k) => (
                        <option key={k} value={k}>
                          {INDIVIDUAL_FOCUS_META[k].label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 px-2">
                    {p.age <= 22 ? (
                      <select
                        value={p.mentorId ?? ''}
                        onChange={(e) => onAssignMentor(p.id, e.target.value || undefined)}
                        className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-200"
                      >
                        <option value="">미배정</option>
                        {mentors.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.position})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-[11px] text-slate-500">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
