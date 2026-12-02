import React from 'react';
import { Trophy, ArrowUpCircle, ArrowDownCircle, Sparkles } from 'lucide-react';
import { Club, GameState } from '../../types/game';
import { DIVISION_NAMES } from '../../data/constants';
import { formatMoney } from '../../engine/attributes';
import { getSortedStandings } from '../../engine/simulation';
import { ClubBadge } from './ClubBadge';

interface SeasonEndModalProps {
  state: GameState;
  userClub: Club;
  onStartNextSeason: () => void;
  onClose: () => void;
}

export const SeasonEndModal: React.FC<SeasonEndModalProps> = ({
  state,
  userClub,
  onStartNextSeason,
  onClose,
}) => {
  const standings = getSortedStandings(Object.values(state.clubs), userClub.division);
  const rank = standings.findIndex((c) => c.id === userClub.id) + 1;
  const promoted = userClub.division > 1 && rank <= 2;
  const relegated = userClub.division < 3 && rank >= 7;
  const champion = rank === 1;

  const basePrize = userClub.division === 1 ? 6_000_000 : userClub.division === 2 ? 2_200_000 : 850_000;
  const prizeMoney = Math.round(basePrize * (1.55 - rank * 0.12));

  const topScorer = Object.values(state.players)
    .filter((p) => p.clubId === userClub.id)
    .sort((a, b) => b.seasonStats.goals - a.seasonStats.goals)[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-br from-emerald-950/80 via-slate-900 to-slate-950 p-6 text-center border-b border-slate-800">
          <div className="flex justify-center mb-3">
            <ClubBadge club={userClub} size={64} />
          </div>
          <div className="text-xs font-bold uppercase tracking-widest text-emerald-400">
            SEASON {state.season} FINAL REPORT
          </div>
          <h2 className="text-2xl font-black text-white mt-1">{userClub.name}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{DIVISION_NAMES[userClub.division]}</p>

          <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-slate-700">
            {champion ? (
              <>
                <Trophy size={16} className="text-amber-400" />
                <span className="text-sm font-black text-amber-300">리그 우승! (1위)</span>
              </>
            ) : promoted ? (
              <>
                <ArrowUpCircle size={16} className="text-emerald-400" />
                <span className="text-sm font-black text-emerald-300">상위 리그 승격 확정! ({rank}위)</span>
              </>
            ) : relegated ? (
              <>
                <ArrowDownCircle size={16} className="text-rose-400" />
                <span className="text-sm font-black text-rose-300">하위 리그 강등 ({rank}위)</span>
              </>
            ) : (
              <span className="text-sm font-bold text-slate-200">최종 {rank}위 · 리그 잔류</span>
            )}
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
              <div className="text-[11px] text-slate-400">최종 성적</div>
              <div className="text-sm font-black text-white mt-1 tabular-nums">
                {userClub.stats.won}승 {userClub.stats.drawn}무 {userClub.stats.lost}패
              </div>
            </div>
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
              <div className="text-[11px] text-slate-400">최종 승점</div>
              <div className="text-sm font-black text-emerald-400 mt-1 tabular-nums">{userClub.stats.points}점</div>
            </div>
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
              <div className="text-[11px] text-slate-400">시즌 상금</div>
              <div className="text-sm font-black text-amber-300 mt-1 tabular-nums">{formatMoney(prizeMoney)}</div>
            </div>
          </div>

          {topScorer && (
            <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-400" /> 팀 최다 득점자
              </span>
              <span className="font-bold text-white">
                {topScorer.name} ({topScorer.seasonStats.goals}골 {topScorer.seasonStats.assists}도움)
              </span>
            </div>
          )}

          <p className="text-xs text-slate-400 text-center leading-relaxed">
            다음 시즌으로 진행하면 상금이 지급되고, 선수단 연령 업데이트 및 신규 유스 아카데미 유망주가 합류합니다.
          </p>

          <button
            onClick={onStartNextSeason}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 transition-colors cursor-pointer"
          >
            시즌 {state.season + 1} 개막하기
          </button>
        </div>
      </div>
    </div>
  );
};
