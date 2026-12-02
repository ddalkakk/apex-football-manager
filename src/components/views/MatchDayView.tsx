import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  FastForward,
  ArrowLeftRight,
  Sliders,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import {
  Club,
  Fixture,
  GameState,
  MatchEventSummary,
  Mentality,
  Player,
  PressingLevel,
} from '../../types/game';
import { LiveMatchOutcome, simulateQuickMatch } from '../../engine/simulation';
import { ClubBadge } from '../shared/ClubBadge';
import { PlayerAvatar } from '../shared/PlayerAvatar';

interface MatchDayViewProps {
  state: GameState;
  fixture: Fixture;
  userClub: Club;
  onFinishMatch: (fixtureId: string, outcome: LiveMatchOutcome) => void;
}

interface SimPlayerState {
  player: Player;
  slotIndex: number;
  baseX: number; // 0..100 (already oriented for home or away)
  baseY: number;
  x: number;
  y: number;
  stamina: number;
  rating: number;
  goals: number;
  assists: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getRatingPillClass(rating: number): string {
  if (rating >= 8.0) return 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50';
  if (rating >= 7.0) return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/45';
  if (rating >= 6.2) return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
  return 'bg-rose-500/20 text-rose-300 border-rose-400/45';
}

export const MatchDayView: React.FC<MatchDayViewProps> = ({
  state,
  fixture,
  userClub,
  onFinishMatch,
}) => {
  const homeClub = state.clubs[fixture.homeClubId];
  const awayClub = state.clubs[fixture.awayClubId];
  const userIsHome = homeClub.id === userClub.id;

  const buildStarters = (club: Club, isHome: boolean): SimPlayerState[] => {
    return club.lineup
      .map((slot) => {
        const p = slot.playerId ? state.players[slot.playerId] : null;
        if (!p) return null;
        const bx = isHome ? slot.x * 0.88 + 4 : 100 - (slot.x * 0.88 + 4);
        const by = slot.y;
        return {
          player: p,
          slotIndex: slot.slotIndex,
          baseX: bx,
          baseY: by,
          x: bx,
          y: by,
          stamina: p.stamina,
          rating: 6.5,
          goals: 0,
          assists: 0,
        };
      })
      .filter((x): x is SimPlayerState => Boolean(x));
  };

  const [minute, setMinute] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<1 | 2 | 4>(2);
  const [isFinished, setIsFinished] = useState(false);

  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [homeShots, setHomeShots] = useState(0);
  const [awayShots, setAwayShots] = useState(0);
  const [homeShotsOn, setHomeShotsOn] = useState(0);
  const [awayShotsOn, setAwayShotsOn] = useState(0);
  const [homeXG, setHomeXG] = useState(0);
  const [awayXG, setAwayXG] = useState(0);
  const [homePossTicks, setHomePossTicks] = useState(1);
  const [awayPossTicks, setAwayPossTicks] = useState(1);

  const [homeStarters, setHomeStarters] = useState<SimPlayerState[]>(() => buildStarters(homeClub, true));
  const [awayStarters, setAwayStarters] = useState<SimPlayerState[]>(() => buildStarters(awayClub, false));
  const [userBench, setUserBench] = useState<Player[]>(() =>
    userClub.subs.map((id) => state.players[id]).filter((p): p is Player => Boolean(p))
  );
  const [subsUsed, setSubsUsed] = useState(0);
  const [selectedSubOutIdx, setSelectedSubOutIdx] = useState<number | null>(null);
  const [playedIds, setPlayedIds] = useState<Set<string>>(() => {
    const s = new Set<string>();
    homeClub.lineup.forEach((sl) => sl.playerId && s.add(sl.playerId));
    awayClub.lineup.forEach((sl) => sl.playerId && s.add(sl.playerId));
    return s;
  });

  const [mentality, setMentality] = useState<Mentality>(userClub.tactics.mentality);
  const [pressing, setPressing] = useState<PressingLevel>(userClub.tactics.pressing);

  const [ballPos, setBallPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [possessionSide, setPossessionSide] = useState<'HOME' | 'AWAY'>('HOME');
  // Sofascore-style Match Momentum (-100..+100 per minute; positive = Home, negative = Away)
  const [momentumHistory, setMomentumHistory] = useState<{ minute: number; value: number; goal?: 'HOME' | 'AWAY' }[]>([]);
  const [events, setEvents] = useState<MatchEventSummary[]>([
    {
      minute: 0,
      type: 'CHANCE',
      clubId: homeClub.id,
      text: `🏟️ ${homeClub.name} vs ${awayClub.name} 경기가 곧 킥오프됩니다!`,
    },
  ]);
  const [goalBanner, setGoalBanner] = useState<{
    teamName: string;
    scorerName: string;
    scorerPlayer: Player;
    club: Club;
    color: string;
  } | null>(null);

  // Refs to access latest state inside interval cleanly
  const stateRef = useRef({
    minute,
    homeStarters,
    awayStarters,
    mentality,
    pressing,
    possessionSide,
    homeGoals,
    awayGoals,
  });
  stateRef.current = {
    minute,
    homeStarters,
    awayStarters,
    mentality,
    pressing,
    possessionSide,
    homeGoals,
    awayGoals,
  };

  useEffect(() => {
    if (!isPlaying || isFinished) return;
    const ms = speed === 1 ? 450 : speed === 2 ? 230 : 105;

    const timer = window.setInterval(() => {
      const cur = stateRef.current;
      const nextMin = cur.minute + 1;
      if (nextMin > 90) {
        setIsPlaying(false);
        setIsFinished(true);
        setEvents((prev) => [
          {
            minute: 90,
            type: 'CHANCE',
            clubId: homeClub.id,
            text: `🏁 경기 종료! 최종 스코어 ${homeClub.name} ${cur.homeGoals} - ${cur.awayGoals} ${awayClub.name}`,
          },
          ...prev,
        ]);
        return;
      }

      setMinute(nextMin);

      if (nextMin === 45) {
        setEvents((prev) => [
          {
            minute: 45,
            type: 'CHANCE',
            clubId: homeClub.id,
            text: `⏱️ 전반전 종료! 하프타임 스코어 ${homeClub.shortName} ${cur.homeGoals} - ${cur.awayGoals} ${awayClub.shortName}`,
          },
          ...prev,
        ]);
      }

      // Compute live strengths
      const calcPower = (list: SimPlayerState[], isUserSide: boolean) => {
        if (list.length === 0) return 55;
        const avgOvr = list.reduce((s, x) => s + x.player.ovr, 0) / list.length;
        const avgSta = list.reduce((s, x) => s + x.stamina, 0) / list.length;
        const pressBoost = isUserSide && cur.pressing === 'HIGH' ? 1.8 : isUserSide && cur.pressing === 'LOW' ? -0.8 : 0;
        return avgOvr * (0.85 + (avgSta / 100) * 0.15) + pressBoost;
      };

      const hPow = calcPower(cur.homeStarters, userIsHome) + 1.8;
      const aPow = calcPower(cur.awayStarters, !userIsHome);
      const hPossProb = clamp(0.5 + (hPow - aPow) / 38, 0.3, 0.72);
      const nextPoss: 'HOME' | 'AWAY' = Math.random() < hPossProb ? 'HOME' : 'AWAY';
      setPossessionSide(nextPoss);
      if (nextPoss === 'HOME') setHomePossTicks((v) => v + 1);
      else setAwayPossTicks((v) => v + 1);

      // Determine attacking mentality bonus
      const getMentalityMod = (isUserSide: boolean) => {
        if (!isUserSide) return { atk: 1.0, def: 1.0 };
        if (cur.mentality === 'DEFENSIVE') return { atk: 0.78, def: 1.22 };
        if (cur.mentality === 'ATTACKING') return { atk: 1.2, def: 0.88 };
        if (cur.mentality === 'ALL_OUT') return { atk: 1.38, def: 0.72 };
        return { atk: 1.0, def: 1.0 };
      };

      const atkSide = nextPoss;
      const atkList = atkSide === 'HOME' ? cur.homeStarters : cur.awayStarters;
      const defList = atkSide === 'HOME' ? cur.awayStarters : cur.homeStarters;
      const atkClub = atkSide === 'HOME' ? homeClub : awayClub;
      const atkMod = getMentalityMod(atkSide === 'HOME' ? userIsHome : !userIsHome);
      const defMod = getMentalityMod(atkSide === 'HOME' ? !userIsHome : userIsHome);

      // Chance creation probability per minute
      const tempoMod = userClub.tactics.tempo === 'FAST' ? 1.12 : userClub.tactics.tempo === 'SLOW' ? 0.9 : 1.0;
      const baseChance =
        0.115 *
        tempoMod *
        atkMod.atk *
        (1 / defMod.def) *
        clamp(1 + (hPow - aPow) * (atkSide === 'HOME' ? 0.015 : -0.015), 0.65, 1.45);
      let newBallX = atkSide === 'HOME' ? clamp(48 + Math.random() * 34, 15, 92) : clamp(52 - Math.random() * 34, 8, 85);
      let newBallY = clamp(15 + Math.random() * 70, 10, 90);

      let scorerId: string | null = null;
      let assisterId: string | null = null;
      let gkSaveId: string | null = null;

      if (Math.random() < baseChance && atkList.length > 1) {
        // Shot event!
        const outfield = atkList.filter((s) => s.player.position !== 'GK');
        const weights = outfield.map((s) => Math.max(1, s.player.attributes.finishing * 2 + s.player.attributes.offTheBall));
        const totalW = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * totalW;
        let shooter = outfield[0];
        for (let i = 0; i < outfield.length; i++) {
          r -= weights[i];
          if (r <= 0) {
            shooter = outfield[i];
            break;
          }
        }
        const assistCandidates = outfield.filter((s) => s.player.id !== shooter.player.id);
        const assister =
          assistCandidates.length > 0 && Math.random() < 0.72
            ? assistCandidates[Math.floor(Math.random() * assistCandidates.length)]
            : null;
        const defGK = defList.find((s) => s.player.position === 'GK') ?? defList[0];

        const xg = Number((0.08 + Math.random() * 0.28).toFixed(2));
        if (atkSide === 'HOME') {
          setHomeShots((v) => v + 1);
          setHomeXG((v) => Number((v + xg).toFixed(2)));
        } else {
          setAwayShots((v) => v + 1);
          setAwayXG((v) => Number((v + xg).toFixed(2)));
        }

        newBallX = atkSide === 'HOME' ? 93 : 7;
        newBallY = 44 + Math.random() * 12;

        const finishSkill = shooter.player.attributes.finishing * 0.65 + shooter.player.attributes.composure * 0.35;
        const gkSkill = defGK ? defGK.player.attributes.reflexes * 0.6 + defGK.player.attributes.handling * 0.4 : 10;
        const goalProb = clamp(0.2 + (finishSkill - gkSkill) * 0.018 + xg * 0.45, 0.1, 0.52);

        if (Math.random() < goalProb) {
          // GOAL!
          scorerId = shooter.player.id;
          assisterId = assister?.player.id ?? null;
          if (atkSide === 'HOME') {
            setHomeGoals((v) => v + 1);
            setHomeShotsOn((v) => v + 1);
          } else {
            setAwayGoals((v) => v + 1);
            setAwayShotsOn((v) => v + 1);
          }
          setGoalBanner({
            teamName: atkClub.name,
            scorerName: shooter.player.name,
            scorerPlayer: shooter.player,
            club: atkClub,
            color: atkClub.primaryColor,
          });
          window.setTimeout(() => setGoalBanner(null), 2400);

          setEvents((prev) => [
            {
              minute: nextMin,
              type: 'GOAL',
              clubId: atkClub.id,
              playerId: shooter.player.id,
              assistPlayerId: assister?.player.id,
              text: assister
                ? `⚽ ${nextMin}' GOAL! ${shooter.player.name} (${atkClub.shortName}) 득점! (어시스트: ${assister.player.name})`
                : `⚽ ${nextMin}' GOAL! ${shooter.player.name} (${atkClub.shortName}) 환상적인 단독 득점!`,
            },
            ...prev,
          ]);
        } else if (Math.random() < 0.58) {
          // Saved by GK
          gkSaveId = defGK?.player.id ?? null;
          if (atkSide === 'HOME') setHomeShotsOn((v) => v + 1);
          else setAwayShotsOn((v) => v + 1);
          setEvents((prev) => [
            {
              minute: nextMin,
              type: 'SAVE',
              clubId: atkClub.id,
              playerId: defGK?.player.id,
              text: `🧤 ${nextMin}' ${shooter.player.name}의 날카로운 슈팅! ${defGK?.player.name ?? '골키퍼'}의 슈퍼 세이브!`,
            },
            ...prev,
          ]);
        } else {
          // Off target
          setEvents((prev) => [
            {
              minute: nextMin,
              type: 'CHANCE',
              clubId: atkClub.id,
              playerId: shooter.player.id,
              text: `💨 ${nextMin}' ${shooter.player.name}의 슈팅이 골대를 살짝 벗어납니다.`,
            },
            ...prev,
          ]);
        }
      }

      setBallPos({ x: newBallX, y: newBallY });

      // Record momentum tick for Sofascore-style pressure wave graph
      const momMag = scorerId ? 95 : gkSaveId ? 72 : Math.round(24 + Math.random() * 44);
      const momVal = nextPoss === 'HOME' ? momMag : -momMag;
      setMomentumHistory((prev) => [
        ...prev,
        {
          minute: nextMin,
          value: momVal,
          goal: scorerId ? atkSide : undefined,
        },
      ]);

      // Update player positions, stamina, ratings
      const shiftStarters = (list: SimPlayerState[], isHome: boolean) => {
        const isUserSide = isHome ? userIsHome : !userIsHome;
        const pressDrain = isUserSide && cur.pressing === 'HIGH' ? 0.34 : isUserSide && cur.pressing === 'LOW' ? 0.16 : 0.24;
        const pushShift =
          isUserSide && cur.mentality === 'ALL_OUT'
            ? 8
            : isUserSide && cur.mentality === 'ATTACKING'
              ? 4
              : isUserSide && cur.mentality === 'DEFENSIVE'
                ? -6
                : 0;
        const ballShiftX = (newBallX - 50) * 0.28 + (isHome ? pushShift : -pushShift);

        return list.map((s) => {
          const isGK = s.player.position === 'GK';
          const targetX = isGK
            ? s.baseX + (newBallX - 50) * 0.04
            : clamp(s.baseX + ballShiftX + (Math.random() - 0.5) * 6, 8, 92);
          const targetY = isGK
            ? clamp(50 + (newBallY - 50) * 0.25, 36, 64)
            : clamp(s.baseY + (newBallY - 50) * 0.18 + (Math.random() - 0.5) * 8, 8, 92);

          const staMult = 1.25 - (s.player.attributes.stamina / 20) * 0.5;
          const nextStamina = clamp(s.stamina - pressDrain * staMult, 32, 100);

          let nextRating = s.rating;
          let nextGoals = s.goals;
          let nextAssists = s.assists;
          if (s.player.id === scorerId) {
            nextGoals += 1;
            nextRating = clamp(nextRating + 0.95, 4.5, 9.9);
          }
          if (s.player.id === assisterId) {
            nextAssists += 1;
            nextRating = clamp(nextRating + 0.55, 4.5, 9.9);
          }
          if (s.player.id === gkSaveId) {
            nextRating = clamp(nextRating + 0.3, 4.5, 9.9);
          }

          return {
            ...s,
            x: targetX,
            y: targetY,
            stamina: nextStamina,
            rating: Number(nextRating.toFixed(1)),
            goals: nextGoals,
            assists: nextAssists,
          };
        });
      };

      setHomeStarters((prev) => shiftStarters(prev, true));
      setAwayStarters((prev) => shiftStarters(prev, false));
    }, ms);

    return () => window.clearInterval(timer);
  }, [isPlaying, isFinished, speed, homeClub, awayClub, userIsHome]);

  const handleInstantSim = () => {
    setIsPlaying(false);
    const out = simulateQuickMatch(fixture, state.clubs, state.players);
    onFinishMatch(fixture.id, out);
  };

  const handleMakeSub = (benchPlayer: Player) => {
    if (selectedSubOutIdx === null || subsUsed >= 5 || isFinished) return;
    const setMyStarters = userIsHome ? setHomeStarters : setAwayStarters;
    const myStarters = userIsHome ? homeStarters : awayStarters;
    const outPlayer = myStarters[selectedSubOutIdx];
    if (!outPlayer) return;

    setMyStarters((prev) =>
      prev.map((s, idx) =>
        idx === selectedSubOutIdx
          ? {
              ...s,
              player: benchPlayer,
              stamina: benchPlayer.stamina,
              rating: 6.5,
              goals: 0,
              assists: 0,
            }
          : s
      )
    );
    setUserBench((prev) => prev.filter((p) => p.id !== benchPlayer.id));
    setSubsUsed((v) => v + 1);
    setSelectedSubOutIdx(null);
    setPlayedIds((prev) => new Set(prev).add(benchPlayer.id));
    setEvents((prev) => [
      {
        minute,
        type: 'SUB',
        clubId: userClub.id,
        playerId: benchPlayer.id,
        text: `🔄 ${minute}' 선수 교체 (${userClub.shortName}): ${outPlayer.player.name} OUT → ${benchPlayer.name} IN`,
      },
      ...prev,
    ]);
  };

  const handleCommitResult = () => {
    const playerRatings: Record<string, number> = {};
    const playerGoals: Record<string, number> = {};
    const playerAssists: Record<string, number> = {};
    const playerStaminaEnd: Record<string, number> = {};

    const allFinal = [...homeStarters, ...awayStarters];
    for (const s of allFinal) {
      const won =
        (s.player.clubId === homeClub.id && homeGoals > awayGoals) ||
        (s.player.clubId === awayClub.id && awayGoals > homeGoals);
      playerRatings[s.player.id] = Number(clamp(s.rating + (won ? 0.3 : 0), 4.8, 9.9).toFixed(1));
      if (s.goals > 0) playerGoals[s.player.id] = s.goals;
      if (s.assists > 0) playerAssists[s.player.id] = s.assists;
      playerStaminaEnd[s.player.id] = Math.round(s.stamina);
    }

    onFinishMatch(fixture.id, {
      homeGoals,
      awayGoals,
      events: [...events].reverse(),
      playerRatings,
      playerGoals,
      playerAssists,
      playerStaminaEnd,
      playedIds: Array.from(playedIds),
    });
  };

  const homePossPct = Math.round((homePossTicks / (homePossTicks + awayPossTicks)) * 100);
  const awayPossPct = 100 - homePossPct;
  const myStarters = userIsHome ? homeStarters : awayStarters;

  return (
    <div className="space-y-4">
      {/* Broadcast Scoreboard (FotMob / Sofascore Hero) */}
      <div className="panel-card rounded-2xl p-4 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4">
        <div
          className="pointer-events-none absolute -left-16 -top-16 w-48 h-48 rounded-full blur-3xl opacity-20"
          style={{ backgroundColor: homeClub.primaryColor }}
        />
        <div
          className="pointer-events-none absolute -right-16 -top-16 w-48 h-48 rounded-full blur-3xl opacity-20"
          style={{ backgroundColor: awayClub.primaryColor }}
        />

        <div className="relative flex items-center gap-3 flex-1 justify-end md:justify-start">
          <ClubBadge club={homeClub} size={48} />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">HOME</div>
            <div className="text-sm sm:text-base font-extrabold text-white">{homeClub.name}</div>
          </div>
        </div>

        <div className="relative flex flex-col items-center">
          <div className="flex items-center gap-5 bg-slate-950/90 border border-slate-700/80 rounded-2xl px-6 py-2.5 shadow-inner">
            <span
              key={`hg-${homeGoals}`}
              className="animate-score-flip inline-block text-3xl sm:text-4xl font-black text-white tabular-nums"
            >
              {homeGoals}
            </span>
            <div className="flex flex-col items-center">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-black tabular-nums border ${
                  isFinished
                    ? 'bg-slate-800 border-slate-700 text-slate-200'
                    : isPlaying
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                }`}
              >
                {!isFinished && isPlaying && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-live-dot" />
                )}
                {isFinished ? 'FT' : `${minute}'`}
              </span>
            </div>
            <span
              key={`ag-${awayGoals}`}
              className="animate-score-flip inline-block text-3xl sm:text-4xl font-black text-white tabular-nums"
            >
              {awayGoals}
            </span>
          </div>

          {/* Playback Controls */}
          <div className="flex items-center gap-1.5 mt-2.5">
            {!isFinished ? (
              <>
                <button
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  {isPlaying ? <Pause size={13} /> : <Play size={13} className="fill-slate-950" />}
                  {isPlaying ? '일시정지' : minute === 0 ? '킥오프' : '재개'}
                </button>
                {([1, 2, 4] as const).map((sp) => (
                  <button
                    key={sp}
                    onClick={() => setSpeed(sp)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      speed === sp
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 border border-slate-700'
                    }`}
                  >
                    {sp}x
                  </button>
                ))}
                <button
                  onClick={handleInstantSim}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                  title="경기 즉시 시뮬레이션"
                >
                  <FastForward size={13} /> 즉시 결과
                </button>
              </>
            ) : (
              <button
                onClick={handleCommitResult}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/25 cursor-pointer"
              >
                <CheckCircle2 size={16} /> 경기 결과 확정 & 다음 주차 진행
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-1 justify-start md:justify-end text-left md:text-right">
          <div className="order-2 md:order-1">
            <div className="text-[10px] text-slate-400 uppercase font-bold">AWAY</div>
            <div className="text-sm sm:text-base font-extrabold text-white">{awayClub.name}</div>
          </div>
          <div className="order-1 md:order-2">
            <ClubBadge club={awayClub} size={44} />
          </div>
        </div>
      </div>

      {/* Main Match Area: 2D Live Pitch + Commentary/Stats */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* 2D Live Pitch */}
        <div className="xl:col-span-8 space-y-4">
          <div
            className="pitch-surface relative w-full aspect-[16/10] rounded-2xl overflow-hidden border-2 border-emerald-500/40 shadow-2xl select-none"
            style={{
              background:
                'repeating-linear-gradient(90deg, #0f5132 0px, #0f5132 8%, #14633e 8%, #14633e 16%)',
            }}
          >
            {/* Pitch markings */}
            <svg viewBox="0 0 1000 625" className="absolute inset-0 w-full h-full pointer-events-none opacity-50">
              <rect x="20" y="20" width="960" height="585" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <line x1="500" y1="20" x2="500" y2="605" stroke="#e2f8ec" strokeWidth="3" />
              <circle cx="500" cy="312.5" r="78" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <rect x="20" y="162" width="145" height="300" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <rect x="20" y="232" width="52" height="160" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <rect x="835" y="162" width="145" height="300" fill="none" stroke="#e2f8ec" strokeWidth="3" />
              <rect x="928" y="232" width="52" height="160" fill="none" stroke="#e2f8ec" strokeWidth="3" />
            </svg>

            {/* Home Players */}
            {homeStarters.map((s) => (
              <div
                key={`h-${s.slotIndex}`}
                style={{ left: `${s.x}%`, top: `${s.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out flex flex-col items-center pointer-events-none"
              >
                <div
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-black shadow-md"
                  style={{
                    backgroundColor: s.player.position === 'GK' ? '#f59e0b' : homeClub.primaryColor,
                    color: '#ffffff',
                  }}
                >
                  {s.player.jerseyNumber}
                </div>
                <span className="mt-0.5 px-1 rounded bg-slate-950/75 text-[9px] font-semibold text-white whitespace-nowrap max-w-[66px] truncate">
                  {s.player.name}
                </span>
              </div>
            ))}

            {/* Away Players */}
            {awayStarters.map((s) => (
              <div
                key={`a-${s.slotIndex}`}
                style={{ left: `${s.x}%`, top: `${s.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out flex flex-col items-center pointer-events-none"
              >
                <div
                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-slate-900 flex items-center justify-center text-[10px] font-black shadow-md"
                  style={{
                    backgroundColor: s.player.position === 'GK' ? '#a855f7' : awayClub.primaryColor,
                    color: awayClub.primaryColor === '#f8fafc' ? '#0f172a' : '#ffffff',
                  }}
                >
                  {s.player.jerseyNumber}
                </div>
                <span className="mt-0.5 px-1 rounded bg-slate-950/75 text-[9px] font-semibold text-slate-200 whitespace-nowrap max-w-[66px] truncate">
                  {s.player.name}
                </span>
              </div>
            ))}

            {/* Animated Football */}
            <div
              style={{ left: `${ballPos.x}%`, top: `${ballPos.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ease-out z-20 pointer-events-none"
            >
              <div className="w-3.5 h-3.5 rounded-full bg-white border-2 border-slate-900 shadow-[0_0_12px_rgba(255,255,255,0.9)]" />
            </div>

            {/* Kinetic Broadcast Goal Pop-Out Celebration + Spark Burst */}
            {goalBanner && (
              <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
                {/* 12 Radial Spark Particles */}
                {Array.from({ length: 12 }).map((_, i) => {
                  const angle = (i / 12) * Math.PI * 2;
                  const dist = 95 + (i % 3) * 32;
                  const tx = `${Math.round(Math.cos(angle) * dist)}px`;
                  const ty = `${Math.round(Math.sin(angle) * dist)}px`;
                  return (
                    <span
                      key={i}
                      style={{ '--tx': tx, '--ty': ty } as React.CSSProperties}
                      className={`animate-spark-fly absolute w-2.5 h-2.5 rounded-sm ${
                        i % 3 === 0 ? 'bg-amber-300' : i % 3 === 1 ? 'bg-emerald-400' : 'bg-white'
                      }`}
                    />
                  );
                })}
                <div
                  className="animate-goal-pop relative flex items-center gap-4 px-7 py-4 rounded-2xl border-2 border-amber-300 shadow-2xl backdrop-blur-md"
                  style={{ backgroundColor: 'rgba(11, 17, 32, 0.94)' }}
                >
                  <div className="-mt-10 -mb-2 shrink-0 drop-shadow-2xl">
                    <PlayerAvatar
                      appearance={goalBanner.scorerPlayer.appearance}
                      club={goalBanner.club}
                      size={78}
                      preferCutout
                    />
                  </div>
                  <div className="text-left">
                    <div className="text-[11px] font-black tracking-widest text-amber-400 uppercase">GOAL!!</div>
                    <div className="text-2xl font-black text-white keep-white leading-tight">{goalBanner.scorerName}</div>
                    <div className="text-xs text-emerald-300 keep-white font-bold mt-0.5">{goalBanner.teamName}</div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sofascore-style Match Momentum Wave Chart */}
          <div className="panel-card rounded-2xl p-3.5">
            <div className="flex items-center justify-between text-[11px] mb-2">
              <span className="font-bold text-slate-300">경기 주도권 흐름 (Match Momentum)</span>
              <div className="flex items-center gap-3 text-[10px]">
                <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                  <span className="w-2 h-2 rounded-sm bg-emerald-400" /> {homeClub.shortName}
                </span>
                <span className="inline-flex items-center gap-1 text-sky-300 font-bold">
                  <span className="w-2 h-2 rounded-sm bg-sky-400" /> {awayClub.shortName}
                </span>
              </div>
            </div>
            <div className="relative h-14 bg-slate-950/80 border border-slate-800/80 rounded-xl overflow-hidden px-1.5">
              {/* Centerline & Half-time marker */}
              <div className="absolute inset-x-0 top-1/2 h-px bg-slate-700/70 pointer-events-none" />
              <div className="absolute inset-y-0 left-1/2 w-px border-l border-dashed border-slate-700/60 pointer-events-none" />
              <div className="h-full grid items-center gap-[1px]" style={{ gridTemplateColumns: 'repeat(90, minmax(0, 1fr))' }}>
                {Array.from({ length: 90 }).map((_, idx) => {
                  const tick = momentumHistory[idx];
                  if (!tick) return <div key={idx} className="h-full" />;
                  const pct = Math.max(12, Math.abs(tick.value) * 0.46);
                  const isHomeMom = tick.value >= 0;
                  return (
                    <div key={idx} className="relative h-full flex flex-col justify-center">
                      <div
                        className={`w-full rounded-[1px] transition-all ${
                          isHomeMom ? 'bg-emerald-400/85' : 'bg-sky-400/85'
                        }`}
                        style={{
                          height: `${pct}%`,
                          transform: isHomeMom ? 'translateY(-50%)' : 'translateY(50%)',
                        }}
                      />
                      {tick.goal && (
                        <span
                          className={`absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-amber-300 ring-2 ring-slate-950 ${
                            tick.goal === 'HOME' ? 'top-0.5' : 'bottom-0.5'
                          }`}
                          title={`${tick.minute}' GOAL`}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-between text-[9px] text-slate-500 mt-1 px-1 tabular-nums">
              <span>0&apos;</span>
              <span>HT 45&apos;</span>
              <span>90&apos;</span>
            </div>
          </div>

          {/* Post-Match MOM & Ratings Summary */}
          {isFinished && (() => {
            const allPlayers = [...homeStarters, ...awayStarters];
            const mom = [...allPlayers].sort((a, b) => b.rating - a.rating)[0];
            return (
              <div className="panel-card rounded-2xl p-4 border-emerald-500/40 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold text-emerald-400">
                    🏆 경기 종료 리포트 — Man of the Match
                  </div>
                  {mom && (
                    <div className="text-xs font-bold text-white">
                      {mom.player.name} ({state.clubs[mom.player.clubId]?.shortName}) · 평점{' '}
                      <span className="text-amber-300 tabular-nums">{mom.rating.toFixed(1)}</span>
                      {mom.goals > 0 ? ` · ${mom.goals}골` : ''}
                      {mom.assists > 0 ? ` · ${mom.assists}도움` : ''}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[...myStarters]
                    .sort((a, b) => b.rating - a.rating)
                    .slice(0, 4)
                    .map((s) => (
                      <div key={s.player.id} className="bg-slate-900/80 border border-slate-800 rounded-xl p-2.5 text-xs">
                        <div className="font-bold text-slate-100 truncate">{s.player.name}</div>
                        <div className="flex items-center justify-between mt-1.5 text-[11px] tabular-nums">
                          <span className="text-slate-400">{s.player.position}</span>
                          <span className={`px-1.5 py-0.5 rounded-md border font-black text-[10px] ${getRatingPillClass(s.rating)}`}>
                            {s.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            );
          })()}

          {/* Live Tactical Controls + Substitutions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="panel-card rounded-2xl p-4 space-y-3">
              <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Sliders size={14} className="text-emerald-400" /> 실시간 전술 지시
              </h3>
              <div>
                <div className="text-[10px] text-slate-400 mb-1">공격 성향</div>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      ['DEFENSIVE', '수비'],
                      ['BALANCED', '밸런스'],
                      ['ATTACKING', '공격'],
                      ['ALL_OUT', '총공격'],
                    ] as [Mentality, string][]
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      disabled={isFinished}
                      onClick={() => setMentality(val)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        mentality === val
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-800'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 mb-1">압박 강도</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['LOW', '체력 보존'],
                      ['MEDIUM', '보통'],
                      ['HIGH', '전방 압박'],
                    ] as [PressingLevel, string][]
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      disabled={isFinished}
                      onClick={() => setPressing(val)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                        pressing === val
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-800'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Live Substitutions */}
            <div className="panel-card rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ArrowLeftRight size={14} className="text-amber-400" /> 실시간 선수 교체
                </h3>
                <span className="text-[11px] text-slate-400 tabular-nums">{subsUsed} / 5 사용</span>
              </div>
              <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 font-semibold">교체 OUT (피치)</div>
                  {myStarters.map((s, idx) => (
                    <button
                      key={s.player.id}
                      disabled={isFinished || subsUsed >= 5}
                      onClick={() => setSelectedSubOutIdx(idx)}
                      className={`w-full flex items-center justify-between px-2 py-1 rounded text-[11px] cursor-pointer ${
                        selectedSubOutIdx === idx
                          ? 'bg-amber-500/25 border border-amber-400 text-white'
                          : 'bg-slate-900/70 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{s.player.name}</span>
                      <span className={`tabular-nums text-[10px] ${s.stamina < 60 ? 'text-rose-400 font-bold' : 'text-emerald-400'}`}>
                        {Math.round(s.stamina)}%
                      </span>
                    </button>
                  ))}
                </div>
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-400 font-semibold">교체 IN (벤치)</div>
                  {userBench.map((b) => (
                    <button
                      key={b.id}
                      disabled={selectedSubOutIdx === null || isFinished || subsUsed >= 5}
                      onClick={() => handleMakeSub(b)}
                      className="w-full flex items-center justify-between px-2 py-1 rounded text-[11px] bg-slate-900/70 hover:bg-emerald-600/30 disabled:opacity-40 text-slate-200 cursor-pointer"
                    >
                      <span className="truncate">
                        {b.position} {b.name}
                      </span>
                      <span className="text-emerald-400 font-bold tabular-nums">{b.ovr}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Live Match Stats + Commentary */}
        <div className="xl:col-span-4 space-y-4">
          {/* Match Stats */}
          <div className="panel-card rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <Zap size={14} className="text-amber-400" /> 실시간 경기 통계
            </h3>
            {[
              { label: '점유율', h: `${homePossPct}%`, a: `${awayPossPct}%`, hVal: homePossPct, aVal: awayPossPct },
              { label: '슈팅', h: homeShots, a: awayShots, hVal: homeShots, aVal: awayShots },
              { label: '유효 슈팅', h: homeShotsOn, a: awayShotsOn, hVal: homeShotsOn, aVal: awayShotsOn },
              { label: '기대 득점 (xG)', h: homeXG.toFixed(2), a: awayXG.toFixed(2), hVal: homeXG, aVal: awayXG },
            ].map((row) => {
              const total = Math.max(0.01, row.hVal + row.aVal);
              const hPct = (row.hVal / total) * 100;
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="font-bold text-emerald-300">{row.h}</span>
                    <span className="text-[11px] text-slate-400">{row.label}</span>
                    <span className="font-bold text-sky-300">{row.a}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
                    <div className="bg-emerald-400 h-full transition-all duration-300" style={{ width: `${hPct}%` }} />
                    <div className="bg-sky-400 h-full transition-all duration-300 flex-1" />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Commentary Feed */}
          <div className="panel-card rounded-2xl p-4 flex flex-col h-[340px]">
            <h3 className="text-xs font-bold text-white mb-2.5">실시간 중계 피드</h3>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {events.map((ev, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl text-xs leading-relaxed border ${
                    ev.type === 'GOAL'
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-100 font-bold'
                      : ev.type === 'SUB'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-slate-900/60 border-slate-800/80 text-slate-300'
                  }`}
                >
                  {ev.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
