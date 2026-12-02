import React, { useState } from 'react';
import {
  Trophy,
  ShoppingBag,
  History,
  Search,
  UserPlus,
  Calendar,
  Award,
} from 'lucide-react';
import { Club, GameState, PositionGroup } from '../../types/game';
import { DIVISION_NAMES, POSITION_COLORS, POSITION_GROUP } from '../../data/constants';
import { formatMoney } from '../../engine/attributes';
import { getSortedStandings } from '../../engine/simulation';
import { ClubBadge } from '../shared/ClubBadge';
import { PlayerAvatar } from '../shared/PlayerAvatar';

interface LeagueTransferViewProps {
  state: GameState;
  userClub: Club;
  onSelectPlayer: (playerId: string) => void;
  onBuyPlayer: (playerId: string) => void;
  onScoutPlayer: (playerId: string) => void;
}

export const LeagueTransferView: React.FC<LeagueTransferViewProps> = ({
  state,
  userClub,
  onSelectPlayer,
  onBuyPlayer,
  onScoutPlayer,
}) => {
  const [subTab, setSubTab] = useState<'standings' | 'market' | 'history'>('standings');
  const [selectedDiv, setSelectedDiv] = useState<1 | 2 | 3>(userClub.division);
  const [posFilter, setPosFilter] = useState<'ALL' | PositionGroup>('ALL');
  const [searchText, setSearchText] = useState('');

  const standings = getSortedStandings(Object.values(state.clubs), selectedDiv);
  const divClubIds = new Set(standings.map((c) => c.id));

  const topScorers = Object.values(state.players)
    .filter((p) => divClubIds.has(p.clubId) && (p.seasonStats.goals > 0 || p.seasonStats.assists > 0))
    .sort((a, b) => b.seasonStats.goals - a.seasonStats.goals || b.seasonStats.assists - a.seasonStats.assists)
    .slice(0, 8);

  const currentWeekFixtures = state.fixtures.filter(
    (f) => f.season === state.season && f.division === selectedDiv && f.week === state.week
  );

  const marketPlayers = state.transferMarketIds
    .map((id) => state.players[id])
    .filter((p) => {
      if (!p || p.clubId === userClub.id) return false;
      if (posFilter !== 'ALL' && POSITION_GROUP[p.position] !== posFilter) return false;
      if (searchText.trim() && !p.name.toLowerCase().includes(searchText.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => b.ovr - a.ovr);

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-slate-900 border border-slate-800 rounded-xl p-1 gap-1">
          <button
            onClick={() => setSubTab('standings')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'standings' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Trophy size={14} /> 리그 순위 & 일정
          </button>
          <button
            onClick={() => setSubTab('market')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'market' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <ShoppingBag size={14} /> 이적시장 & 스카우팅
          </button>
          <button
            onClick={() => setSubTab('history')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              subTab === 'history' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <History size={14} /> 역대 시즌 기록
          </button>
        </div>

        <div className="text-xs text-slate-300">
          구단 이적 예산: <b className="text-emerald-400 tabular-nums">{formatMoney(userClub.budget)}</b>
        </div>
      </div>

      {/* TAB 1: Standings & Fixtures */}
      {subTab === 'standings' && (
        <div className="space-y-5">
          {/* Division Switcher */}
          <div className="flex flex-wrap gap-2">
            {([1, 2, 3] as const).map((div) => (
              <button
                key={div}
                onClick={() => setSelectedDiv(div)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  selectedDiv === div
                    ? 'bg-slate-800 border-emerald-400 text-emerald-300'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {DIVISION_NAMES[div]}
                {userClub.division === div && ' (내 리그)'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Standings Table */}
            <div className="xl:col-span-8 panel-card rounded-2xl p-4 overflow-x-auto">
              <h3 className="text-sm font-bold text-white mb-3">{DIVISION_NAMES[selectedDiv]} 순위표</h3>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-2 px-2">#</th>
                    <th className="py-2 px-2">구단</th>
                    <th className="py-2 px-2 text-center">경기</th>
                    <th className="py-2 px-2 text-center">승</th>
                    <th className="py-2 px-2 text-center">무</th>
                    <th className="py-2 px-2 text-center">패</th>
                    <th className="py-2 px-2 text-center">득실</th>
                    <th className="py-2 px-2 text-center">승점</th>
                    <th className="py-2 px-2 text-right">최근 폼</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {standings.map((c, idx) => {
                    const pos = idx + 1;
                    const isMe = c.id === userClub.id;
                    const gd = c.stats.gf - c.stats.ga;
                    const badgeClass =
                      pos <= 2 && selectedDiv > 1
                        ? 'text-emerald-400'
                        : pos === 1 && selectedDiv === 1
                          ? 'text-amber-400'
                          : pos >= 7 && selectedDiv < 3
                            ? 'text-rose-400'
                            : 'text-slate-400';

                    return (
                      <tr key={c.id} className={isMe ? 'bg-emerald-500/12 font-bold' : 'hover:bg-slate-800/35'}>
                        <td className={`py-2.5 px-2 tabular-nums font-bold ${badgeClass}`}>{pos}</td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-2">
                            <ClubBadge club={c} size={24} />
                            <span className="text-slate-100">{c.name}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center tabular-nums text-slate-300">{c.stats.played}</td>
                        <td className="py-2.5 px-2 text-center tabular-nums text-slate-300">{c.stats.won}</td>
                        <td className="py-2.5 px-2 text-center tabular-nums text-slate-300">{c.stats.drawn}</td>
                        <td className="py-2.5 px-2 text-center tabular-nums text-slate-300">{c.stats.lost}</td>
                        <td className="py-2.5 px-2 text-center tabular-nums text-slate-300">
                          {gd >= 0 ? `+${gd}` : gd}
                        </td>
                        <td className="py-2.5 px-2 text-center tabular-nums font-black text-white">{c.stats.points}</td>
                        <td className="py-2.5 px-2 text-right">
                          <div className="inline-flex gap-1">
                            {c.stats.form.map((f, fi) => (
                              <span
                                key={fi}
                                className={`w-4 h-4 rounded text-[9px] font-bold inline-flex items-center justify-center ${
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
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Right: Round Fixtures + Top Scorers */}
            <div className="xl:col-span-4 space-y-4">
              <div className="panel-card rounded-2xl p-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5 mb-3">
                  <Calendar size={14} className="text-sky-400" /> Round {state.week} 대진표
                </h3>
                <div className="space-y-2">
                  {currentWeekFixtures.map((fix) => {
                    const h = state.clubs[fix.homeClubId];
                    const a = state.clubs[fix.awayClubId];
                    const involvesUser = h.id === userClub.id || a.id === userClub.id;
                    return (
                      <div
                        key={fix.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border text-xs ${
                          involvesUser
                            ? 'bg-emerald-500/10 border-emerald-500/35'
                            : 'bg-slate-900/60 border-slate-800/80'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 flex-1 min-w-0">
                          <ClubBadge club={h} size={18} />
                          <span className="truncate text-slate-200">{h.shortName}</span>
                        </div>
                        <div className="px-2 font-black tabular-nums text-white">
                          {fix.played ? `${fix.homeGoals} - ${fix.awayGoals}` : 'vs'}
                        </div>
                        <div className="flex items-center justify-end gap-1.5 flex-1 min-w-0">
                          <span className="truncate text-slate-200">{a.shortName}</span>
                          <ClubBadge club={a} size={18} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="panel-card rounded-2xl p-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5 mb-3">
                  <Award size={14} className="text-amber-400" /> 득점 순위
                </h3>
                {topScorers.length === 0 ? (
                  <p className="text-xs text-slate-500">아직 득점 기록이 없습니다.</p>
                ) : (
                  <div className="space-y-1.5">
                    {topScorers.map((p, i) => (
                      <button
                        key={p.id}
                        onClick={() => onSelectPlayer(p.id)}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-slate-800/50 text-xs transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-4 text-slate-500 tabular-nums">{i + 1}</span>
                          <span className="font-bold text-slate-200 truncate">{p.name}</span>
                          <span className="text-[10px] text-slate-500">{state.clubs[p.clubId]?.shortName}</span>
                        </div>
                        <div className="tabular-nums shrink-0">
                          <span className="font-black text-emerald-400">{p.seasonStats.goals}골</span>
                          <span className="text-slate-500 ml-1.5">{p.seasonStats.assists}도움</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Transfer Market */}
      {subTab === 'market' && (
        <div className="panel-card rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pg) => (
                <button
                  key={pg}
                  onClick={() => setPosFilter(pg)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    posFilter === pg
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-900 text-slate-300 border border-slate-800'
                  }`}
                >
                  {pg === 'ALL' ? '전체' : pg}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="선수 이름 검색..."
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                  <th className="py-2 px-2">선수</th>
                  <th className="py-2 px-2">소속</th>
                  <th className="py-2 px-2">포지션</th>
                  <th className="py-2 px-2 text-center">나이</th>
                  <th className="py-2 px-2 text-center">OVR</th>
                  <th className="py-2 px-2 text-center">잠재력</th>
                  <th className="py-2 px-2 text-right">이적료</th>
                  <th className="py-2 px-2 text-right">스카우팅 / 영입</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {marketPlayers.map((p) => {
                  const club = state.clubs[p.clubId];
                  const scouted = p.scoutedAccuracy >= 80;
                  const canBuy = userClub.budget >= p.marketValue;
                  return (
                    <tr key={p.id} className="hover:bg-slate-800/35">
                      <td className="py-2 px-2">
                        <button
                          onClick={() => onSelectPlayer(p.id)}
                          className="flex items-center gap-2 text-left hover:text-emerald-300 cursor-pointer"
                        >
                          <PlayerAvatar appearance={p.appearance} club={club} size={28} />
                          <span className="font-bold text-slate-100">{p.name}</span>
                        </button>
                      </td>
                      <td className="py-2 px-2 text-slate-400">{club?.name}</td>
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
                      <td className="py-2 px-2 text-center tabular-nums">
                        {scouted ? (
                          <span className="text-amber-300 font-bold">{p.hidden.potential}</span>
                        ) : (
                          <span className="text-slate-500">? ({p.scoutedAccuracy}%)</span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-amber-300 tabular-nums">
                        {formatMoney(p.marketValue)}
                      </td>
                      <td className="py-2 px-2 text-right">
                        <div className="inline-flex gap-1.5">
                          {!scouted && (
                            <button
                              disabled={userClub.budget < 15_000}
                              onClick={() => onScoutPlayer(p.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-600/80 hover:bg-sky-500 disabled:opacity-35 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              <Search size={11} /> 스카우트
                            </button>
                          )}
                          <button
                            disabled={!canBuy}
                            onClick={() => onBuyPlayer(p.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-35 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <UserPlus size={11} /> 영입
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
      )}

      {/* TAB 3: History */}
      {subTab === 'history' && (
        <div className="panel-card rounded-2xl p-5">
          <h3 className="text-sm font-bold text-white mb-3">구단 역대 시즌 성적</h3>
          {state.history.length === 0 ? (
            <div className="text-xs text-slate-400 py-8 text-center bg-slate-900/50 rounded-xl border border-slate-800">
              아직 완료된 시즌 기록이 없습니다. 첫 시즌을 완주하고 구단의 역사를 남겨보세요!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 text-[11px]">
                    <th className="py-2 px-2">시즌</th>
                    <th className="py-2 px-2">디비전</th>
                    <th className="py-2 px-2 text-center">최종 순위</th>
                    <th className="py-2 px-2 text-center">승점</th>
                    <th className="py-2 px-2">결과</th>
                    <th className="py-2 px-2">팀 득점왕</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {state.history.map((h) => (
                    <tr key={h.season}>
                      <td className="py-2.5 px-2 font-bold text-white">Season {h.season}</td>
                      <td className="py-2.5 px-2 text-slate-300">{DIVISION_NAMES[h.division]}</td>
                      <td className="py-2.5 px-2 text-center font-black text-emerald-400 tabular-nums">
                        {h.finishPosition}위
                      </td>
                      <td className="py-2.5 px-2 text-center tabular-nums text-slate-200">{h.points}점</td>
                      <td className="py-2.5 px-2">
                        {h.champion ? (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold text-[10px]">
                            🏆 우승
                          </span>
                        ) : h.promoted ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                            ⬆ 승격
                          </span>
                        ) : h.relegated ? (
                          <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold text-[10px]">
                            ⬇ 강등
                          </span>
                        ) : (
                          <span className="text-slate-400">잔류</span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-slate-300">
                        {h.topScorerName} ({h.topScorerGoals}골)
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
