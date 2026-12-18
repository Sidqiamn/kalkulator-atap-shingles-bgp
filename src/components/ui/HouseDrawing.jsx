import { useMemo } from 'react';
import { buildRoof } from '../../roof/geometry.js';
import { drawHouse } from '../../utils/roofDrawing.js';

/** Gambar rumah dari geometri atapnya; ringan dan tajam di semua ukuran. */
export function HouseDrawing({ type, dims, color, className, hot, title, ...options }) {
  const drawing = useMemo(() => {
    try {
      return drawHouse(buildRoof(type, dims), { color, ...options });
    } catch {
      return null;
    }
  }, [type, dims, color]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!drawing) return null;
  const path = (points) => points.map((p) => p.map((v) => v.toFixed(3)).join(',')).join(' ');
  const thin = drawing.box[2] * 0.0022;
  return (
    <svg viewBox={drawing.box.join(' ')} className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {drawing.shapes.map((shape, i) => (
        <g key={i}>
          <polygon
            points={path(shape.points)}
            fill={shape.id && shape.id === hot ? 'var(--color-sun)' : shape.fill}
            stroke={shape.kind === 'roof' ? '#fff' : '#aab4cf'}
            strokeWidth={thin * (shape.kind === 'roof' ? 3 : 1.4)}
            strokeLinejoin="round"
            data-ink=""
          />
          {shape.lines?.map((line, k) => (
            <line key={k} x1={line[0][0]} y1={line[0][1]} x2={line[1][0]} y2={line[1][1]} stroke={shape.ink} strokeWidth={thin * 1.3} />
          ))}
        </g>
      ))}
    </svg>
  );
}
