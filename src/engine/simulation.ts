import {
  AttributeKey,
  Club,
  ClubFacilities,
  Fixture,
  GameState,
  MatchEventSummary,
  Player,
  Position,
} from '../types/game';
import {
  ATTRIBUTE_META,
  DIVISION_NAMES,
  INDIVIDUAL_FOCUS_META,
  INTENSITY_META,
  TEAM_TRAINING_META,
} from '../data/constants';
import {
  POSITION_WEIGHTS,
  calculateMarketValue,
  calculateOVR,
  calculateWeeklyWage,
  formatMoney,
} from './attributes';
import {
  autoPickLineup,
  generateDivisionFixtures,
  generatePlayer,
  uid,
} from './worldGenerator';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getSortedStandings(clubs: Club[], division: 1 | 2 | 3): Club[] {
  return clubs
    .filter((c) => c.division === division)
    .sort((a, b) => {
      if (b.stats.points !== a.stats.points) return b.stats.points - a.stats.points;
      const gdA = a.stats.gf - a.stats.ga;
      const gdB = b.stats.gf - b.stats.ga;
      if (gdB !== gdA) return gdB - gdA;
      if (b.stats.gf !== a.stats.gf) return b.stats.gf - a.stats.gf;
      return a.name.localeCompare(b.name);
    });
}

export function getFacilityUpgradeCost(currentLevel: number): number {
  const costs = [0, 450_000, 1_100_000, 2_600_000, 5_500_000, 0];
  return costs[currentLevel] ?? 0;
}

export function runWeeklyTraining(state: GameState): GameState {
  const nextPlayers: Record<string, Player> = {};
  const highlights: GameState['lastTrainingHighlights'] = [];
  const newNews = [...state.news];

  const userClub = state.clubs[state.userClubId];
  const plan = state.trainingPlan;
  const intensity = INTENSITY_META[plan.intensity];
  const teamMeta = TEAM_TRAINING_META[plan.teamFocus];

  for (const player of Object.values(state.players)) {
    const club = state.clubs[player.clubId];
    const isUser = player.clubId === state.userClubId;
    const prevAttrs = { ...player.attributes };
    const attrs = { ...player.attributes };

    let injuryWeeks = player.injuryWeeks;
    let stamina = player.stamina;
    let morale = player.morale;

    if (injuryWeeks > 0) {
      injuryWeeks = Math.max(0, injuryWeeks - 1);
      stamina = clamp(stamina + 14, 0, 100);
      if (injuryWeeks === 0 && isUser) {
        newNews.unshift({
          id: uid('news'),
          season: state.season,
          week: state.week,
          category: 'INJURY',
          title: `${player.name}, 부상 복귀 완료`,
          body: `${player.name} 선수가 재활을 마치고 팀 훈련에 정상 합류했습니다.`,
          read: false,
        });
      }
    } else {
      // Stamina update
      const baseRecover = plan.teamFocus === 'RECOVERY' && isUser ? 16 : 9;
      const fitPenalty = plan.teamFocus === 'FITNESS' && isUser ? 6 : 0;
      const cost = isUser ? intensity.staminaCost + fitPenalty : 2;
      stamina = clamp(stamina + baseRecover - cost, 35, 100);

      // Injury check for user club (low & fair probability)
      if (isUser && plan.teamFocus !== 'RECOVERY') {
        const medShield = 1 - (club.facilities.medical - 1) * 0.14;
        const fatigueRisk = stamina < 62 ? 2.4 : stamina < 75 ? 1.4 : 0.7;
        const injuryChance =
          0.0045 *
          (player.hidden.injuryProneness / 10) *
          intensity.injuryMult *
          fatigueRisk *
          medShield;
        if (Math.random() < injuryChance) {
          injuryWeeks = Math.random() < 0.7 ? 1 : 2;
          morale = clamp(morale - 6, 30, 100);
          newNews.unshift({
            id: uid('news'),
            season: state.season,
            week: state.week,
            category: 'INJURY',
            title: `훈련 부상 발생: ${player.name} (${injuryWeeks}주 결장)`,
            body: `${player.name} 선수가 주간 훈련 중 경미한 근육 부상을 입어 약 ${injuryWeeks}주간 결장할 예정입니다.`,
            read: false,
          });
        }
      }

      // Growth calculation
      const headroom = Math.max(0, player.hidden.potential - player.ovr);
      const ageFactor =
        player.age <= 19
          ? 1.45
          : player.age <= 22
            ? 1.18
            : player.age <= 25
              ? 0.78
              : player.age <= 28
                ? 0.35
                : 0.0;

      const profFactor = 0.65 + (player.hidden.professionalism / 20) * 0.7;
      const facilityBonus = 0.85 + club.facilities.training * 0.12;
      const youthBonus = player.isYouth ? 0.9 + club.facilities.youth * 0.1 : 1.0;
      const intMult = isUser
        ? plan.teamFocus === 'RECOVERY'
          ? 0.45
          : intensity.growthMult
        : 1.0;

      // Mentoring boost for young players
      let mentorBonus = 1.0;
      if (player.mentorId && state.players[player.mentorId]) {
        const mentor = state.players[player.mentorId];
        if (mentor.clubId === player.clubId && mentor.age >= 26) {
          mentorBonus = 1.18 + (mentor.attributes.leadership / 20) * 0.12;
        }
      }

      const posKeys = Object.keys(POSITION_WEIGHTS[player.position]) as AttributeKey[];
      const focusKeys =
        player.individualFocus !== 'NONE'
          ? INDIVIDUAL_FOCUS_META[player.individualFocus].attrs
          : posKeys.slice(0, 4);
      const teamKeys = isUser ? teamMeta.attrs : posKeys.slice(0, 4);

      if (headroom > 0 && ageFactor > 0) {
        const baseWeeklyGain =
          0.095 *
          ageFactor *
          Math.min(1.5, 0.35 + headroom / 16) *
          profFactor *
          facilityBonus *
          youthBonus *
          intMult *
          mentorBonus;

        const targetAttrs = new Set<AttributeKey>([...posKeys, ...focusKeys, ...teamKeys]);
        let bestGainKey: AttributeKey | null = null;
        let bestGainDelta = 0;

        for (const k of targetAttrs) {
          // Don't train GK stats on outfielders or vice versa
          const isGkAttr = ATTRIBUTE_META[k].category === 'GK';
          if (player.position === 'GK' && !isGkAttr && k !== 'passing' && k !== 'decisions' && k !== 'positioning' && k !== 'composure') {
            continue;
          }
          if (player.position !== 'GK' && isGkAttr) continue;

          const inFocus = focusKeys.includes(k) ? 1.55 : 1.0;
          const inTeam = teamKeys.includes(k) ? 1.35 : 0.85;
          const gain = baseWeeklyGain * inFocus * inTeam * (0.75 + Math.random() * 0.5);
          const beforeInt = Math.floor(attrs[k]);
          attrs[k] = clamp(Number((attrs[k] + gain).toFixed(2)), 1, 20);
          const afterInt = Math.floor(attrs[k]);

          if (isUser && afterInt > beforeInt && gain > bestGainDelta) {
            bestGainDelta = afterInt - beforeInt;
            bestGainKey = k;
          }
        }

        if (isUser && bestGainKey) {
          highlights.push({
            playerId: player.id,
            playerName: player.name,
            gainedAttr: ATTRIBUTE_META[bestGainKey].label,
            delta: bestGainDelta,
          });
        }
      } else if (player.age >= 31) {
        // Gentle physical decline for veterans
        const decline = (player.age - 30) * 0.025;
        attrs.pace = clamp(Number((attrs.pace - decline).toFixed(2)), 3, 20);
        attrs.acceleration = clamp(Number((attrs.acceleration - decline).toFixed(2)), 3, 20);
        attrs.stamina = clamp(Number((attrs.stamina - decline * 0.8).toFixed(2)), 3, 20);
      }

      if (isUser && plan.teamFocus === 'RECOVERY') {
        morale = clamp(morale + 3, 0, 100);
      }
    }

    const newOvr = calculateOVR(attrs, player.position);
    const ovrHistory =
      player.ovrHistory[player.ovrHistory.length - 1]?.ovr !== newOvr
        ? [...player.ovrHistory, { season: state.season, week: state.week, ovr: newOvr }]
        : player.ovrHistory;

    nextPlayers[player.id] = {
      ...player,
      prevAttributes: prevAttrs,
      attributes: attrs,
      ovr: newOvr,
      ovrHistory,
      stamina,
      morale,
      injuryWeeks,
      marketValue: calculateMarketValue(newOvr, player.hidden.potential, player.age),
    };
  }

  // Ensure user lineup stays valid if someone got injured
  const nextClubs = { ...state.clubs };
  const updatedUser = { ...userClub };
  let needsReassign = false;
  for (const slot of updatedUser.lineup) {
    if (slot.playerId && nextPlayers[slot.playerId]?.injuryWeeks > 0) {
      needsReassign = true;
    }
  }
  if (needsReassign) {
    const picked = autoPickLineup(updatedUser, nextPlayers);
    updatedUser.lineup = picked.lineup;
    updatedUser.subs = picked.subs;
    nextClubs[updatedUser.id] = updatedUser;
  }

  return {
    ...state,
    phase: 'MATCH_DAY',
    clubs: nextClubs,
    players: nextPlayers,
    news: newNews.slice(0, 40),
    lastTrainingHighlights: highlights.slice(0, 6),
  };
}

export interface LiveMatchOutcome {
  homeGoals: number;
  awayGoals: number;
  events: MatchEventSummary[];
  playerRatings: Record<string, number>;
  playerGoals: Record<string, number>;
  playerAssists: Record<string, number>;
  playerStaminaEnd: Record<string, number>;
  playedIds: string[];
}

export function simulateQuickMatch(
  fixture: Fixture,
  clubs: Record<string, Club>,
  players: Record<string, Player>
): LiveMatchOutcome {
  const home = clubs[fixture.homeClubId];
  const away = clubs[fixture.awayClubId];

  const getTeamPower = (club: Club) => {
    const starters = club.lineup
      .map((s) => (s.playerId ? players[s.playerId] : null))
      .filter((p): p is Player => Boolean(p));
    if (starters.length === 0) return 55;
    const avgOvr = starters.reduce((sum, p) => sum + p.ovr, 0) / starters.length;
    const avgStamina = starters.reduce((sum, p) => sum + p.stamina, 0) / starters.length;
    const avgMorale = starters.reduce((sum, p) => sum + p.morale, 0) / starters.length;
    return avgOvr * (0.86 + (avgStamina / 100) * 0.14) * (0.94 + (avgMorale / 100) * 0.08);
  };

  const homePow = getTeamPower(home) + 2.2; // home advantage
  const awayPow = getTeamPower(away);

  const diff = (homePow - awayPow) / 14;
  const homeExpected = clamp(1.35 + diff, 0.35, 3.8);
  const awayExpected = clamp(1.15 - diff, 0.3, 3.5);

  const samplePoisson = (lambda: number) => {
    const L = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 8);
    return k - 1;
  };

  const homeGoals = samplePoisson(homeExpected);
  const awayGoals = samplePoisson(awayExpected);

  const events: MatchEventSummary[] = [];
  const playerGoals: Record<string, number> = {};
  const playerAssists: Record<string, number> = {};
  const playerRatings: Record<string, number> = {};
  const playerStaminaEnd: Record<string, number> = {};
  const playedIds: string[] = [];

  const assignGoals = (club: Club, goals: number) => {
    const starters = club.lineup
      .map((s) => (s.playerId ? players[s.playerId] : null))
      .filter((p): p is Player => Boolean(p));
    const attackers = starters.filter((p) => p.position !== 'GK');
    for (let g = 0; g < goals; g++) {
      const minute = Math.floor(Math.random() * 88) + 2;
      // Weight by finishing + offTheBall
      const weights = attackers.map((p) => Math.max(1, p.attributes.finishing * 2 + p.attributes.offTheBall));
      const totalW = weights.reduce((a, b) => a + b, 0);
      let r = Math.random() * totalW;
      let scorer = attackers[0];
      for (let i = 0; i < attackers.length; i++) {
        r -= weights[i];
        if (r <= 0) {
          scorer = attackers[i];
          break;
        }
      }
      const assistPool = attackers.filter((p) => p.id !== scorer?.id);
      const assister = assistPool.length > 0 && Math.random() < 0.72
        ? assistPool[Math.floor(Math.random() * assistPool.length)]
        : undefined;

      if (scorer) {
        playerGoals[scorer.id] = (playerGoals[scorer.id] ?? 0) + 1;
        if (assister) playerAssists[assister.id] = (playerAssists[assister.id] ?? 0) + 1;
        events.push({
          minute,
          type: 'GOAL',
          clubId: club.id,
          playerId: scorer.id,
          assistPlayerId: assister?.id,
          text: assister
            ? `⚽ ${minute}' ${scorer.name} 득점! (도움: ${assister.name})`
            : `⚽ ${minute}' ${scorer.name} 단독 돌파 후 득점!`,
        });
      }
    }

    for (const p of starters) {
      playedIds.push(p.id);
      const teamWon =
        (club.id === home.id && homeGoals > awayGoals) ||
        (club.id === away.id && awayGoals > homeGoals);
      const teamLost =
        (club.id === home.id && homeGoals < awayGoals) ||
        (club.id === away.id && awayGoals < homeGoals);
      const base = 6.5 + (teamWon ? 0.45 : teamLost ? -0.35 : 0.05) + (Math.random() - 0.5) * 0.9;
      const gBonus = (playerGoals[p.id] ?? 0) * 0.95;
      const aBonus = (playerAssists[p.id] ?? 0) * 0.55;
      playerRatings[p.id] = Number(clamp(base + gBonus + aBonus, 4.8, 9.8).toFixed(1));
      playerStaminaEnd[p.id] = clamp(Math.round(p.stamina - (14 + Math.random() * 10)), 38, 95);
    }
  };

  assignGoals(home, homeGoals);
  assignGoals(away, awayGoals);
  events.sort((a, b) => a.minute - b.minute);

  return {
    homeGoals,
    awayGoals,
    events,
    playerRatings,
    playerGoals,
    playerAssists,
    playerStaminaEnd,
    playedIds,
  };
}

export function completeMatchWeek(
  state: GameState,
  userFixtureId: string,
  userOutcome: LiveMatchOutcome
): GameState {
  const nextClubs: Record<string, Club> = {};
  for (const [id, c] of Object.entries(state.clubs)) {
    nextClubs[id] = { ...c, stats: { ...c.stats, form: [...c.stats.form] } };
  }
  const nextPlayers: Record<string, Player> = { ...state.players };
  const nextFixtures = state.fixtures.map((f) => ({ ...f }));
  const newNews = [...state.news];

  const applyOutcome = (fix: Fixture, out: LiveMatchOutcome) => {
    fix.played = true;
    fix.homeGoals = out.homeGoals;
    fix.awayGoals = out.awayGoals;
    fix.events = out.events;

    const home = nextClubs[fix.homeClubId];
    const away = nextClubs[fix.awayClubId];

    home.stats.played += 1;
    away.stats.played += 1;
    home.stats.gf += out.homeGoals;
    home.stats.ga += out.awayGoals;
    away.stats.gf += out.awayGoals;
    away.stats.ga += out.homeGoals;

    if (out.homeGoals > out.awayGoals) {
      home.stats.won += 1;
      home.stats.points += 3;
      home.stats.form = [...home.stats.form.slice(-4), 'W'];
      away.stats.lost += 1;
      away.stats.form = [...away.stats.form.slice(-4), 'L'];
    } else if (out.homeGoals < out.awayGoals) {
      away.stats.won += 1;
      away.stats.points += 3;
      away.stats.form = [...away.stats.form.slice(-4), 'W'];
      home.stats.lost += 1;
      home.stats.form = [...home.stats.form.slice(-4), 'L'];
    } else {
      home.stats.drawn += 1;
      home.stats.points += 1;
      home.stats.form = [...home.stats.form.slice(-4), 'D'];
      away.stats.drawn += 1;
      away.stats.points += 1;
      away.stats.form = [...away.stats.form.slice(-4), 'D'];
    }

    for (const pid of out.playedIds) {
      const p = nextPlayers[pid];
      if (!p) continue;
      const rating = out.playerRatings[pid] ?? 6.5;
      const goals = out.playerGoals[pid] ?? 0;
      const assists = out.playerAssists[pid] ?? 0;
      const isHome = p.clubId === home.id;
      const conceded = isHome ? out.awayGoals : out.homeGoals;
      const won = isHome ? out.homeGoals > out.awayGoals : out.awayGoals > out.homeGoals;
      const lost = isHome ? out.homeGoals < out.awayGoals : out.awayGoals < out.homeGoals;

      const apps = p.seasonStats.apps + 1;
      const ratingSum = p.seasonStats.ratingSum + rating;
      nextPlayers[pid] = {
        ...p,
        stamina: out.playerStaminaEnd[pid] ?? clamp(p.stamina - 16, 40, 100),
        morale: clamp(p.morale + (won ? 4 : lost ? -3 : 1) + (goals > 0 ? 3 : 0), 30, 100),
        form: Number((p.form * 0.65 + rating * 0.35).toFixed(2)),
        seasonStats: {
          apps,
          goals: p.seasonStats.goals + goals,
          assists: p.seasonStats.assists + assists,
          ratingSum,
          avgRating: Number((ratingSum / apps).toFixed(2)),
          cleanSheets: p.seasonStats.cleanSheets + (p.position === 'GK' && conceded === 0 ? 1 : 0),
          minutes: p.seasonStats.minutes + 90,
        },
      };
    }
  };

  // Apply user fixture + simulate all other fixtures for this week
  for (const fix of nextFixtures) {
    if (fix.season !== state.season || fix.week !== state.week || fix.played) continue;
    if (fix.id === userFixtureId) {
      applyOutcome(fix, userOutcome);
      const h = nextClubs[fix.homeClubId];
      const a = nextClubs[fix.awayClubId];
      newNews.unshift({
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'MATCH',
        title: `[R${state.week}] ${h.name} ${userOutcome.homeGoals} - ${userOutcome.awayGoals} ${a.name}`,
        body:
          userOutcome.events.length > 0
            ? userOutcome.events.filter((e) => e.type === 'GOAL').map((e) => e.text).join(' · ') || '치열한 공방전 끝에 경기가 종료되었습니다.'
            : '양 팀 모두 득점 없이 무승부로 경기를 마쳤습니다.',
        read: false,
      });
    } else {
      const aiOutcome = simulateQuickMatch(fix, nextClubs, nextPlayers);
      applyOutcome(fix, aiOutcome);
    }
  }

  // Weekly finances for user club (ticket/sponsor income - wages)
  const userClub = nextClubs[state.userClubId];
  const userPlayers = Object.values(nextPlayers).filter((p) => p.clubId === userClub.id);
  const totalWages = userPlayers.reduce((s, p) => s + p.wage, 0);
  const weeklyIncome = userClub.division === 1 ? 520_000 : userClub.division === 2 ? 210_000 : 85_000;
  userClub.budget = Math.round(userClub.budget + weeklyIncome - totalWages);

  const isSeasonOver = state.week >= state.totalWeeks;

  return {
    ...state,
    clubs: nextClubs,
    players: nextPlayers,
    fixtures: nextFixtures,
    week: isSeasonOver ? state.week : state.week + 1,
    phase: isSeasonOver ? 'SEASON_END' : 'WEEK_PREP',
    news: newNews.slice(0, 45),
  };
}

export function advanceToNextSeason(state: GameState): GameState {
  const nextSeason = state.season + 1;
  const nextClubs: Record<string, Club> = {};
  for (const [id, c] of Object.entries(state.clubs)) {
    nextClubs[id] = { ...c };
  }

  // Determine promotion & relegation
  const div1 = getSortedStandings(Object.values(nextClubs), 1);
  const div2 = getSortedStandings(Object.values(nextClubs), 2);
  const div3 = getSortedStandings(Object.values(nextClubs), 3);

  const userClubBefore = nextClubs[state.userClubId];
  const userTable = userClubBefore.division === 1 ? div1 : userClubBefore.division === 2 ? div2 : div3;
  const userPos = userTable.findIndex((c) => c.id === userClubBefore.id) + 1;

  const div1Relegated = div1.slice(-2);
  const div2Promoted = div2.slice(0, 2);
  const div2Relegated = div2.slice(-2);
  const div3Promoted = div3.slice(0, 2);

  div1Relegated.forEach((c) => (nextClubs[c.id].division = 2));
  div2Promoted.forEach((c) => (nextClubs[c.id].division = 1));
  div2Relegated.forEach((c) => (nextClubs[c.id].division = 3));
  div3Promoted.forEach((c) => (nextClubs[c.id].division = 2));

  const userPromoted =
    (userClubBefore.division === 3 && div3Promoted.some((c) => c.id === userClubBefore.id)) ||
    (userClubBefore.division === 2 && div2Promoted.some((c) => c.id === userClubBefore.id));
  const userRelegated =
    (userClubBefore.division === 1 && div1Relegated.some((c) => c.id === userClubBefore.id)) ||
    (userClubBefore.division === 2 && div2Relegated.some((c) => c.id === userClubBefore.id));
  const userChampion = userPos === 1;

  // Prize money
  const basePrize = userClubBefore.division === 1 ? 6_000_000 : userClubBefore.division === 2 ? 2_200_000 : 850_000;
  const prizeMoney = Math.round(basePrize * (1.55 - userPos * 0.12));
  nextClubs[state.userClubId].budget += prizeMoney;

  // Top scorer on user club
  const userScorers = Object.values(state.players)
    .filter((p) => p.clubId === state.userClubId)
    .sort((a, b) => b.seasonStats.goals - a.seasonStats.goals);
  const topScorer = userScorers[0];

  const historyEntry = {
    season: state.season,
    division: userClubBefore.division,
    finishPosition: userPos,
    points: userClubBefore.stats.points,
    promoted: userPromoted,
    relegated: userRelegated,
    champion: userChampion,
    topScorerName: topScorer?.name ?? '-',
    topScorerGoals: topScorer?.seasonStats.goals ?? 0,
  };

  // Age players & reset season stats
  const nextPlayers: Record<string, Player> = {};
  for (const p of Object.values(state.players)) {
    const newAge = p.age + 1;
    // Retire older declining players (not user's only GK)
    if (newAge >= 36 && p.ovr < 68 && p.clubId !== state.userClubId) continue;
    nextPlayers[p.id] = {
      ...p,
      age: newAge,
      stamina: 100,
      injuryWeeks: 0,
      contractYears: Math.max(1, p.contractYears - 1),
      seasonStartAttributes: { ...p.attributes },
      prevAttributes: { ...p.attributes },
      wage: calculateWeeklyWage(p.ovr, newAge),
      marketValue: calculateMarketValue(p.ovr, p.hidden.potential, newAge),
      seasonStats: {
        apps: 0,
        goals: 0,
        assists: 0,
        ratingSum: 0,
        avgRating: 0,
        cleanSheets: 0,
        minutes: 0,
      },
    };
  }

  // Annual Youth Academy Intake for user club!
  const userClubNow = nextClubs[state.userClubId];
  const intakePositions: Position[] = ['GK', 'CB', 'LB', 'RB', 'CDM', 'CM', 'CAM', 'LW', 'RW', 'ST'];
  const intakeCount = 2 + (userClubNow.facilities.youth >= 3 ? 1 : 0);
  const intakeNames: string[] = [];
  for (let i = 0; i < intakeCount; i++) {
    const pos = intakePositions[Math.floor(Math.random() * intakePositions.length)];
    const baseTarget = 46 + userClubNow.facilities.youth * 4 + (3 - userClubNow.division) * 4;
    const yp = generatePlayer({
      clubId: userClubNow.id,
      position: pos,
      targetOvr: baseTarget,
      age: 16,
      isYouth: true,
      season: nextSeason,
      week: 1,
    });
    yp.hidden.potential = clamp(yp.hidden.potential + userClubNow.facilities.youth * 3, 62, 97);
    if (yp.hidden.potential >= 84 && !yp.traits.includes('원더키드')) {
      yp.traits.unshift('원더키드');
    }
    yp.marketValue = calculateMarketValue(yp.ovr, yp.hidden.potential, yp.age);
    nextPlayers[yp.id] = yp;
    intakeNames.push(`${yp.name}(${yp.position})`);
  }

  // Reset club stats & refresh lineups
  for (const c of Object.values(nextClubs)) {
    c.stats = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, points: 0, form: [] };
    if (c.id !== state.userClubId) {
      const picked = autoPickLineup(c, nextPlayers);
      c.lineup = picked.lineup;
      c.subs = picked.subs;
    }
  }

  // Generate new season fixtures
  const newFixtures: Fixture[] = [];
  ([1, 2, 3] as const).forEach((div) => {
    const ids = Object.values(nextClubs)
      .filter((c) => c.division === div)
      .map((c) => c.id);
    newFixtures.push(...generateDivisionFixtures(div, ids, nextSeason));
  });

  // Refresh transfer market
  const transferMarketIds = Object.values(nextPlayers)
    .filter((p) => p.clubId !== state.userClubId && !p.isYouth)
    .sort(() => Math.random() - 0.5)
    .slice(0, 28)
    .map((p) => p.id);

  const newsTitle = userPromoted
    ? `🎉 승격 확정! 시즌 ${nextSeason} — ${DIVISION_NAMES[userClubNow.division]} 개막`
    : userChampion && userClubNow.division === 1
      ? `🏆 프리미어 디비전 우승! 시즌 ${nextSeason} 디펜딩 챔피언 출격`
      : `시즌 ${nextSeason} 개막 (${DIVISION_NAMES[userClubNow.division]})`;

  return {
    ...state,
    season: nextSeason,
    week: 1,
    phase: 'WEEK_PREP',
    clubs: nextClubs,
    players: nextPlayers,
    fixtures: newFixtures,
    transferMarketIds,
    history: [...state.history, historyEntry],
    lastTrainingHighlights: [],
    news: [
      {
        id: uid('news'),
        season: nextSeason,
        week: 1,
        category: 'BOARD',
        title: newsTitle,
        body: `지난 시즌 ${userPos}위 달성 상금 ${formatMoney(prizeMoney)}이 지급되었습니다. 신규 유스 인테이크로 ${intakeNames.join(', ')} 선수가 아카데미에 합류했습니다!`,
        read: false,
      },
      ...state.news.slice(0, 35),
    ],
  };
}

export function upgradeFacility(state: GameState, key: keyof ClubFacilities): GameState {
  const club = state.clubs[state.userClubId];
  const cur = club.facilities[key];
  if (cur >= 5) return state;
  const cost = getFacilityUpgradeCost(cur);
  if (club.budget < cost) return state;

  const updatedClub: Club = {
    ...club,
    budget: club.budget - cost,
    facilities: { ...club.facilities, [key]: cur + 1 },
  };
  const labels: Record<keyof ClubFacilities, string> = {
    training: '훈련장 시설',
    youth: '유스 아카데미',
    scouting: '스카우팅 네트워크',
    medical: '메디컬 센터',
  };

  return {
    ...state,
    clubs: { ...state.clubs, [club.id]: updatedClub },
    news: [
      {
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'BOARD',
        title: `${labels[key]} Lv.${cur + 1} 업그레이드 완료`,
        body: `${formatMoney(cost)}을 투자하여 구단의 ${labels[key]} 수준을 한 단계 끌어올렸습니다.`,
        read: false,
      },
      ...state.news,
    ],
  };
}

export function buyPlayer(state: GameState, playerId: string): GameState {
  const player = state.players[playerId];
  const userClub = state.clubs[state.userClubId];
  if (!player || player.clubId === userClub.id) return state;
  if (userClub.budget < player.marketValue) return state;

  const sellerClub = state.clubs[player.clubId];
  const updatedPlayer: Player = {
    ...player,
    clubId: userClub.id,
    isYouth: false,
    scoutedAccuracy: 100,
    morale: 85,
    contractYears: 4,
  };

  const nextPlayers = { ...state.players, [playerId]: updatedPlayer };
  const nextClubs = {
    ...state.clubs,
    [userClub.id]: {
      ...userClub,
      budget: userClub.budget - player.marketValue,
    },
  };

  if (sellerClub) {
    const picked = autoPickLineup(sellerClub, nextPlayers);
    nextClubs[sellerClub.id] = {
      ...sellerClub,
      budget: sellerClub.budget + player.marketValue,
      lineup: picked.lineup,
      subs: picked.subs,
    };
  }

  return {
    ...state,
    clubs: nextClubs,
    players: nextPlayers,
    transferMarketIds: state.transferMarketIds.filter((id) => id !== playerId),
    news: [
      {
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'TRANSFER',
        title: `영입 확정: ${player.name} (${player.position}, OVR ${player.ovr})`,
        body: `이적료 ${formatMoney(player.marketValue)}에 ${player.name} 선수를 영입했습니다! 전술 보드에서 바로 기용할 수 있습니다.`,
        read: false,
      },
      ...state.news,
    ],
  };
}

export function sellPlayer(state: GameState, playerId: string): GameState {
  const player = state.players[playerId];
  const userClub = state.clubs[state.userClubId];
  if (!player || player.clubId !== userClub.id) return state;

  const ownSquadCount = Object.values(state.players).filter((p) => p.clubId === userClub.id).length;
  if (ownSquadCount <= 13) return state; // keep minimum playable squad

  const otherClubs = Object.values(state.clubs).filter((c) => c.id !== userClub.id);
  const buyer = otherClubs[Math.floor(Math.random() * otherClubs.length)];
  const sellPrice = Math.round(player.marketValue * 0.9);

  const nextPlayers: Record<string, Player> = {
    ...state.players,
    [playerId]: {
      ...player,
      clubId: buyer.id,
      isYouth: false,
      mentorId: undefined,
    },
  };

  const updatedUser = {
    ...userClub,
    budget: userClub.budget + sellPrice,
    lineup: userClub.lineup.map((s) => (s.playerId === playerId ? { ...s, playerId: null } : s)),
    subs: userClub.subs.filter((id) => id !== playerId),
  };

  // Fill empty slot if starter was sold
  if (updatedUser.lineup.some((s) => s.playerId === null)) {
    const picked = autoPickLineup(updatedUser, nextPlayers);
    updatedUser.lineup = picked.lineup;
    updatedUser.subs = picked.subs;
  }

  return {
    ...state,
    clubs: { ...state.clubs, [userClub.id]: updatedUser },
    players: nextPlayers,
    news: [
      {
        id: uid('news'),
        season: state.season,
        week: state.week,
        category: 'TRANSFER',
        title: `방출 완료: ${player.name} → ${buyer.name}`,
        body: `${player.name} 선수를 ${formatMoney(sellPrice)}에 매각하여 구단 자금을 확보했습니다.`,
        read: false,
      },
      ...state.news,
    ],
  };
}

export function scoutExternalPlayer(state: GameState, playerId: string): GameState {
  const player = state.players[playerId];
  const userClub = state.clubs[state.userClubId];
  if (!player) return state;
  const cost = 15_000;
  if (userClub.budget < cost) return state;
  const accuracyGain = 35 + userClub.facilities.scouting * 10;

  return {
    ...state,
    clubs: {
      ...state.clubs,
      [userClub.id]: { ...userClub, budget: userClub.budget - cost },
    },
    players: {
      ...state.players,
      [playerId]: {
        ...player,
        scoutedAccuracy: Math.min(100, player.scoutedAccuracy + accuracyGain),
      },
    },
  };
}
