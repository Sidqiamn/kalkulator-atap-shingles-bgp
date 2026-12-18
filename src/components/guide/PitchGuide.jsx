import { useEffect, useRef, useState } from 'react';
import { gsap } from '../../animations/gsap.js';
import { slopeFactor } from '../../roof/geometry.js';
import { formatNumber } from '../../utils/units.js';
import { PITCH_RANGE, PITCH_ZONES, zoneFor } from '../../data/installation.js';
import { SUDUT_MAX } from '../../kalkulator/config.js';
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery.js';
import { useRoofStore } from '../../store/useRoofStore.js';
import { scrollToSection } from '../../utils/scrollTo.js';
import { SectionTitle } from '../ui/SectionTitle.jsx';

const P = [64, 408]; // titik putar
const R = 352;
const VIEW = [548, 446];
const at = (deg, r) => {
  const a = (deg * Math.PI) / 180;
  return [P[0] + Math.cos(a) * r, P[1] - Math.sin(a) * r];
};
const arc = (a0, a1, r) => `M${at(a0, r).join(' ')}A${r} ${r} 0 0 0 ${at(a1, r).join(' ')}`;
const snap = (v) => Math.min(PITCH_RANGE.max, Math.max(PITCH_RANGE.min, Math.round(v)));

/** Lembaran shingles dari samping, saling menumpuk di sepanjang garis atap. */
function Courses({ pitch }) {
  const n = 7;
  const step = 292 / n;
  return (
    <g transform={`translate(${P.join(' ')}) rotate(${-pitch})`}>
      <path d="M0 0H300" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={`M${8 + i * step} ${-13 - (i % 2 ? 0 : 0)}L${8 + (i + 1) * step + 16} -6`} stroke="var(--color-sun)" strokeWidth="7" strokeLinecap="round" />
      ))}
    </g>
  );
}

/** Busur derajat yang bisa diseret: kemiringan menentukan cara pasang yang dianjurkan. */
export function PitchGuide() {
  const svg = useRef(null);
  const [pitch, setPitch] = useState(30);
  const pitchRef = useRef(30);
  pitchRef.current = pitch;
  const tween = useRef(null);
  const dragging = useRef(false);
  const reduced = useReducedMotion();
  const titipkan = useRoofStore((s) => s.titipkan);
  const type = useMediaQuery('(max-width: 640px)') ? 23 : 17; // ukuran huruf di dalam gambar
  const whole = Math.round(pitch);
  const zone = zoneFor(whole);

  useEffect(() => () => tween.current?.kill(), []);

  const glide = (to) => {
    tween.current?.kill();
    if (reduced) {
      setPitch(to);
      return;
    }
    const state = { v: pitchRef.current };
    tween.current = gsap.to(state, { v: to, duration: 0.7, ease: 'power3.inOut', onUpdate: () => setPitch(state.v) });
  };
  const follow = (event) => {
    const box = svg.current.getBoundingClientRect();
    const k = VIEW[0] / box.width;
    const x = (event.clientX - box.left) * k - P[0];
    const y = P[1] - (event.clientY - box.top) * k;
    tween.current?.kill();
    setPitch(snap((Math.atan2(y, Math.max(x, 1)) * 180) / Math.PI));
  };

  const [ex, ey] = at(pitch, R);
  const [rx] = at(pitch, 300);
  const [, ry] = at(pitch, 300);

  return (
    <section id="panduan" className="bg-navy py-20 text-white lg:py-28">
      <div className="wrap">
        <SectionTitle dark title="Kemiringan menentukan cara pasang.">
          Seret garis atapnya untuk melihat cara pasang yang dianjurkan.
        </SectionTitle>

        <div className="mt-10 grid items-center gap-x-16 gap-y-10 lg:mt-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[600px] pendek:max-w-[500px]">
            <svg
              ref={svg}
              viewBox={`0 0 ${VIEW[0]} ${VIEW[1]}`}
              className="block w-full cursor-grab touch-pan-y select-none active:cursor-grabbing"
              aria-hidden="true"
              onPointerDown={(e) => {
                dragging.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                follow(e);
              }}
              onPointerMove={(e) => dragging.current && follow(e)}
              onPointerUp={() => (dragging.current = false)}
              onPointerCancel={() => (dragging.current = false)}
            >
              {Array.from({ length: 19 }, (_, i) => i * 5).map((a) => (
                <path key={a} d={`M${at(a, R - 26).join(' ')}L${at(a, R - (a % 15 ? 34 : 44)).join(' ')}`} stroke="#fff" strokeOpacity={a % 15 ? 0.3 : 0.6} strokeWidth="1.6" />
              ))}
              {PITCH_ZONES.map((z) => {
                const on = z.id === zone?.id;
                const [lx, ly] = at((z.from + z.to) / 2, R + 30);
                return (
                  <g key={z.id} onPointerDown={(e) => e.stopPropagation()} onClick={() => glide(Math.round((z.from + z.to) / 2))} className="cursor-pointer">
                    <path
                      d={arc(z.from + 0.7, z.to - 0.7, R)}
                      fill="none"
                      stroke={on ? 'var(--color-sun)' : '#fff'}
                      strokeOpacity={on ? 1 : 0.2}
                      strokeWidth="20"
                      style={{ transition: 'stroke .3s, stroke-opacity .3s' }}
                    />
                    <text x={lx} y={ly + 6} textAnchor={z.id === 'steep' ? 'middle' : 'start'} fontSize={type} fontWeight="650" fill="#fff" fillOpacity={on ? 1 : 0.72}>
                      {z.from}°–{z.to}°
                    </text>
                  </g>
                );
              })}
              <path d={`M${P.join(' ')}L${rx} ${ry}V${P[1]}z`} fill="#fff" fillOpacity="0.07" />
              <path d={`M${P[0] - 34} ${P[1]}H500`} stroke="#fff" strokeOpacity="0.6" strokeWidth="2" />
              <path d={`M${rx} ${P[1]}V${ry}`} stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray="5 5" />
              <path d={`M${P.join(' ')}L${ex} ${ey}`} stroke="#fff" strokeOpacity="0.4" strokeWidth="1.6" />
              <Courses pitch={pitch} />
              <circle cx={ex} cy={ey} r="17" fill="var(--color-navy)" stroke="var(--color-sun)" strokeWidth="6" />
              {rx - P[0] > 90 && (
                <text x={(P[0] + rx) / 2} y={P[1] + type + 7} textAnchor="middle" fontSize={type} fill="#fff" fillOpacity="0.85">
                  mendatar 1 m
                </text>
              )}
              {P[1] - ry > 46 && (
                <text x={rx + (whole > 52 ? 10 : -10)} y={(P[1] + ry) / 2 + 5} textAnchor={whole > 52 ? 'start' : 'end'} fontSize={type} fill="#fff" fillOpacity="0.85">
                  naik {formatNumber(Math.tan((whole * Math.PI) / 180), 2)} m
                </text>
              )}
            </svg>
            <label className="range-dark mt-5 block">
              <span className="sr-only">Kemiringan atap dalam derajat</span>
              <input
                type="range"
                className="range block"
                min={PITCH_RANGE.min}
                max={PITCH_RANGE.max}
                step="1"
                value={whole}
                style={{ '--fill': `${((pitch - PITCH_RANGE.min) / (PITCH_RANGE.max - PITCH_RANGE.min)) * 100}%` }}
                aria-valuetext={`${whole} derajat, ${zone?.name}`}
                onChange={(e) => {
                  tween.current?.kill();
                  setPitch(Number(e.target.value));
                }}
              />
            </label>
          </div>

          <div>
            <p className="figures text-[clamp(4.5rem,3.4rem+5vw,7.5rem)] leading-none font-bold tracking-[-0.05em]">{whole}°</p>
            <div aria-live="polite">
              <h3 className="mt-5 max-w-[24ch] text-2xl leading-tight font-bold text-balance">{zone.name}</h3>
              <p className="mt-3 max-w-[48ch] text-sky">
                {zone.summary} {zone.detail}
              </p>
            </div>
            <dl className="mt-7 grid max-w-[30rem] grid-cols-2 gap-6 border-t border-white/16 pt-6">
              <div>
                <dt className="text-[0.9375rem] text-sky">Paku per lembar</dt>
                <dd className="mt-1 text-xl font-bold">{zone.nailsPerSheet ?? 'Tidak disebutkan'}</dd>
              </div>
              <div>
                <dt className="text-[0.9375rem] text-sky">Luas miring tiap 1 m² denah</dt>
                <dd className="figures mt-1 text-xl font-bold">{formatNumber(slopeFactor(whole), 2)} m²</dd>
              </div>
            </dl>
            <button
              type="button"
              className="btn btn-sun mt-8"
              disabled={whole > SUDUT_MAX}
              onClick={() => {
                titipkan({ pitch: whole });
                scrollToSection('kalkulator');
              }}
            >
              {whole > SUDUT_MAX ? `Kalkulator menerima sampai ${SUDUT_MAX}°` : `Pakai ${whole}° di kalkulator`}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
