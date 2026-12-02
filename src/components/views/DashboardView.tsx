import React from 'react';
import {
  Play,
  Dumbbell,
  Trophy,
  Newspaper,
  TrendingUp,
  Users,
  Wallet,
  Building2,
  ChevronRight,
  Sparkles,
} from 'lucide-react';
import { Club, Fixture, GameState, Player } from '../../types/game';
import { DIVISION_NAMES, POSITION_COLORS, POSITION_GROUP } from '../../data/constants';
import { formatMoney } from '../../engine/attributes';
import { getSortedStandings } from '../../engine/simulation';
import { ClubBadge } from '../shared/ClubBadge';
import { PlayerAvatar } from '../shared/PlayerAvatar';

interface DashboardViewProps {
  state: GameState;
  userClub: Club;
  nextFixture?: Fixture;
  onSelectPlayer: (playerId: string) => void;
  onNavigate: (tab: 'dashboard' | 'squad' | 'training' | 'league' | 'match') => void;
  onPrimaryAction: () => void;
  onMarkNewsRead: (newsId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  userClub,
  nextFixture,
  onSelectPlayer,
  onNavigate,
  onPrimaryAction,
  onMarkNewsRead,
}) => {
  const standings = getSortedStandings(Object.values(state.clubs), userClub.division);
  const userRank = standings.findIndex((c) => c.id === userClub.id) + 1;

  const userPlayers = Object.values(state.players).filter((p) => p.clubId === userClub.id);
  const firstTeam = userPlayers.filter((p) => !p.isYouth);
  const youthTeam = userPlayers.filter((p) => p.isYouth);
  const avgOvr =
    firstTeam.length > 0
      ? Math.round(firstTeam.reduce((s, p) => s + p.ovr, 0) / firstTeam.length)
      : 0;
  const weeklyWageTotal = userPlayers.reduce((s, p) => s + p.wage, 0);

  const topPerformers = [...firstTeam]
    .sort((a, b) => b.seasonStats.goals * 2 + b.seasonStats.assists - (a.seasonStats.goals * 2 + a.seasonStats.assists) || b.ovr - a.ovr)
    .slice(0, 4);

  const homeClub = nextFixture ? state.clubs[nextFixture.homeClubId] : undefined;
  const awayClub = nextFixture ? state.clubs[nextFixture.awayClubId] : undefined;

  const getTeamAvgOvr = (clubId: string) => {
    const club = state.clubs[clubId];
    if (!club) return 60;
    const starters = club.lineup
      .map((s) => (s.playerId ? state.players[s.playerId] : null))
      .filter((p): p is Player => Boolean(p));
    if (starters.length === 0) return 60;
    return Math.round(starters.reduce((s, p) => s + p.ovr, 0) / starters.length);
  };

  return (
    <div className="space-y-5">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="panel-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>리그 순위</span>
            <Trophy size={15} className="text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white tabular-nums">{userRank}위</span>
            <span className="text-xs text-slate-400 tabular-nums">/ 8팀 · {userClub.stats.points}점</span>
          </div>
          <div className="mt-1 text-[11px] text-emerald-400 truncate">{DIVISION_NAMES[userClub.division]}</div>
        </div>

        <div className="panel-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>구단 자금</span>
            <Wallet size={15} className="text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-400 tabular-nums">
            {formatMoney(userClub.budget)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400 tabular-nums">
            주간 급여 지출: {formatMoney(weeklyWageTotal)}
          </div>
        </div>

        <div className="panel-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>선수단 전력</span>
            <Users size={15} className="text-sky-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white tabular-nums">OVR {avgOvr}</span>
            <span className="text-xs text-slate-400">1군 {firstTeam.length}명</span>
          </div>
          <div className="mt-1 text-[11px] text-violet-300">유스 아카데미 유망주 {youthTeam.length}명 육성 중</div>
        </div>

        <div className="panel-card rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>구단 시설 등급</span>
            <Building2 size={15} className="text-violet-400" />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-0.5 text-xs">
            <span className="text-slate-300">훈련장 <b className="text-emerald-400">Lv.{userClub.facilities.training}</b></span>
            <span className="text-slate-300">유스 <b className="text-violet-400">Lv.{userClub.facilities.youth}</b></span>
            <span className="text-slate-300">스카우트 <b className="text-sky-400">Lv.{userClub.facilities.scouting}</b></span>
            <span className="text-slate-300">메디컬 <b className="text-rose-400">Lv.{userClub.facilities.medical}</b></span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 cols: Next Match + Training Highlights + News */}
        <div className="lg:col-span-2 space-y-5">
          {/* Next Match Card (FotMob / FM26 Hero Style) */}
          <div className="panel-card rounded-2xl p-5 relative overflow-hidden">
            {homeClub && awayClub && (
              <>
                <div
                  className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full blur-3xl opacity-15"
                  style={{ backgroundColor: homeClub.primaryColor }}
                />
                <div
                  className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-15"
                  style={{ backgroundColor: awayClub.primaryColor }}
                />
              </>
            )}

            <div className="relative flex items-center justify-between mb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    {state.phase === 'MATCH_DAY' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-live-dot" />
                    )}
                    SEASON {state.season} · ROUND {state.week} / {state.totalWeeks}
                  </span>
                </div>
                <h2 className="text-lg font-extrabold text-white mt-1.5">
                  {state.phase === 'SEASON_END'
                    ? '시즌 종료 — 최종 결산 대기 중'
                    : state.phase === 'WEEK_PREP'
                      ? '주간 훈련 & 경기 준비'
                      : '매치데이! 킥오프 준비 완료'}
                </h2>
              </div>
              <button
                onClick={() => onNavigate('squad')}
                className="text-xs text-slate-300 hover:text-emerald-400 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-emerald-500/40 transition-colors cursor-pointer"
              >
                전술 점검 <ChevronRight size={14} />
              </button>
            </div>

            {/* Season progress bar */}
            <div className="relative mb-4">
              <div className="h-1 w-full bg-slate-800/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-sky-400 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.round((state.week / state.totalWeeks) * 100))}%` }}
                />
              </div>
            </div>

            {homeClub && awayClub && state.phase !== 'SEASON_END' ? (
              <div className="relative bg-slate-950/75 border border-slate-800/90 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 flex-1 justify-end sm:justify-start">
                  <ClubBadge club={homeClub} size={52} />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">HOME</div>
                    <div className="font-extrabold text-white text-sm sm:text-base">{homeClub.name}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[11px] font-bold text-emerald-400 tabular-nums">
                        XI OVR {getTeamAvgOvr(homeClub.id)}
                      </span>
                      <div className="flex gap-0.5">
                        {homeClub.stats.form.slice(-5).map((f, i) => (
                          <span
                            key={i}
                            className={`w-3.5 h-3.5 rounded text-[9px] font-black inline-flex items-center justify-center ${
                              f === 'W'
                                ? 'bg-emerald-500/25 text-emerald-300'
                                : f === 'D'
                                  ? 'bg-amber-500/25 text-amber-300'
                                  : 'bg-rose-500/25 text-rose-300'
                            }`}
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800">
                  <span className="text-xs font-black tracking-widest text-slate-300">VS</span>
                  <span className="text-[10px] text-emerald-400 font-bold mt-0.5">{userClub.formation}</span>
                </div>

                <div className="flex items-center gap-3.5 flex-1 justify-start sm:justify-end text-left sm:text-right">
                  <div className="order-2 sm:order-1">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">AWAY</div>
                    <div className="font-extrabold text-white text-sm sm:text-base">{awayClub.name}</div>
                    <div className="flex items-center justify-start sm:justify-end gap-2 mt-1">
                      <div className="flex gap-0.5">
                        {awayClub.stats.form.slice(-5).map((f, i) => (
                          <span
                            key={i}
                            className={`w-3.5 h-3.5 rounded text-[9px] font-black inline-flex items-center justify-center ${
                              f === 'W'
                                ? 'bg-emerald-500/25 text-emerald-300'
                                : f === 'D'
                                  ? 'bg-amber-500/25 text-amber-300'
                                  : 'bg-rose-500/25 text-rose-300'
                            }`}
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                      <span className="text-[11px] font-bold text-sky-400 tabular-nums">
                        XI OVR {getTeamAvgOvr(awayClub.id)}
                      </span>
                    </div>
                  </div>
                  <div className="order-1 sm:order-2">
                    <ClubBadge club={awayClub} size={52} />
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-5 text-center text-sm text-slate-300">
                모든 리그 경기가 종료되었습니다. 시즌 결산을 확인하고 다음 시즌을 시작하세요!
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-400">
                {state.phase === 'WEEK_PREP'
                  ? '훈련 계획을 점검한 뒤 주간 훈련을 실행하면 매치데이로 이동합니다.'
                  : state.phase === 'MATCH_DAY'
                    ? '선수단 훈련이 완료되었습니다. 2D 라이브 매치 엔진에서 경기를 지휘하세요!'
                    : '승격/강등 결과 및 신규 유스 인테이크가 대기 중입니다.'}
              </div>
              <button
                onClick={onPrimaryAction}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                {state.phase === 'WEEK_PREP' ? (
                  <>
                    <Dumbbell size={16} /> 주간 훈련 진행
                  </>
                ) : state.phase === 'MATCH_DAY' ? (
                  <>
                    <Play size={16} className="fill-slate-950" /> 매치데이 입장
                  </>
                ) : (
                  <>
                    <Trophy size={16} /> 시즌 결산 보기
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Weekly Training Highlights */}
          {state.lastTrainingHighlights.length > 0 && (
            <div className="panel-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <TrendingUp size={16} className="text-emerald-400" /> 최근 주간 훈련 성장 하이라이트
                </h3>
                <button
                  onClick={() => onNavigate('training')}
                  className="text-xs text-emerald-400 hover:underline"
                >
                  훈련장 이동
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {state.lastTrainingHighlights.map((h, i) => (
                  <button
                    key={`${h.playerId}-${i}`}
                    onClick={() => onSelectPlayer(h.playerId)}
                    className="flex items-center justify-between bg-slate-900/80 hover:bg-slate-800/90 border border-emerald-500/25 rounded-lg px-3 py-2 text-left transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-100 truncate">{h.playerName}</div>
                      <div className="text-[11px] text-slate-400">{h.gainedAttr}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-extrabold tabular-nums">
                      +{h.delta}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Club News Inbox */}
          <div className="panel-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Newspaper size={16} className="text-sky-400" /> 구단 뉴스 & 리포트
              </h3>
              <span className="text-[11px] text-slate-400">
                미확인 {state.news.filter((n) => !n.read).length}건
              </span>
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {state.news.slice(0, 10).map((item) => (
                <div
                  key={item.id}
                  onClick={() => onMarkNewsRead(item.id)}
                  className={`p-3 rounded-xl border transition-colors cursor-pointer ${
                    item.read
                      ? 'bg-slate-900/40 border-slate-800/70'
                      : 'bg-slate-900/90 border-emerald-500/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {!item.read && <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />}
                      <span className="text-xs font-bold text-slate-100 truncate">{item.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                      S{item.season} W{item.week}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{item.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Mini Standings + Top Performers */}
        <div className="space-y-5">
          {/* Mini League Table */}
          <div className="panel-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Trophy size={15} className="text-amber-400" /> 디비전 {userClub.division} 순위
              </h3>
              <button
                onClick={() => onNavigate('league')}
                className="text-xs text-slate-400 hover:text-emerald-400"
              >
                전체 보기
              </button>
            </div>
            <div className="space-y-1">
              {standings.map((c, idx) => {
                const isMe = c.id === userClub.id;
                const pos = idx + 1;
                const zoneColor =
                  pos <= 2 && userClub.division > 1
                    ? 'border-l-2 border-l-emerald-400'
                    : pos === 1 && userClub.division === 1
                      ? 'border-l-2 border-l-amber-400'
                      : pos >= 7 && userClub.division < 3
                        ? 'border-l-2 border-l-rose-400'
                        : 'border-l-2 border-l-transparent';

                return (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs ${zoneColor} ${
                      isMe ? 'bg-emerald-500/15 text-white font-bold' : 'text-slate-300 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-4 text-center text-slate-400 tabular-nums">{pos}</span>
                      <ClubBadge club={c} size={20} />
                      <span className="truncate">{c.name}</span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                      <span className="text-slate-400 text-[11px]">{c.stats.played}G</span>
                      <span className="text-slate-400 text-[11px] w-6 text-right">
                        {c.stats.gf - c.stats.ga >= 0 ? `+${c.stats.gf - c.stats.ga}` : c.stats.gf - c.stats.ga}
                      </span>
                      <span className="font-bold text-white w-5 text-right">{c.stats.points}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
              <span>{userClub.division > 1 ? '🟢 상위 2팀 승격' : '🟡 1위 우승'}</span>
              <span>{userClub.division < 3 ? '🔴 하위 2팀 강등' : '강등 없음'}</span>
            </div>
          </div>

          {/* Key Players */}
          <div className="panel-card rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles size={15} className="text-amber-400" /> 팀 핵심 선수
              </h3>
              <button
                onClick={() => onNavigate('squad')}
                className="text-xs text-slate-400 hover:text-emerald-400"
              >
                스쿼드
              </button>
            </div>
            <div className="space-y-2">
              {topPerformers.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onSelectPlayer(p.id)}
                  className="w-full flex items-center justify-between p-2 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar appearance={p.appearance} club={userClub} size={36} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{p.name}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`px-1.5 py-0.2 text-[10px] font-bold rounded border ${
                            POSITION_COLORS[POSITION_GROUP[p.position]]
                          }`}
                        >
                          {p.position}
                        </span>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {p.seasonStats.goals}G {p.seasonStats.assists}A
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-black text-emerald-400 tabular-nums">{p.ovr}</div>
                    <div className="text-[10px] text-slate-400 tabular-nums">
                      평점 {p.seasonStats.avgRating > 0 ? p.seasonStats.avgRating.toFixed(1) : '-'}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
