import React, { useRef, useState } from 'react';
import { X, Save, FolderOpen, Download, Upload, RotateCcw } from 'lucide-react';
import { GameState } from '../../types/game';
import {
  exportSaveJson,
  listSaveSlots,
  loadFromSlot,
  saveToSlot,
  SaveSlotMeta,
} from '../../engine/storage';

interface SaveLoadModalProps {
  state: GameState;
  onLoadState: (loaded: GameState) => void;
  onNewGame: (clubName: string) => void;
  onClose: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  state,
  onLoadState,
  onNewGame,
  onClose,
}) => {
  const [slots, setSlots] = useState<(SaveSlotMeta | null)[]>(() => listSaveSlots());
  const [newClubName, setNewClubName] = useState('아펙스 유스 유나이티드');
  const [toast, setToast] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GameState;
        if (parsed && parsed.userClubId && parsed.clubs && parsed.players) {
          onLoadState(parsed);
          onClose();
        } else {
          setToast('유효하지 않은 세이브 파일입니다.');
          window.setTimeout(() => setToast(null), 2500);
        }
      } catch {
        setToast('JSON 파싱에 실패했습니다.');
        window.setTimeout(() => setToast(null), 2500);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSave = (slot: number) => {
    saveToSlot(slot, state);
    setSlots(listSaveSlots());
    setToast(`슬롯 ${slot}에 저장되었습니다.`);
    window.setTimeout(() => setToast(null), 2000);
  };

  const handleLoad = (slot: number) => {
    const loaded = loadFromSlot(slot);
    if (loaded) {
      onLoadState(loaded);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#0f172a] border border-slate-700 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-white">저장 / 불러오기 & 새 게임</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {toast && (
            <div className="px-3 py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold">
              {toast}
            </div>
          )}

          {/* Save Slots */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-300">로컬 세이브 슬롯 (자동 저장 지원)</span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 cursor-pointer"
                >
                  <Upload size={13} /> JSON 불러오기
                </button>
                <button
                  onClick={() => exportSaveJson(state)}
                  className="inline-flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300 cursor-pointer"
                >
                  <Download size={13} /> JSON 백업
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportJson}
                  className="hidden"
                />
              </div>
            </div>

            {[1, 2, 3].map((slotNum, idx) => {
              const meta = slots[idx];
              return (
                <div
                  key={slotNum}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800"
                >
                  <div>
                    <div className="text-xs font-bold text-white">슬롯 {slotNum}</div>
                    {meta ? (
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {meta.clubName} · S{meta.season} W{meta.week} (디비전 {meta.division})
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500 mt-0.5">비어 있음</div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSave(slotNum)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <Save size={12} /> 저장
                    </button>
                    <button
                      disabled={!meta}
                      onClick={() => handleLoad(slotNum)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-200 text-xs font-bold cursor-pointer"
                    >
                      <FolderOpen size={12} /> 불러오기
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* New Game */}
          <div className="pt-4 border-t border-slate-800 space-y-2.5">
            <div className="text-xs font-bold text-slate-300">새 구단 창단 (새 게임 시작)</div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newClubName}
                onChange={(e) => setNewClubName(e.target.value)}
                placeholder="구단 이름 입력..."
                className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={() => {
                  onNewGame(newClubName);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw size={13} /> 새 게임
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
