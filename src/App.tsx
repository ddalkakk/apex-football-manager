import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Dumbbell,
  Trophy,
  Play,
  Save,
  Wallet,
  Sparkles,
  Sun,
  Moon,
  Pencil,
} from 'lucide-react';
import {
  ClubFacilities,
  FormationId,
  GameState,
  PlayerRole,
  TeamTactics,
  TeamTrainingType,
  TrainingFocus,
  TrainingIntensity,
} from './types/game';
import { DIVISION_NAMES } from './data/constants';
import { formatMoney } from './engine/attributes';
import { autoPickLineup, createNewGame, NewGameConfig } from './engine/worldGenerator';
import {
  advanceToNextSeason,
  buyPlayer,
  completeMatchWeek,
  LiveMatchOutcome,
  runWeeklyTraining,
  scoutExternalPlayer,
  sellPlayer,
  upgradeFacility,
} from './engine/simulation';
import { loadAutosave, saveAutosave } from './engine/storage';
import { ClubBadge } from './components/shared/ClubBadge';
import { PlayerDetailModal } from './components/shared/PlayerDetailModal';
import { SeasonEndModal } from './components/shared/SeasonEndModal';
import { SaveLoadModal } from './components/shared/SaveLoadModal';
import { ManagerOnboardingModal } from './components/shared/ManagerOnboardingModal';
import { DashboardView } from './components/views/DashboardView';
import { SquadTacticsView } from './components/views/SquadTacticsView';
import { TrainingAcademyView } from './components/views/TrainingAcademyView';
import { LeagueTransferView } from './components/views/LeagueTransferView';
import { MatchDayView } from './components/views/MatchDayView';

type NavTab = 'dashboard' | 'squad' | 'training' | 'league' | 'match';

const THEME_KEY = 'apex_fm_theme';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [onboardingMode, setOnboardingMode] = useState<'new' | 'edit' | null>(() => {
    const existing = loadAutosave();
    // Show manager appointment onboarding for brand-new players or old v1 saves
    return !existing || (existing.version ?? 1) < 2 ? 'new' : null;
  });

  const [state, setState] = useState<GameState>(() => {
    const existing = loadAutosave();
    if (existing && (existing.version ?? 1) >= 2) {
      return { ...existing, managerName: existing.managerName || '감독' };
    }
    return createNewGame();
  });

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [showSeasonEndModal, setShowSeasonEndModal] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    saveAutosave(state);
  }, [state]);

  const userClub = state.clubs[state.userClubId];

  const currentUserFixture = state.fixtures.find(
    (f) =>
      f.season === state.season &&
      f.week === state.week &&
      !f.played &&
      (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
  );

  const handleRunWeeklyTraining = () => {
    setState((prev) => runWeeklyTraining(prev));
    setActiveTab('match');
  };

  const handlePrimaryAction = () => {
    if (state.phase === 'WEEK_PREP') {
      handleRunWeeklyTraining();
    } else if (state.phase === 'MATCH_DAY') {
      setActiveTab('match');
    } else {
      setShowSeasonEndModal(true);
    }
  };

  const handleFinishMatch = (fixtureId: string, outcome: LiveMatchOutcome) => {
    setState((prev) => {
      const next = completeMatchWeek(prev, fixtureId, outcome);
      if (next.phase === 'SEASON_END') {
        setShowSeasonEndModal(true);
      }
      return next;
    });
    setActiveTab('dashboard');
  };

  const handleStartNextSeason = () => {
    setState((prev) => advanceToNextSeason(prev));
    setShowSeasonEndModal(false);
    setActiveTab('dashboard');
  };

  const handleChangeFormation = (formation: FormationId) => {
    setState((prev) => {
      const club = prev.clubs[prev.userClubId];
      const picked = autoPickLineup(club, prev.players, formation);
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: { ...club, formation, lineup: picked.lineup, subs: picked.subs },
        },
      };
    });
  };

  const handleAutoPick = () => {
    setState((prev) => {
      const club = prev.clubs[prev.userClubId];
      const picked = autoPickLineup(club, prev.players);
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: { ...club, lineup: picked.lineup, subs: picked.subs },
        },
      };
    });
  };

  const handleUpdateTactics = (tactics: TeamTactics) => {
    setState((prev) => {
      const club = prev.clubs[prev.userClubId];
      return {
        ...prev,
        clubs: { ...prev.clubs, [club.id]: { ...club, tactics } },
      };
    });
  };

  const handleUpdateSlotRole = (slotIndex: number, role: PlayerRole) => {
    setState((prev) => {
      const club = prev.clubs[prev.userClubId];
      const nextLineup = club.lineup.map((s) => (s.slotIndex === slotIndex ? { ...s, role } : s));
      return {
        ...prev,
        clubs: { ...prev.clubs, [club.id]: { ...club, lineup: nextLineup } },
      };
    });
  };

  const handleSwapPlayers = (
    source: { type: 'slot'; index: number } | { type: 'squad'; playerId: string },
    target: { type: 'slot'; index: number } | { type: 'squad'; playerId: string }
  ) => {
    setState((prev) => {
      const club = prev.clubs[prev.userClubId];
      const nextLineup = club.lineup.map((s) => ({ ...s }));

      if (source.type === 'slot' && target.type === 'slot') {
        const tmp = nextLineup[source.index].playerId;
        nextLineup[source.index].playerId = nextLineup[target.index].playerId;
        nextLineup[target.index].playerId = tmp;
      } else {
        const slotIdx = source.type === 'slot' ? source.index : (target as { type: 'slot'; index: number }).index;
        const incomingId = source.type === 'squad' ? source.playerId : (target as { type: 'squad'; playerId: string }).playerId;
        const existingSlotIdx = nextLineup.findIndex((s) => s.playerId === incomingId);
        const displacedId = nextLineup[slotIdx].playerId;
        if (existingSlotIdx !== -1) {
          nextLineup[existingSlotIdx].playerId = displacedId;
        }
        nextLineup[slotIdx].playerId = incomingId;
      }

      const starterIds = new Set(nextLineup.map((s) => s.playerId).filter(Boolean));
      const nextSubs = Object.values(prev.players)
        .filter((p) => p.clubId === club.id && !p.isYouth && p.injuryWeeks === 0 && !starterIds.has(p.id))
        .sort((a, b) => b.ovr - a.ovr)
        .slice(0, 7)
        .map((p) => p.id);

      return {
        ...prev,
        clubs: { ...prev.clubs, [club.id]: { ...club, lineup: nextLineup, subs: nextSubs } },
      };
    });
  };

  const handleUpdateTrainingPlan = (teamFocus: TeamTrainingType, intensity: TrainingIntensity) => {
    setState((prev) => ({ ...prev, trainingPlan: { teamFocus, intensity } }));
  };

  const handleUpdatePlayerFocus = (playerId: string, focus: TrainingFocus) => {
    setState((prev) => {
      const p = prev.players[playerId];
      if (!p) return prev;
      return {
        ...prev,
        players: { ...prev.players, [playerId]: { ...p, individualFocus: focus } },
      };
    });
  };

  const handleAssignMentor = (playerId: string, mentorId: string | undefined) => {
    setState((prev) => {
      const p = prev.players[playerId];
      if (!p) return prev;
      return {
        ...prev,
        players: { ...prev.players, [playerId]: { ...p, mentorId } },
      };
    });
  };

  const handlePromoteYouth = (playerId: string) => {
    setState((prev) => {
      const p = prev.players[playerId];
      if (!p) return prev;
      const nextPlayers = { ...prev.players, [playerId]: { ...p, isYouth: false } };
      return {
        ...prev,
        players: nextPlayers,
        news: [
          {
            id: `news_prom_${Date.now()}`,
            season: prev.season,
            week: prev.week,
            category: 'YOUTH',
            title: `1군 승격: ${p.name} (${p.position}, ${p.age}세)`,
            body: `유스 아카데미의 유망주 ${p.name} 선수가 정식으로 1군 스쿼드에 합류했습니다!`,
            read: false,
          },
          ...prev.news,
        ],
      };
    });
  };

  const handleUpgradeFacility = (key: keyof ClubFacilities) => {
    setState((prev) => upgradeFacility(prev, key));
  };

  const handleBuyPlayer = (playerId: string) => {
    setState((prev) => buyPlayer(prev, playerId));
  };

  const handleSellPlayer = (playerId: string) => {
    setState((prev) => sellPlayer(prev, playerId));
  };

  const handleScoutPlayer = (playerId: string) => {
    setState((prev) => scoutExternalPlayer(prev, playerId));
  };

  const handleMarkNewsRead = (newsId: string) => {
    setState((prev) => ({
      ...prev,
      news: prev.news.map((n) => (n.id === newsId ? { ...n, read: true } : n)),
    }));
  };

  const handleNewGame = (clubName: string) => {
    const fresh = createNewGame({ clubName, managerName: state.managerName });
    setState(fresh);
    setActiveTab('dashboard');
  };

  const handleConfirmOnboarding = (config: Required<NewGameConfig>) => {
    if (onboardingMode === 'new') {
      const fresh = createNewGame(config);
      setState(fresh);
      setActiveTab('dashboard');
    } else {
      setState((prev) => {
        const club = prev.clubs[prev.userClubId];
        return {
          ...prev,
          managerName: config.managerName,
          clubs: {
            ...prev.clubs,
            [club.id]: {
              ...club,
              name: config.clubName,
              shortName: config.shortName,
              primaryColor: config.primaryColor,
              secondaryColor: config.secondaryColor,
              accentColor: config.accentColor,
              kitPattern: config.kitPattern,
            },
          },
        };
      });
    }
    setOnboardingMode(null);
  };

  const selectedPlayer = selectedPlayerId ? state.players[selectedPlayerId] : null;
  const userMentors = Object.values(state.players).filter(
    (p) => p.clubId === userClub.id && !p.isYouth && p.age >= 26
  );

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'dashboard', label: '대시보드', icon: <LayoutDashboard size={17} /> },
    { id: 'squad', label: '스쿼드 & 전술', icon: <Users size={17} /> },
    { id: 'training', label: '훈련 & 아카데미', icon: <Dumbbell size={17} /> },
    { id: 'league', label: '리그 & 이적시장', icon: <Trophy size={17} /> },
    {
      id: 'match',
      label: '매치데이',
      icon: <Play size={17} />,
      badge: state.phase === 'MATCH_DAY' ? 'LIVE' : undefined,
    },
  ];

  return (
    <div className="daylight-shell min-h-screen flex flex-col">
      {/* Top Global Header */}
      <header className="sticky top-0 z-30 bg-white/88 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-4 lg:px-6 py-3 shadow-xs">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setOnboardingMode('edit')}
              className="group relative cursor-pointer transition-transform hover:scale-105"
              title="감독 및 구단 정보 수정"
            >
              <ClubBadge club={userClub} size={40} />
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight">
                  {userClub.name}
                </h1>
                <button
                  onClick={() => setOnboardingMode('edit')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/30 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                  title="감독명 · 구단명 변경"
                >
                  {state.managerName} 감독 <Pencil size={9} />
                </button>
                <span className="hidden md:inline-block px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-emerald-400">
                  {DIVISION_NAMES[userClub.division]}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                <span>
                  Season {state.season} · Round {state.week}/{state.totalWeeks}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                  <Wallet size={12} /> {formatMoney(userClub.budget)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-amber-300 transition-colors cursor-pointer"
              title={theme === 'light' ? '다크 모드로 전환' : '라이트 모드로 전환'}
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>
            <button
              onClick={() => setShowSaveModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
            >
              <Save size={14} /> 저장 / 설정
            </button>
            <button
              onClick={handlePrimaryAction}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white keep-white font-extrabold text-xs shadow-lg shadow-emerald-600/20 transition-all cursor-pointer"
            >
              {state.phase === 'WEEK_PREP' ? (
                <>
                  <Dumbbell size={14} /> 주간 훈련 진행
                </>
              ) : state.phase === 'MATCH_DAY' ? (
                <>
                  <Play size={14} className="fill-white" /> 경기 시작
                </>
              ) : (
                <>
                  <Trophy size={14} /> 시즌 결산
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row gap-5 p-4 lg:p-6">
        {/* Sidebar Navigation */}
        <aside className="lg:w-56 shrink-0">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0 sticky top-20">
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-2 mb-1 text-[10px] font-black uppercase tracking-widest text-slate-500">
              <Sparkles size={12} className="text-emerald-400" /> APEX MANAGER
            </div>
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900/70 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {item.icon}
                    {item.label}
                  </span>
                  {item.badge && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[9px] font-black animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active View Area */}
        <main className="flex-1 min-w-0">
          {activeTab === 'dashboard' && (
            <DashboardView
              state={state}
              userClub={userClub}
              nextFixture={currentUserFixture}
              onSelectPlayer={(id) => setSelectedPlayerId(id)}
              onNavigate={(tab) => setActiveTab(tab)}
              onPrimaryAction={handlePrimaryAction}
              onMarkNewsRead={handleMarkNewsRead}
            />
          )}

          {activeTab === 'squad' && (
            <SquadTacticsView
              state={state}
              userClub={userClub}
              onSelectPlayer={(id) => setSelectedPlayerId(id)}
              onChangeFormation={handleChangeFormation}
              onAutoPick={handleAutoPick}
              onUpdateTactics={handleUpdateTactics}
              onUpdateSlotRole={handleUpdateSlotRole}
              onSwapPlayers={handleSwapPlayers}
            />
          )}

          {activeTab === 'training' && (
            <TrainingAcademyView
              state={state}
              userClub={userClub}
              onSelectPlayer={(id) => setSelectedPlayerId(id)}
              onUpdateTrainingPlan={handleUpdateTrainingPlan}
              onUpdatePlayerFocus={handleUpdatePlayerFocus}
              onAssignMentor={handleAssignMentor}
              onPromoteYouth={handlePromoteYouth}
              onUpgradeFacility={handleUpgradeFacility}
              onRunTraining={handleRunWeeklyTraining}
            />
          )}

          {activeTab === 'league' && (
            <LeagueTransferView
              state={state}
              userClub={userClub}
              onSelectPlayer={(id) => setSelectedPlayerId(id)}
              onBuyPlayer={handleBuyPlayer}
              onScoutPlayer={handleScoutPlayer}
            />
          )}

          {activeTab === 'match' && (
            state.phase === 'MATCH_DAY' && currentUserFixture ? (
              <MatchDayView
                key={currentUserFixture.id}
                state={state}
                fixture={currentUserFixture}
                userClub={userClub}
                onFinishMatch={handleFinishMatch}
              />
            ) : (
              <div className="panel-card rounded-2xl p-10 text-center space-y-4">
                <h2 className="text-lg font-extrabold text-white">
                  {state.phase === 'SEASON_END'
                    ? '모든 시즌 경기가 완료되었습니다'
                    : '아직 매치데이가 아닙니다'}
                </h2>
                <p className="text-xs text-slate-400">
                  {state.phase === 'SEASON_END'
                    ? '시즌 결산 리포트를 확인하고 다음 시즌을 시작하세요.'
                    : '먼저 이번 주 팀 훈련을 진행한 뒤 매치데이에 입장할 수 있습니다.'}
                </p>
                <button
                  onClick={handlePrimaryAction}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs cursor-pointer"
                >
                  {state.phase === 'SEASON_END' ? '시즌 결산 보기' : '주간 훈련 진행하기'}
                </button>
              </div>
            )
          )}
        </main>
      </div>

      {/* Modals */}
      {selectedPlayer && (
        <PlayerDetailModal
          player={selectedPlayer}
          club={state.clubs[selectedPlayer.clubId]}
          isUserPlayer={selectedPlayer.clubId === userClub.id}
          userClub={userClub}
          mentors={userMentors}
          onClose={() => setSelectedPlayerId(null)}
          onUpdateFocus={handleUpdatePlayerFocus}
          onAssignMentor={handleAssignMentor}
          onPromoteYouth={handlePromoteYouth}
          onSellPlayer={handleSellPlayer}
          onBuyPlayer={handleBuyPlayer}
          onScoutPlayer={handleScoutPlayer}
        />
      )}

      {showSeasonEndModal && state.phase === 'SEASON_END' && (
        <SeasonEndModal
          state={state}
          userClub={userClub}
          onStartNextSeason={handleStartNextSeason}
          onClose={() => setShowSeasonEndModal(false)}
        />
      )}

      {showSaveModal && (
        <SaveLoadModal
          state={state}
          onLoadState={(loaded) => {
            setState({ ...loaded, managerName: loaded.managerName || '감독' });
            setActiveTab('dashboard');
          }}
          onNewGame={handleNewGame}
          onClose={() => setShowSaveModal(false)}
        />
      )}

      {onboardingMode && (
        <ManagerOnboardingModal
          mode={onboardingMode}
          initialManagerName={state.managerName}
          initialClub={onboardingMode === 'edit' ? userClub : undefined}
          onConfirm={handleConfirmOnboarding}
          onClose={onboardingMode === 'edit' ? () => setOnboardingMode(null) : undefined}
        />
      )}
    </div>
  );
}
