import React, { useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import { Club, Player } from '../../types/game';
import { NATIONALITIES, POSITION_COLORS, POSITION_GROUP } from '../../data/constants';
import { getPotentialStars } from '../../engine/attributes';
import { PlayerAvatar } from './PlayerAvatar';

interface PopOutPlayerCardProps {
  player: Player;
  club: Club;
  onClick?: () => void;
  subtitle?: string;
}

export const PopOutPlayerCard: React.FC<PopOutPlayerCardProps> = ({
  player,
  club,
  onClick,
  subtitle,
}) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * 16;
    const rx = (0.5 - py) * 14;
    setTilt({ rx, ry, gx: px * 100, gy: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  };

  const nat = NATIONALITIES.find((n) => n.code === player.nationality);
  const potStars = getPotentialStars(player.hidden.potential);
  const isWonderkid = player.traits.includes('원더키드');

  return (
    <div className="popout-stage pt-4">
      <div
        onClick={onClick}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
        className="popout-card relative rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900/95 shadow-md hover:shadow-2xl cursor-pointer overflow-visible select-none"
      >
        {/* Clipped background + dynamic specular sheen */}
        <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
          <div
            className="absolute inset-x-0 top-0 h-24 opacity-20 dark:opacity-30"
            style={{
              background: `linear-gradient(135deg, ${club.primaryColor} 0%, ${club.accentColor} 100%)`,
            }}
          />
          {/* Subtle diagonal sport stripe */}
          <div
            className="absolute -right-6 -top-6 w-28 h-28 rotate-12 opacity-10"
            style={{ backgroundColor: club.primaryColor }}
          />
          {/* Cursor-following holographic glare */}
          <div
            className="absolute inset-0 transition-opacity duration-200"
            style={{
              opacity: tilt.active ? 0.28 : 0,
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.85) 0%, transparent 62%)`,
            }}
          />
        </div>

        {/* Top row: OVR & Position (floating in 3D layer) */}
        <div className="relative px-3.5 pt-3 flex items-start justify-between">
          <div className="popout-badge">
            <div className="text-2xl font-black leading-none text-slate-900 dark:text-white tabular-nums">
              {player.ovr}
            </div>
            <span
              className={`inline-block mt-1 px-1.5 py-0.5 text-[10px] font-black rounded border ${
                POSITION_COLORS[POSITION_GROUP[player.position]]
              }`}
            >
              {player.position}
            </span>
          </div>

          <div className="popout-badge flex flex-col items-end gap-1">
            {isWonderkid && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-400/25 border border-amber-500/40 text-amber-700 dark:text-amber-300 text-[9px] font-black">
                <Sparkles size={9} /> 원더키드
              </span>
            )}
            <span className="text-xs" title={nat?.name}>
              {nat?.flag ?? '⚽'}
            </span>
          </div>
        </div>

        {/* Pop-Out Cutout / Avatar — breaks out above the card frame on hover! */}
        <div className="relative flex justify-center -mt-9 mb-1 pointer-events-none">
          <div className="popout-subject">
            <PlayerAvatar
              appearance={player.appearance}
              club={club}
              size={84}
              preferCutout
              className="drop-shadow-lg"
            />
          </div>
        </div>

        {/* Bottom Info */}
        <div className="relative px-3.5 pb-3.5 pt-1 text-center border-t border-slate-100 dark:border-slate-800/80">
          <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
            {player.name}
          </div>
          <div className="flex items-center justify-center gap-2 mt-1 text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
            <span>{player.age}세</span>
            <span>·</span>
            <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-300 font-bold">
              <Star size={10} className="fill-amber-400 text-amber-400" /> {potStars.toFixed(1)}
            </span>
            {subtitle && (
              <>
                <span>·</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">{subtitle}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
