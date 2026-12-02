import React from 'react';
import { SixAxisSummary } from '../../engine/attributes';
import { Position } from '../../types/game';

interface RadarChartProps {
  stats: SixAxisSummary;
  position: Position;
  size?: number;
}

export const RadarChart: React.FC<RadarChartProps> = ({ stats, position, size = 180 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.34;

  const isGK = position === 'GK';
  const axes = [
    { key: 'pac', label: isGK ? '반사' : '스피드', val: stats.pac },
    { key: 'sho', label: isGK ? '핸들링' : '슈팅', val: stats.sho },
    { key: 'pas', label: isGK ? '킥/패스' : '패스', val: stats.pas },
    { key: 'dri', label: isGK ? '공중볼' : '드리블', val: stats.dri },
    { key: 'def', label: isGK ? '위치선정' : '수비', val: stats.def },
    { key: 'phy', label: isGK ? '피지컬' : '피지컬', val: stats.phy },
  ];

  const getPoint = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  const rings = [0.25, 0.5, 0.75, 1.0];
  const polyPoints = axes
    .map((a, i) => {
      const p = getPoint(i, Math.max(0.15, a.val / 100));
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto">
      {rings.map((r) => {
        const pts = axes
          .map((_, i) => {
            const p = getPoint(i, r);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(' ');
        return (
          <polygon
            key={r}
            points={pts}
            fill="none"
            stroke="#334155"
            strokeWidth={r === 1 ? 1.2 : 0.7}
            strokeDasharray={r === 1 ? undefined : '2 2'}
          />
        );
      })}

      {axes.map((_, i) => {
        const p = getPoint(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#334155" strokeWidth="0.8" />;
      })}

      <polygon
        points={polyPoints}
        fill="rgba(16, 185, 129, 0.28)"
        stroke="#34d399"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {axes.map((a, i) => {
        const dot = getPoint(i, Math.max(0.15, a.val / 100));
        const lbl = getPoint(i, 1.26);
        return (
          <g key={a.key}>
            <circle cx={dot.x} cy={dot.y} r="3" fill="#34d399" />
            <text
              x={lbl.x}
              y={lbl.y - 3}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#94a3b8"
              fontSize="9.5"
              fontWeight="600"
            >
              {a.label}
            </text>
            <text
              x={lbl.x}
              y={lbl.y + 8}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#e2e8f0"
              fontSize="10"
              fontWeight="700"
            >
              {a.val}
            </text>
          </g>
        );
      })}
    </svg>
  );
};
