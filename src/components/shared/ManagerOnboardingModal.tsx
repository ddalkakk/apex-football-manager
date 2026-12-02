import React, { useState } from 'react';
import { X, Sparkles, Check, Shield } from 'lucide-react';
import { Club } from '../../types/game';
import { NewGameConfig } from '../../engine/worldGenerator';
import { ClubBadge } from './ClubBadge';

interface ManagerOnboardingModalProps {
  mode: 'new' | 'edit';
  initialManagerName?: string;
  initialClub?: Club;
  onConfirm: (config: Required<NewGameConfig>) => void;
  onClose?: () => void;
}

const COLOR_PRESETS = [
  { name: '피치 에메랄드', primary: '#059669', secondary: '#0f172a', accent: '#fbbf24' },
  { name: '로열 화이트', primary: '#ffffff', secondary: '#1e3a8a', accent: '#f59e0b' },
  { name: '크림슨 레드', primary: '#dc2626', secondary: '#111827', accent: '#fbbf24' },
  { name: '스카이 시티', primary: '#0284c7', secondary: '#0f172a', accent: '#f8fafc' },
  { name: '도르트 옐로우', primary: '#eab308', secondary: '#111827', accent: '#fef08a' },
  { name: '인디고 로열', primary: '#4338ca', secondary: '#0f172a', accent: '#38bdf8' },
  { name: '선셋 오렌지', primary: '#ea580c', secondary: '#18181b', accent: '#fde047' },
  { name: '미드나잇 블랙', primary: '#18181b', secondary: '#334155', accent: '#10b981' },
];

const PATTERNS: { id: 'solid' | 'stripes' | 'hoops' | 'sash'; label: string }[] = [
  { id: 'sash', label: '사선 스트라이프' },
  { id: 'stripes', label: '세로 줄무늬' },
  { id: 'hoops', label: '가로 줄무늬' },
  { id: 'solid', label: '클래식 솔리드' },
];

export const ManagerOnboardingModal: React.FC<ManagerOnboardingModalProps> = ({
  mode,
  initialManagerName = '김감독',
  initialClub,
  onConfirm,
  onClose,
}) => {
  const [managerName, setManagerName] = useState(initialManagerName);
  const [clubName, setClubName] = useState(initialClub?.name ?? 'FC 아펙스 서울');
  const [shortName, setShortName] = useState(initialClub?.shortName ?? 'APX');
  const [primaryColor, setPrimaryColor] = useState(initialClub?.primaryColor ?? '#059669');
  const [secondaryColor, setSecondaryColor] = useState(initialClub?.secondaryColor ?? '#0f172a');
  const [accentColor, setAccentColor] = useState(initialClub?.accentColor ?? '#fbbf24');
  const [kitPattern, setKitPattern] = useState<'solid' | 'stripes' | 'hoops' | 'sash'>(
    initialClub?.kitPattern ?? 'sash'
  );
  const [badgeBounceKey, setBadgeBounceKey] = useState(0);

  const triggerBounce = () => setBadgeBounceKey((k) => k + 1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      managerName: managerName.trim() || '김감독',
      clubName: clubName.trim() || 'FC 아펙스 서울',
      shortName: (shortName.trim() || 'APX').toUpperCase().slice(0, 3),
      primaryColor,
      secondaryColor,
      accentColor,
      kitPattern,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 rounded-3xl shadow-2xl overflow-hidden my-auto">
        {/* Editorial Header */}
        <div className="relative px-6 py-5 bg-gradient-to-r from-emerald-50 via-white to-sky-50 dark:from-emerald-950/50 dark:via-slate-900 dark:to-sky-950/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-400">
              <Sparkles size={11} /> {mode === 'new' ? 'OFFICIAL MANAGER CONTRACT' : 'CLUB & MANAGER PROFILE'}
            </span>
            <h2 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
              {mode === 'new' ? '감독 부임 & 나만의 구단 창단' : '감독 및 구단 정보 수정'}
            </h2>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Live Club Crest Preview Card */}
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <div key={badgeBounceKey} className="animate-score-flip">
              <ClubBadge
                club={{
                  shortName: (shortName || 'APX').toUpperCase().slice(0, 3),
                  primaryColor,
                  secondaryColor,
                  accentColor,
                  kitPattern,
                }}
                size={68}
              />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                HEAD COACH · {managerName || '감독 이름'}
              </div>
              <div className="text-lg font-black text-slate-900 dark:text-white truncate">
                {clubName || '구단 이름'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                레알 마드리드 · 맨시티 · PSG · 바르셀로나와 겨루는 3부 승격 챌린지
              </div>
            </div>
          </div>

          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                감독 이름 (Manager)
              </label>
              <input
                type="text"
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                maxLength={18}
                placeholder="예: 박지성, 김감독..."
                className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                구단 약칭 (3글자 영문)
              </label>
              <input
                type="text"
                value={shortName}
                onChange={(e) => {
                  setShortName(e.target.value.toUpperCase().slice(0, 3));
                  triggerBounce();
                }}
                maxLength={3}
                placeholder="APX"
                className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              구단 이름 (Club Name)
            </label>
            <input
              type="text"
              value={clubName}
              onChange={(e) => setClubName(e.target.value)}
              maxLength={24}
              placeholder="예: FC 아펙스 서울, 인천 유나이티드..."
              className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3.5 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {/* Club Color Presets */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              구단 컬러 테마
            </label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {COLOR_PRESETS.map((preset) => {
                const selected = primaryColor === preset.primary && secondaryColor === preset.secondary;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    title={preset.name}
                    onClick={() => {
                      setPrimaryColor(preset.primary);
                      setSecondaryColor(preset.secondary);
                      setAccentColor(preset.accent);
                      triggerBounce();
                    }}
                    className={`h-9 rounded-xl border-2 flex items-center justify-center transition-transform cursor-pointer ${
                      selected ? 'scale-110 border-emerald-500 ring-2 ring-emerald-500/30' : 'border-slate-300 dark:border-slate-700 hover:scale-105'
                    }`}
                    style={{
                      background: `linear-gradient(135deg, ${preset.primary} 55%, ${preset.secondary} 55%)`,
                    }}
                  >
                    {selected && <Check size={14} className="text-amber-300 drop-shadow" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kit Pattern */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              엠블럼 · 유니폼 패턴
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PATTERNS.map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => {
                    setKitPattern(pt.id);
                    triggerBounce();
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    kitPattern === pt.id
                      ? 'bg-emerald-600 border-emerald-600 text-white keep-white'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                  }`}
                >
                  {pt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white keep-white font-black text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-[0.99]"
          >
            <Shield size={16} />
            {mode === 'new' ? '계약서 서명 및 시즌 1 시작하기' : '변경 사항 저장하기'}
          </button>
        </form>
      </div>
    </div>
  );
};
