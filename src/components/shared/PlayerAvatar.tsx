import React, { useEffect, useState } from 'react';
import { Club, PlayerAppearance } from '../../types/game';
import { fetchPlayerPhoto, getCachedPlayerPhoto, ResolvedPlayerPhoto } from '../../engine/photoService';

interface PlayerAvatarProps {
  appearance: PlayerAppearance;
  club?: Pick<Club, 'primaryColor' | 'secondaryColor' | 'accentColor'>;
  size?: number;
  className?: string;
  preferCutout?: boolean; // when true, renders transparent cutout nicely without circle crop if available
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  appearance,
  club,
  size = 48,
  className = '',
  preferCutout = false,
}) => {
  const [photo, setPhoto] = useState<ResolvedPlayerPhoto | null>(() => {
    if (appearance.customAvatarUrl) {
      return { url: appearance.customAvatarUrl, isCutout: false };
    }
    const cached = getCachedPlayerPhoto(appearance.realSearchName);
    return cached ?? null;
  });
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
    if (appearance.customAvatarUrl) {
      setPhoto({ url: appearance.customAvatarUrl, isCutout: false });
      return;
    }
    if (!appearance.realSearchName) {
      setPhoto(null);
      return;
    }
    const cached = getCachedPlayerPhoto(appearance.realSearchName);
    if (cached !== undefined) {
      setPhoto(cached);
      return;
    }
    let mounted = true;
    fetchPlayerPhoto(appearance.realSearchName).then((res) => {
      if (mounted) setPhoto(res);
    });
    return () => {
      mounted = false;
    };
  }, [appearance.customAvatarUrl, appearance.realSearchName]);

  if (photo && !imgError) {
    if (preferCutout && photo.isCutout) {
      return (
        <img
          src={photo.url}
          alt={appearance.realSearchName ?? 'Player'}
          width={size}
          height={size}
          onError={() => setImgError(true)}
          className={`object-contain object-bottom shrink-0 select-none pointer-events-none ${className}`}
          style={{ width: size, height: size }}
        />
      );
    }
    return (
      <img
        src={photo.url}
        alt={appearance.realSearchName ?? 'Player'}
        width={size}
        height={size}
        onError={() => setImgError(true)}
        className={`rounded-full object-cover object-top border border-slate-300 dark:border-slate-700 bg-slate-200 dark:bg-slate-900 shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const jerseyPrimary = club?.primaryColor ?? '#059669';
  const jerseyAccent = club?.accentColor ?? '#fbbf24';
  const { skinTone, hairColor, hairStyle, beardStyle, eyebrowStyle } = appearance;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className={`rounded-full shrink-0 border border-slate-300/80 dark:border-slate-700/80 bg-gradient-to-b from-slate-200 to-slate-300 dark:from-slate-800 dark:to-slate-950 ${className}`}
    >
      {/* Jersey shoulders */}
      <path d="M10 80 C12 62 24 56 40 56 C56 56 68 62 70 80 Z" fill={jerseyPrimary} />
      <path d="M31 56 L40 65 L49 56" fill="none" stroke={jerseyAccent} strokeWidth="2.5" />

      {/* Neck */}
      <rect x="34" y="47" width="12" height="12" rx="4" fill={skinTone} />
      <path d="M34 51 Q40 55 46 51" fill="#000000" opacity="0.14" />

      {/* Ears */}
      <circle cx="22" cy="36" r="4" fill={skinTone} />
      <circle cx="58" cy="36" r="4" fill={skinTone} />

      {/* Head */}
      <rect x="23" y="17" width="34" height="36" rx="16" fill={skinTone} />

      {/* Hair styles */}
      {hairStyle === 0 && (
        <path d="M22 30 C22 14 58 14 58 30 C54 22 26 22 22 30 Z" fill={hairColor} />
      )}
      {hairStyle === 1 && (
        <path d="M21 31 C20 12 60 12 59 31 L56 24 C48 18 32 18 24 24 Z" fill={hairColor} />
      )}
      {hairStyle === 2 && (
        <>
          <path d="M22 29 C22 11 58 11 58 29 C50 20 30 20 22 29 Z" fill={hairColor} />
          <path d="M28 15 Q40 8 52 15 Q44 19 28 15 Z" fill={hairColor} />
        </>
      )}
      {hairStyle === 3 && (
        <path d="M23 27 C23 15 57 15 57 27 C52 23 28 23 23 27 Z" fill={hairColor} opacity="0.9" />
      )}
      {hairStyle === 4 && (
        <path d="M20 35 C19 12 61 12 60 35 C56 21 24 21 20 35 Z" fill={hairColor} />
      )}
      {hairStyle === 5 && (
        <path d="M24 25 C26 14 54 14 56 25 L52 21 L44 23 L36 20 L28 23 Z" fill={hairColor} />
      )}
      {hairStyle === 6 && (
        <>
          <circle cx="32" cy="18" r="7" fill={hairColor} />
          <circle cx="40" cy="16" r="8" fill={hairColor} />
          <circle cx="48" cy="18" r="7" fill={hairColor} />
          <circle cx="25" cy="23" r="5" fill={hairColor} />
          <circle cx="55" cy="23" r="5" fill={hairColor} />
        </>
      )}
      {hairStyle === 7 && (
        <path d="M24 26 C26 16 54 16 56 26 C48 21 32 21 24 26 Z" fill={hairColor} opacity="0.35" />
      )}

      {/* Eyebrows */}
      {eyebrowStyle === 0 && (
        <>
          <line x1="29" y1="30" x2="36" y2="30" stroke={hairColor} strokeWidth="2" strokeLinecap="round" />
          <line x1="44" y1="30" x2="51" y2="30" stroke={hairColor} strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {eyebrowStyle === 1 && (
        <>
          <path d="M29 31 Q32.5 29 36 30.5" fill="none" stroke={hairColor} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M44 30.5 Q47.5 29 51 31" fill="none" stroke={hairColor} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {eyebrowStyle === 2 && (
        <>
          <line x1="29" y1="29.5" x2="36" y2="31" stroke={hairColor} strokeWidth="2.3" strokeLinecap="round" />
          <line x1="44" y1="31" x2="51" y2="29.5" stroke={hairColor} strokeWidth="2.3" strokeLinecap="round" />
        </>
      )}

      {/* Eyes */}
      <circle cx="33" cy="34.5" r="2.1" fill="#0f172a" />
      <circle cx="47" cy="34.5" r="2.1" fill="#0f172a" />
      <circle cx="33.6" cy="33.9" r="0.6" fill="#ffffff" />
      <circle cx="47.6" cy="33.9" r="0.6" fill="#ffffff" />

      {/* Nose */}
      <path d="M40 35 L39 40 L41.5 40.5" fill="none" stroke="#000000" strokeOpacity="0.22" strokeWidth="1.4" strokeLinecap="round" />

      {/* Beard styles */}
      {beardStyle === 1 && (
        <path d="M26 42 C28 52 52 52 54 42 C50 48 30 48 26 42 Z" fill={hairColor} opacity="0.32" />
      )}
      {beardStyle === 2 && (
        <path d="M35 45 Q40 53 45 45 Q40 49 35 45 Z" fill={hairColor} opacity="0.75" />
      )}
      {beardStyle === 3 && (
        <path d="M25 40 C26 53 54 53 55 40 C51 47 29 47 25 40 Z" fill={hairColor} opacity="0.82" />
      )}
      {beardStyle === 4 && (
        <>
          <path d="M24 39 C25 55 55 55 56 39 C51 46 29 46 24 39 Z" fill={hairColor} opacity="0.88" />
          <path d="M34 42 Q40 40 46 42" fill="none" stroke={hairColor} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {/* Mouth */}
      <path d="M35.5 44.5 Q40 47 44.5 44.5" fill="none" stroke="#7c2d12" strokeOpacity="0.65" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};
