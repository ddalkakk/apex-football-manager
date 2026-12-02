import React from 'react';
import {
  X,
  Star,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  HeartPulse,
  Sparkles,
  UserPlus,
  Coins,
  Search,
  Award,
} from 'lucide-react';
import { AttributeKey, Club, Player, TrainingFocus } from '../../types/game';
import {
  ATTRIBUTE_META,
  INDIVIDUAL_FOCUS_META,
  NATIONALITIES,
  POSITION_COLORS,
  POSITION_GROUP,
} from '../../data/constants';
import {
  calculateSixAxis,
  formatMoney,
  getAttrBgClass,
  getPotentialStars,
} from '../../engine/attributes';
import { PlayerAvatar } from './PlayerAvatar';
import { RadarChart } from './RadarChart';

interface PlayerDetailModalProps {
  player: Player;
  club: Club;
  isUserPlayer: boolean;
  userClub: Club;
  mentors: Player[];
  onClose: () => void;
  onUpdateFocus?: (playerId: string, focus: TrainingFocus) => void;
  onAssignMentor?: (playerId: string, mentorId: string | undefined) => void;
  onPromoteYouth?: (playerId: string) => void;
  onSellPlayer?: (playerId: string) => void;
  onBuyPlayer?: (playerId: string) => void;
  onScoutPlayer?: (playerId: string) => void;
}

export const PlayerDetailModal: React.FC<PlayerDetailModalProps> = ({
  player,
  club,
  isUserPlayer,
  userClub,
  mentors,
  onClose,
  onUpdateFocus,
  onAssignMentor,
  onPromoteYouth,
  onSellPlayer,
  onBuyPlayer,
  onScoutPlayer,
}) => {
  const nat = NATIONALITIES.find((n) => n.code === player.nationality);
  const sixAxis = calculateSixAxis(player.attributes, player.position);
  const potStars = getPotentialStars(player.hidden.potential);
  const isScouted = isUserPlayer || player.scoutedAccuracy >= 80;
  const posGroup = POSITION_GROUP[player.position];

  const renderStarRating = (stars: number) => {
    const full = Math.floor(stars);
    const half = stars - full >= 0.5;
    return (
      <div className="flex items-center gap-0.5 text-amber-400">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            size={13}
            className={
              i < full
                ? 'fill-amber-400 text-amber-400'
                : i === full && half
                  ? 'fill-amber-400/50 text-amber-400'
                  : 'text-slate-600'
            }
          />
        ))}
      </div>
    );
  };

  const renderAttrGroup = (title: string, category: 'TECH' | 'MENTAL' | 'PHYS' | 'GK') => {
    const keys = (Object.keys(ATTRIBUTE_META) as AttributeKey[]).filter(
      (k) => ATTRIBUTE_META[k].category === category
    );
    return (
      <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3">
        <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">{title}</h4>
        <div className="space-y-1.5">
          {keys.map((k) => {
            const val = player.attributes[k];
            const prev = player.prevAttributes[k] ?? val;
            const start = player.seasonStartAttributes[k] ?? val;
            const weekDelta = Math.floor(val) - Math.floor(prev);
            const seasonDelta = Number((val - start).toFixed(1));
            const displayVal = isScouted ? Math.round(val) : `${Math.max(1, Math.round(val) - 2)}-${Math.min(20, Math.round(val) + 2)}`;

            return (
              <div key={k} className="flex items-center justify-between text-xs">
                <span className="text-slate-300 truncate pr-2">{ATTRIBUTE_META[k].label}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isUserPlayer && weekDelta > 0 && (
                    <span className="inline-flex items-center text-[10px] text-emerald-400 font-bold" title="이번 주 상승">
                      <ArrowUpRight size={11} />+{weekDelta}
                    </span>
                  )}
                  {isUserPlayer && weekDelta < 0 && (
                    <span className="inline-flex items-center text-[10px] text-rose-400 font-bold" title="이번 주 하락">
                      <ArrowDownRight size={11} />{weekDelta}
                    </span>
                  )}
                  {isUserPlayer && weekDelta === 0 && Math.abs(seasonDelta) >= 0.5 && (
                    <span
                      className={`text-[10px] tabular-nums ${seasonDelta > 0 ? 'text-emerald-500/80' : 'text-rose-500/80'}`}
                      title="시즌 누적 변화"
                    >
                      {seasonDelta > 0 ? `+${seasonDelta}` : seasonDelta}
                    </span>
                  )}
                  <span
                    className={`min-w-[28px] text-center px-1.5 py-0.5 rounded border text-[11px] tabular-nums ${
                      isScouted ? getAttrBgClass(val) : 'bg-slate-800 border-slate-700 text-slate-400'
                    }`}
                  >
                    {displayVal}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Sparkline for OVR History
  const hist = player.ovrHistory;
  const minOvr = Math.min(...hist.map((h) => h.ovr), player.ovr) - 2;
  const maxOvr = Math.max(...hist.map((h) => h.ovr), player.ovr) + 2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 md:p-6 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="daylight-shell w-full max-w-4xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative bg-gradient-to-r from-emerald-50 via-white to-sky-50 dark:from-slate-900 dark:via-[#132038] dark:to-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <PlayerAvatar appearance={player.appearance} club={club} size={70} preferCutout />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`px-2 py-0.5 text-[11px] font-bold rounded border ${POSITION_COLORS[posGroup]}`}>
                  {player.position}
                </span>
                {player.secondaryPositions.map((sp) => (
                  <span key={sp} className="px-1.5 py-0.5 text-[10px] rounded bg-slate-800 text-slate-400 border border-slate-700">
                    {sp}
                  </span>
                ))}
                {player.isYouth && (
                  <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-violet-500/20 text-violet-300 border border-violet-500/40">
                    유스 아카데미
                  </span>
                )}
                {player.injuryWeeks > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    <HeartPulse size={11} /> 부상 ({player.injuryWeeks}주)
                  </span>
                )}
              </div>
              <h2 className="text-xl font-extrabold text-white mt-1 truncate">
                #{player.jerseyNumber} {player.name}
              </h2>
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5 flex-wrap">
                <span>
                  {nat?.flag} {nat?.name ?? player.nationality}
                </span>
                <span>·</span>
                <span>{player.age}세</span>
                <span>·</span>
                <span>주발: {player.preferredFoot === 'R' ? '오른발' : player.preferredFoot === 'L' ? '왼발' : '양발'}</span>
                <span>·</span>
                <span className="text-slate-300 font-medium">{club.name}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">OVR / 잠재력</div>
              <div className="flex items-center justify-end gap-2 mt-0.5">
                <span className="text-3xl font-black text-emerald-400 tabular-nums">{player.ovr}</span>
                <div className="flex flex-col items-end">
                  {isScouted ? (
                    <>
                      {renderStarRating(potStars)}
                      <span className="text-[10px] text-amber-300/90 tabular-nums mt-0.5">
                        잠재 {player.hidden.potential}
                      </span>
                    </>
                  ) : (
                    <span className="text-[11px] text-slate-400">스카우팅 {player.scoutedAccuracy}%</span>
                  )}
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Top Summary Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Radar */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 flex flex-col items-center justify-center">
              <RadarChart stats={sixAxis} position={player.position} size={175} />
            </div>

            {/* Key Info & Traits */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-400 text-[11px]">시장 가치</div>
                  <div className="text-sm font-bold text-amber-300 tabular-nums">{formatMoney(player.marketValue)}</div>
                </div>
                <div>
                  <div className="text-slate-400 text-[11px]">주급 / 계약</div>
                  <div className="text-sm font-bold text-slate-100 tabular-nums">
                    {formatMoney(player.wage)} <span className="text-slate-400 font-normal">({player.contractYears}년)</span>
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-[11px]">체력 / 사기</div>
                  <div className="text-sm font-semibold text-slate-100 tabular-nums">
                    <span className={player.stamina < 65 ? 'text-rose-400' : 'text-emerald-400'}>{Math.round(player.stamina)}%</span>
                    {' / '}
                    <span className="text-sky-400">{Math.round(player.morale)}%</span>
                  </div>
                </div>
                <div>
                  <div className="text-slate-400 text-[11px]">시즌 기록</div>
                  <div className="text-sm font-semibold text-slate-100 tabular-nums">
                    {player.seasonStats.apps}경기 {player.seasonStats.goals}골 {player.seasonStats.assists}도움
                  </div>
                </div>
              </div>

              <div>
                <div className="text-[11px] text-slate-400 mb-1.5 flex items-center gap-1">
                  <Sparkles size={12} className="text-amber-400" /> 보유 특성 (Traits)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {player.traits.length > 0 ? (
                    player.traits.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-amber-500/15 text-amber-200 border border-amber-500/30"
                      >
                        {t}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">특성 없음</span>
                  )}
                </div>
              </div>

              {/* OVR Growth Sparkline */}
              <div>
                <div className="text-[11px] text-slate-400 mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <TrendingUp size={12} className="text-emerald-400" /> OVR 성장 추이
                  </span>
                  <span className="text-[10px] text-slate-500">
                    초기 {hist[0]?.ovr ?? player.ovr} → 현재 {player.ovr}
                  </span>
                </div>
                <div className="h-10 bg-slate-950/80 rounded-lg border border-slate-800/80 px-2 py-1 flex items-end gap-1">
                  {hist.slice(-14).map((h, i) => {
                    const pct = Math.max(15, ((h.ovr - minOvr) / Math.max(1, maxOvr - minOvr)) * 100);
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center justify-end h-full group relative">
                        <div
                          className="w-full rounded-t bg-emerald-500/70 group-hover:bg-emerald-400 transition-colors"
                          style={{ height: `${pct}%` }}
                          title={`S${h.season} W${h.week}: OVR ${h.ovr}`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Development & Actions */}
            <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-3">
              {isUserPlayer ? (
                <>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        개인 집중 훈련 (Individual Focus)
                      </label>
                      <select
                        value={player.individualFocus}
                        onChange={(e) => onUpdateFocus?.(player.id, e.target.value as TrainingFocus)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                      >
                        {(Object.keys(INDIVIDUAL_FOCUS_META) as TrainingFocus[]).map((k) => (
                          <option key={k} value={k}>
                            {INDIVIDUAL_FOCUS_META[k].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {player.age <= 22 && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                          베테랑 멘토링 (26세 이상)
                        </label>
                        <select
                          value={player.mentorId ?? ''}
                          onChange={(e) => onAssignMentor?.(player.id, e.target.value || undefined)}
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                        >
                          <option value="">멘토 미배정</option>
                          {mentors.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} ({m.position}, {m.age}세, 리더십 {Math.round(m.attributes.leadership)})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2 pt-2 border-t border-slate-800">
                    {player.isYouth && onPromoteYouth && (
                      <button
                        onClick={() => {
                          onPromoteYouth(player.id);
                          onClose();
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
                      >
                        <Award size={14} /> 1군 스쿼드 승격
                      </button>
                    )}
                    {onSellPlayer && (
                      <button
                        onClick={() => {
                          onSellPlayer(player.id);
                          onClose();
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-semibold transition-colors"
                      >
                        <Coins size={14} /> 즉시 매각 ({formatMoney(Math.round(player.marketValue * 0.9))})
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex flex-col justify-between h-full space-y-3">
                  <div className="text-xs text-slate-300 space-y-2">
                    <div className="font-semibold text-slate-200">스카우팅 리포트</div>
                    <p className="text-slate-400 leading-relaxed">
                      {isScouted
                        ? `정밀 스카우팅 완료! 잠재력 ${player.hidden.potential}, 프로의식 ${player.hidden.professionalism}/20, 빅매치 ${player.hidden.bigMatches}/20으로 평가됩니다.`
                        : `현재 스카우팅 정확도는 ${player.scoutedAccuracy}%입니다. 스카우팅을 진행하면 정확한 능력치와 숨겨진 잠재력을 확인할 수 있습니다.`}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    {!isScouted && onScoutPlayer && (
                      <button
                        disabled={userClub.budget < 15_000}
                        onClick={() => onScoutPlayer(player.id)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-bold transition-colors"
                      >
                        <Search size={14} /> 정밀 스카우팅 (€15K)
                      </button>
                    )}
                    {onBuyPlayer && (
                      <button
                        disabled={userClub.budget < player.marketValue}
                        onClick={() => {
                          onBuyPlayer(player.id);
                          onClose();
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold transition-colors"
                      >
                        <UserPlus size={14} /> 영입하기 ({formatMoney(player.marketValue)})
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 24 Attributes FM Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {renderAttrGroup('기술 (Technical)', 'TECH')}
            {renderAttrGroup('정신력 (Mental)', 'MENTAL')}
            <div className="space-y-4">
              {renderAttrGroup('피지컬 (Physical)', 'PHYS')}
              {player.position === 'GK' && renderAttrGroup('골키핑 (Goalkeeping)', 'GK')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
