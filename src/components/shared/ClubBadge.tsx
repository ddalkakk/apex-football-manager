import React from 'react';
import { Club } from '../../types/game';

interface ClubBadgeProps {
  club: Pick<Club, 'shortName' | 'primaryColor' | 'secondaryColor' | 'accentColor' | 'kitPattern'>;
  size?: number;
  className?: string;
}

export const ClubBadge: React.FC<ClubBadgeProps> = ({ club, size = 36, className = '' }) => {
  const clipId = `shield-${club.shortName}-${size}-${club.primaryColor.replace('#', '')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 drop-shadow-md ${className}`}
      aria-label={club.shortName}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M32 4 L56 12 V32 C56 46 45 55 32 60 C19 55 8 46 8 32 V12 Z" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="64" height="64" fill={club.primaryColor} />
        {club.kitPattern === 'stripes' && (
          <>
            <rect x="14" y="0" width="9" height="64" fill={club.secondaryColor} />
            <rect x="32" y="0" width="9" height="64" fill={club.secondaryColor} />
            <rect x="50" y="0" width="9" height="64" fill={club.secondaryColor} />
          </>
        )}
        {club.kitPattern === 'hoops' && (
          <>
            <rect x="0" y="14" width="64" height="10" fill={club.secondaryColor} />
            <rect x="0" y="34" width="64" height="10" fill={club.secondaryColor} />
            <rect x="0" y="52" width="64" height="10" fill={club.secondaryColor} />
          </>
        )}
        {club.kitPattern === 'sash' && (
          <polygon points="-6,48 48,-6 68,14 14,68" fill={club.secondaryColor} />
        )}
        {club.kitPattern === 'solid' && (
          <rect x="0" y="38" width="64" height="26" fill={club.secondaryColor} opacity="0.28" />
        )}
        {/* Top subtle gloss */}
        <path d="M8 12 L56 12 L56 26 Q32 34 8 26 Z" fill="#ffffff" opacity="0.12" />
      </g>

      {/* Shield border */}
      <path
        d="M32 4 L56 12 V32 C56 46 45 55 32 60 C19 55 8 46 8 32 V12 Z"
        fill="none"
        stroke={club.accentColor}
        strokeWidth="3"
      />

      {/* Center ribbon */}
      <rect x="13" y="24" width="38" height="16" rx="4" fill="#0b1120" fillOpacity="0.82" stroke={club.accentColor} strokeWidth="1.2" />
      <text
        x="32"
        y="35.5"
        textAnchor="middle"
        fill="#f8fafc"
        fontSize="11.5"
        fontWeight="800"
        letterSpacing="0.6"
        fontFamily="Inter, sans-serif"
      >
        {club.shortName}
      </text>
    </svg>
  );
};
