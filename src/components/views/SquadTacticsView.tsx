import React, { useState } from 'react';
import {
  Wand2,
  Sliders,
  ArrowLeftRight,
  HeartPulse,
  Info,
  Star,
} from 'lucide-react';
import {
  Club,
  FormationId,
  GameState,
  Mentality,
  PassingStyle,
  Player,
  PlayerRole,
  PressingLevel,
  TeamTactics,
  TempoLevel,
} from '../../types/game';
import {
  ATTRIBUTE_META,
  FORMATIONS,
  POSITION_COLORS,
  POSITION_GROUP,
  POSITION_ORDER,
  ROLE_META,
} from '../../data/constants';
import { getPositionFamiliarity, getPotentialStars } from '../../engine/attributes';
import { PlayerAvatar } from '../shared/PlayerAvatar';

interface SquadTacticsViewProps {
  state: GameState;
  userClub: Club;
  onSelectPlayer: (playerId: string) => void;
  onChangeFormation: (formation: FormationId) => void;
  onAutoPick: () => void;
  onUpdateTactics: (tactics: TeamTactics) => void;
  onUpdateSlotRole: (slotIndex: number, role: PlayerRole) => void;
  onSwapPlayers: (source: { type: 'slot'; index: number } | { type: 'squad'; playerId: string }, target: { type: 'slot'; index: number } | { type: 'squad'; playerId: string }) => void;
}

export const SquadTacticsView: React.FC<SquadTacticsViewProps> = ({
  state,
  userClub,
  onSelectPlayer,
  onChangeFormation,
  onAutoPick,
  onUpdateTactics,
  onUpdateSlotRole,
  onSwapPlayers,
}) => {
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number | null>(null);
  const [selectedSquadPlayerId, setSelectedSquadPlayerId] = useState<string | null>(null);
  const [recentDropSlot, setRecentDropSlot] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'pos' | 'ovr' | 'age' | 'stamina'>('pos');

  const triggerDropRipple = (idx: number) => {
    setRecentDropSlot(idx);
    window.setTimeout(() => setRecentDropSlot((cur) => (cur === idx ? null : cur)), 650);
  };

  const firstTeam = Object.values(state.players)
    .filter((p) => p.clubId === userClub.id && !p.isYouth)
    .sort((a, b) => {
      if (sortBy === 'ovr') return b.ovr - a.ovr;
      if (sortBy === 'age') return a.age - b.age;
      if (sortBy === 'stamina') return b.stamina - a.stamina;
      return POSITION_ORDER[a.position] - POSITION_ORDER[b.position] || b.ovr - a.ovr;
    });

  const starterIds = new Set(userClub.lineup.map((s) => s.playerId).filter(Boolean));
  const subIds = new Set(userClub.subs);

  const selectedSlot = selectedSlotIdx !== null ? userClub.lineup[selectedSlotIdx] : null;
  const validRolesForSelectedSlot: PlayerRole[] = selectedSlot
    ? (Object.keys(ROLE_META) as PlayerRole[]).filter((r) =>
        ROLE_META[r].validPositions.includes(selectedSlot.position)
      )
    : [];

  const handleSlotClick = (idx: number) => {
    if (selectedSquadPlayerId) {
      onSwapPlayers({ type: 'squad', playerId: selectedSquadPlayerId }, { type: 'slot', index: idx });
      setSelectedSquadPlayerId(null);
      setSelectedSlotIdx(null);
      triggerDropRipple(idx);
      return;
    }
    if (selectedSlotIdx !== null && selectedSlotIdx !== idx) {
      onSwapPlayers({ type: 'slot', index: selectedSlotIdx }, { type: 'slot', index: idx });
      setSelectedSlotIdx(null);
      triggerDropRipple(idx);
      return;
    }
    setSelectedSlotIdx(selectedSlotIdx === idx ? null : idx);
  };

  const handleSquadSwapClick = (player: Player) => {
    if (player.injuryWeeks > 0) return;
    if (selectedSlotIdx !== null) {
      const targetIdx = selectedSlotIdx;
      onSwapPlayers({ type: 'slot', index: targetIdx }, { type: 'squad', playerId: player.id });
      setSelectedSlotIdx(null);
      setSelectedSquadPlayerId(null);
      triggerDropRipple(targetIdx);
      return;
    }
    setSelectedSquadPlayerId(selectedSquadPlayerId === player.id ? null : player.id);
  };

  const startersList = userClub.lineup
    .map((s) => (s.playerId ? state.players[s.playerId] : null))
    .filter((p): p is Player => Boolean(p));
  const xiAvgOvr =
    startersList.length > 0
      ? (startersList.reduce((s, p) => s + p.ovr, 0) / startersList.length).toFixed(1)
      : '0';

  return (
    <div className="space-y-5">
      {/* Top Bar: Formation & Auto-Pick */}
      <div className="panel-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs font-bold text-slate-400">포메이션</span>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(FORMATIONS) as FormationId[]).map((fId) => (
              <button
                key={fId}
                onClick={() => {
                  onChangeFormation(fId);
                  setSelectedSlotIdx(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  userClub.formation === fId
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 border border-slate-700 hover:border-slate-500'
                }`}
              >
                {fId}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-300">
            베스트 11 평균 <span className="font-black text-emerald-400 tabular-nums">OVR {xiAvgOvr}</span>
          </div>
          <button
            onClick={onAutoPick}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Wand2 size={14} /> 최적 선발 자동 추천
          </button>
        </div>
      </div>

      {/* Main Grid: Pitch + Tactics/Role Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* 2D Interactive Pitch */}
        <div className="xl:col-span-7 panel-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-2.5">
            <div>
              <h3 className="text-sm font-bold text-white">{FORMATIONS[userClub.formation].label}</h3>
              <p className="text-[11px] text-slate-400">{FORMATIONS[userClub.formation].desc}</p>
            </div>
            <span className="text-[11px] text-emerald-400/90 flex items-center gap-1">
              <ArrowLeftRight size={12} /> 선수 클릭 후 다른 슬롯/선수 클릭으로 교체
            </span>
          </div>

          <div className="pitch-3d-wrap">
          <div
            className="pitch-3d-board pitch-surface relative w-full aspect-[16/10] rounded-2xl overflow-hidden border-2 border-emerald-600/40 select-none"
            style={{
              background:
                'repeating-linear-gradient(90deg, #0f5132 0px, #0f5132 8%, #14633e 8%, #14633e 16%)',
            }}
          >
            {/* Pitch SVG lines */}
            <svg viewBox="0 0 1000 625" className="absolute inset-0 w-full h-full pointer-events-none opacity-45">
              <rect x="20" y="20" width="960" height="585" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <line x1="500" y1="20" x2="500" y2="605" stroke="#e2f8ec" strokeWidth="3" />
              <circle cx="500" cy="312.5" r="78" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <circle cx="500" cy="312.5" r="4" fill="#e2f8ec" />
              {/* Left penalty box */}
              <rect x="20" y="162" width="145" height="300" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <rect x="20" y="232" width="52" height="160" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              {/* Right penalty box */}
              <rect x="835" y="162" width="145" height="300" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <rect x="928" y="232" width="52" height="160" fill="none" stroke="#e2f8ec" strokeWidth="3" />
            </svg>

            {/* Players on Pitch (FM26 Style Face + Role Nodes) */}
            {userClub.lineup.map((slot) => {
              const player = slot.playerId ? state.players[slot.playerId] : null;
              const isSelected = selectedSlotIdx === slot.slotIndex;
              const fam = player ? getPositionFamiliarity(player, slot.position) : 0;
              const famColor =
                fam >= 95
                  ? 'bg-emerald-400'
                  : fam >= 75
                    ? 'bg-amber-400'
                    : 'bg-rose-500';

              return (
                <button
                  key={slot.slotIndex}
                  type="button"
                  onClick={() => handleSlotClick(slot.slotIndex)}
                  style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer transition-transform ${
                    isSelected ? 'animate-token-lift z-20' : 'hover:scale-108 z-10'
                  }`}
                >
                  {recentDropSlot === slot.slotIndex && (
                    <span className="pointer-events-none absolute top-5 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-emerald-300 animate-drop-ripple" />
                  )}
                  <div
                    className={`relative rounded-full p-0.5 shadow-xl transition-all ${
                      isSelected
                        ? 'ring-4 ring-amber-400/70 bg-amber-400'
                        : 'bg-white/75 group-hover:bg-emerald-400'
                    }`}
                  >
                    {player ? (
                      <PlayerAvatar
                        appearance={player.appearance}
                        club={
                          slot.position === 'GK'
                            ? { primaryColor: '#f59e0b', secondaryColor: '#1e293b', accentColor: '#fef08a' }
                            : userClub
                        }
                        size={40}
                        className="border-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-900 flex items-center justify-center text-xs font-black text-slate-400">
                        ?
                      </div>
                    )}

                    {/* OVR Pill */}
                    {player && (
                      <span className="absolute -bottom-1 -right-1 px-1.5 py-0.2 rounded-md bg-slate-950 border border-emerald-400/70 text-[10px] font-black text-emerald-300 tabular-nums shadow">
                        {player.ovr}
                      </span>
                    )}

                    {/* Familiarity Dot */}
                    {player && (
                      <span
                        className={`absolute -top-0.5 -left-0.5 w-3 h-3 rounded-full border-2 border-slate-950 ${famColor}`}
                        title={`포지션 적합도 ${fam}%`}
                      />
                    )}
                  </div>

                  <div className="mt-1.5 px-1.5 py-0.5 rounded-md bg-slate-950/90 border border-slate-700/80 text-[10px] font-bold text-white whitespace-nowrap max-w-[92px] truncate shadow-md">
                    <span className="text-emerald-300 mr-1">{slot.position}</span>
                    {player ? player.name : '공석'}
                  </div>
                  {player && (
                    <div className="w-12 h-1 bg-slate-900/90 rounded-full overflow-hidden mt-0.5 border border-slate-800">
                      <div
                        className={`h-full ${player.stamina < 65 ? 'bg-rose-400' : 'bg-emerald-400'}`}
                        style={{ width: `${Math.round(player.stamina)}%` }}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          </div>

          {/* Quick Bench Bar */}
          <div className="mt-3 pt-3 border-t border-slate-800/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400">교체 벤치 (클릭하여 선발 슬롯과 즉시 교체)</span>
              <span className="text-[10px] text-slate-500">{userClub.subs.length}명 대기</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {userClub.subs.map((subId) => {
                const p = state.players[subId];
                if (!p) return null;
                const isPicked = selectedSquadPlayerId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSquadSwapClick(p)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                      isPicked
                        ? 'bg-amber-400/20 border-amber-400 text-amber-200 font-bold'
                        : selectedSlotIdx !== null
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/25'
                          : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span className="font-bold text-emerald-400">{p.position}</span>
                    <span>{p.name}</span>
                    <span className="text-[10px] font-black text-slate-400 tabular-nums">{p.ovr}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Panel: Selected Slot Role + Team Tactics */}
        <div className="xl:col-span-5 space-y-4">
          {/* Selected Slot Role Editor */}
          <div className="panel-card rounded-2xl p-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
              <Info size={15} className="text-emerald-400" /> 포지션 역할 (Player Role)
            </h3>
            {selectedSlot ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between bg-slate-900/80 rounded-xl p-3 border border-slate-800">
                  <div>
                    <div className="text-xs text-emerald-400 font-bold">{selectedSlot.position} 슬롯</div>
                    <div className="text-sm font-bold text-white">
                      {selectedSlot.playerId ? state.players[selectedSlot.playerId]?.name : '선수 미배정'}
                    </div>
                  </div>
                  {selectedSlot.playerId && (
                    <button
                      onClick={() => onSelectPlayer(selectedSlot.playerId!)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                    >
                      상세 프로필
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-2">
                  {validRolesForSelectedSlot.map((roleKey) => {
                    const meta = ROLE_META[roleKey];
                    const active = selectedSlot.role === roleKey;
                    return (
                      <button
                        key={roleKey}
                        onClick={() => onUpdateSlotRole(selectedSlot.slotIndex, roleKey)}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-400 text-white'
                            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-xs font-bold">{meta.label}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{meta.desc}</div>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {meta.keyAttrs.map((ak) => (
                            <span key={ak} className="px-1.5 py-0.5 rounded bg-slate-950/80 text-[10px] text-emerald-300">
                              {ATTRIBUTE_META[ak].short}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 bg-slate-900/50 rounded-xl p-4 border border-slate-800/80">
                피치 위 선수 아이콘을 클릭하면 해당 포지션의 세부 역할(롤)을 설정하거나 다른 선수와 자리를 교체할 수 있습니다.
              </div>
            )}
          </div>

          {/* Team Tactical Instructions */}
          <div className="panel-card rounded-2xl p-4 space-y-3.5">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sliders size={15} className="text-sky-400" /> 팀 전술 지침
            </h3>

            {/* Mentality */}
            <div>
              <div className="text-[11px] font-semibold text-slate-400 mb-1.5">공격 성향 (Mentality)</div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    ['DEFENSIVE', '수비적'],
                    ['BALANCED', '밸런스'],
                    ['ATTACKING', '공격적'],
                    ['ALL_OUT', '전면 공격'],
                  ] as [Mentality, string][]
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    onClick={() => onUpdateTactics({ ...userClub.tactics, mentality: val })}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      userClub.tactics.mentality === val
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Pressing */}
            <div>
              <div className="text-[11px] font-semibold text-slate-400 mb-1.5">압박 강도 (Pressing)</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['LOW', '낮은 블록'],
                    ['MEDIUM', '중간 압박'],
                    ['HIGH', '게겐프레싱'],
                  ] as [PressingLevel, string][]
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    onClick={() => onUpdateTactics({ ...userClub.tactics, pressing: val })}
                    className={`py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                      userClub.tactics.pressing === val
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Tempo & Passing */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-semibold text-slate-400 mb-1.5">경기 템포</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['SLOW', '느림'],
                      ['NORMAL', '보통'],
                      ['FAST', '빠름'],
                    ] as [TempoLevel, string][]
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      onClick={() => onUpdateTactics({ ...userClub.tactics, tempo: val })}
                      className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        userClub.tactics.tempo === val
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-800'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-slate-400 mb-1.5">패스 스타일</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['SHORT', '짧게'],
                      ['MIXED', '혼합'],
                      ['DIRECT', '직선'],
                    ] as [PassingStyle, string][]
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      onClick={() => onUpdateTactics({ ...userClub.tactics, passing: val })}
                      className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        userClub.tactics.passing === val
                          ? 'bg-violet-400 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-800'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full First-Team Squad Table */}
      <div className="panel-card rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-bold text-white">1군 스쿼드 ({firstTeam.length}명)</h3>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 mr-1">정렬:</span>
            {(
              [
                ['pos', '포지션'],
                ['ovr', 'OVR'],
                ['age', '나이'],
                ['stamina', '체력'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                onClick={() => setSortBy(k)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                  sortBy === k ? 'bg-slate-700 text-white' : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                <th className="py-2 px-2">상태</th>
                <th className="py-2 px-2">선수</th>
                <th className="py-2 px-2">포지션</th>
                <th className="py-2 px-2 text-center">나이</th>
                <th className="py-2 px-2 text-center">OVR</th>
                <th className="py-2 px-2 text-center">잠재력</th>
                <th className="py-2 px-2">체력</th>
                <th className="py-2 px-2 text-center">기록 (골/도움)</th>
                <th className="py-2 px-2 text-right">교체 / 프로필</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {firstTeam.map((p) => {
                const isStarter = starterIds.has(p.id);
                const isSub = subIds.has(p.id);
                const isPicked = selectedSquadPlayerId === p.id;
                const potStars = getPotentialStars(p.hidden.potential);

                return (
                  <tr
                    key={p.id}
                    className={`transition-colors ${
                      isPicked ? 'bg-amber-500/15' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-2 px-2">
                      {p.injuryWeeks > 0 ? (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                          <HeartPulse size={10} /> {p.injuryWeeks}주
                        </span>
                      ) : isStarter ? (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                          선발
                        </span>
                      ) : isSub ? (
                        <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 text-[10px] font-bold">
                          벤치
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 text-[10px]">
                          후보
                        </span>
                      )}
                    </td>
                    <td className="py-2 px-2">
                      <button
                        onClick={() => onSelectPlayer(p.id)}
                        className="flex items-center gap-2 text-left hover:text-emerald-300 transition-colors cursor-pointer"
                      >
                        <PlayerAvatar appearance={p.appearance} club={userClub} size={28} />
                        <div>
                          <div className="font-bold text-slate-100">{p.name}</div>
                          <div className="text-[10px] text-slate-500">#{p.jerseyNumber}</div>
                        </div>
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
                    <td className="py-2 px-2 text-center font-black text-emerald-400 tabular-nums">{p.ovr}</td>
                    <td className="py-2 px-2 text-center">
                      <span className="inline-flex items-center gap-0.5 text-amber-300 tabular-nums text-[11px]">
                        <Star size={11} className="fill-amber-400 text-amber-400" /> {potStars.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-2 px-2">
                      <div className="flex items-center gap-1.5">
                        <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${p.stamina < 65 ? 'bg-rose-400' : 'bg-emerald-400'}`}
                            style={{ width: `${Math.round(p.stamina)}%` }}
                          />
                        </div>
                        <span className="text-[10px] tabular-nums text-slate-400">{Math.round(p.stamina)}%</span>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-center tabular-nums text-slate-300">
                      {p.seasonStats.goals} / {p.seasonStats.assists}
                    </td>
                    <td className="py-2 px-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          disabled={p.injuryWeeks > 0}
                          onClick={() => handleSquadSwapClick(p)}
                          className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-35 ${
                            isPicked
                              ? 'bg-amber-400 text-slate-950'
                              : selectedSlotIdx !== null
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                          }`}
                        >
                          {selectedSlotIdx !== null ? '이 선수 투입' : isPicked ? '선택됨' : '교체 선택'}
                        </button>
                        <button
                          onClick={() => onSelectPlayer(p.id)}
                          className="px-2 py-1 rounded bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 text-[11px] cursor-pointer"
                        >
                          상세
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
