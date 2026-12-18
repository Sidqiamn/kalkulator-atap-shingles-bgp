import { useId, useRef } from 'react';
import { MOTION_OK, gsap, useGSAP } from '../../animations/gsap.js';
import { formatNumber } from '../../utils/units.js';
import { useMediaQuery } from '../../hooks/useMediaQuery.js';

const W = 1000;

/** Garis luar lembar dalam milimeter, sesuai gambar ukuran di katalog halaman 3. */
const OUTLINES = {
  'single-layer': (h) => `M0 0H${W}V${h}H675V${h - 130}H662V${h}H338V${h - 130}H325V${h}H0z`,
  'fish-scale': (h) => `M0 0H${W}V${h - 56}${[4, 3, 2, 1, 0].map((k) => `L${k * 200 + 196} ${h - 56}A109.5 109.5 0 0 1 ${k * 200 + 4} ${h - 56}`).join('')}L0 ${h - 56}z`,
  mosaic: (h) =>
    `M0 0H${W}V${h - 142}${[2.5, 1.5, 0.5].map((k) => `L${k * 333.3 + 122} ${h - 142}L${k * 333.3 + 45} ${h}H${k * 333.3 - 45}L${k * 333.3 - 122} ${h - 142}`).join('')}H0z`,
  laminated: (h) => `M0 0H${W}V${h}H0z`,
};

/** Ukuran khusus tiap tipe: garis mendatar di bawah lembar. */
const WIDTHS = {
  'single-layer': [{ label: 'Lebar bilah', from: 0, to: 325 }],
  'fish-scale': [{ label: 'Lebar sisik', from: 4, to: 196 }],
  mosaic: [
    { label: 'Lebar segi enam', from: 45, to: 289, row: -1 },
    { label: 'Sisi datar', from: 122, to: 212 },
  ],
  laminated: [],
};

function Measure({ from, to, value, side = 0, label, light = false, size = 32 }) {
  const vertical = from[0] === to[0];
  const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const tick = (p) => (vertical ? `M${p[0] - 11} ${p[1]}h22` : `M${p[0]} ${p[1] - 11}v22`);
  const text = `${formatNumber(value, 1)} cm`;
  const ink = light ? '#fff' : 'var(--color-navy)';
  return (
    <g data-measure="">
      <path
        d={`M${from.join(' ')}L${to.join(' ')}${tick(from)}${tick(to)}`}
        fill="none"
        stroke={light ? '#fff' : 'var(--color-royal)'}
        strokeWidth="4"
        pathLength="1"
        data-line=""
      />
      <text
        x={mid[0] + (vertical ? size * 0.55 : 0)}
        y={mid[1] + (vertical ? size * 0.34 : side < 0 ? -size * 0.55 : size * 1.35)}
        textAnchor={vertical ? 'start' : 'middle'}
        fontSize={size}
        fontWeight="650"
        fill={ink}
        data-text=""
      >
        {text}
        {label && (
          <tspan fontWeight="450" fill={light ? '#fff' : 'var(--color-steel)'}>
            {' '}
            {label}
          </tspan>
        )}
      </text>
    </g>
  );
}

/** Gambar ukuran satu lembar memakai permukaan aslinya. */
export function SheetDrawing({ product, color }) {
  const id = useId();
  const ref = useRef(null);
  const h = product.specs.width * 10;
  const narrow = useMediaQuery('(max-width: 640px)');
  const size = narrow ? 54 : 32; // huruf tetap terbaca saat gambarnya mengecil
  const middle = product.id === 'single-layer' ? 372 : 500; // menghindari celah antarbilah
  const key = `${product.id}-${color.id}`;
  const upper = product.drawing.labels.find(([l]) => l === 'Bagian atas')?.[1];
  const widthOf = (label) => product.drawing.labels.find(([l]) => l === label)?.[1];

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap
          .timeline({ defaults: { ease: 'power3.inOut' } })
          .from('[data-sheet]', { opacity: 0, y: 14, duration: 0.5, ease: 'power2.out' })
          .from('[data-line]', { strokeDasharray: '0 1', duration: 0.8, stagger: 0.07 }, 0.15)
          .from('[data-text]', { opacity: 0, duration: 0.3, stagger: 0.07 }, 0.6);
      });
    },
    { scope: ref, dependencies: [product.id], revertOnUpdate: true },
  );

  const notes = [upper && ['bagian atas', upper], ['dimensi tampak', product.drawing.visible], ...WIDTHS[product.id].map((m) => [m.label.toLowerCase(), widthOf(m.label)])].filter(
    Boolean,
  );
  return (
    <>
      <svg
        ref={ref}
        viewBox={narrow ? `-14 -124 1340 ${h + 250}` : `-14 -86 1212 ${h + 186}`}
        className="block w-full"
        role="img"
        aria-label={`Gambar ukuran ${product.name}: panjang ${product.specs.length} cm, lebar ${formatNumber(product.specs.width, 1)} cm.`}
      >
        <clipPath id={`${id}-clip`}>
          <path d={OUTLINES[product.id](h)} />
        </clipPath>
        <g data-sheet="" clipPath={`url(#${id}-clip)`}>
          <image href={`${import.meta.env.BASE_URL}textures/contoh/${key}-lembar.webp`} width={W} height={h} preserveAspectRatio="none" />
          <rect width={W} height={h} fill="rgb(10 17 56 / 0.18)" />
        </g>
        <Measure size={size} from={[0, -34]} to={[W, -34]} value={product.specs.length} side={-1} />
        <Measure size={size} from={[W + 38, 0]} to={[W + 38, h]} value={product.specs.width} />
        {upper && <Measure size={size} light from={[middle, 8]} to={[middle, upper * 10]} value={upper} label={narrow ? undefined : 'bagian atas'} />}
        <Measure
          size={size}
          light
          from={[middle, (upper ?? 0) * 10 + 8]}
          to={[middle, h - (product.id === 'fish-scale' ? 2 : 8)]}
          value={product.drawing.visible}
          label={narrow ? undefined : 'tampak'}
        />
        {WIDTHS[product.id].map((m) => (
          <Measure
            size={size}
            key={m.label}
            from={[m.from, m.row ? h - 142 - 4 : h + 30]}
            to={[m.to, m.row ? h - 142 - 4 : h + 30]}
            value={widthOf(m.label)}
            label={m.row || narrow ? undefined : m.label.toLowerCase()}
            light={Boolean(m.row)}
          />
        ))}
      </svg>
      {narrow && <p className="figures mt-3 text-[0.9375rem] text-steel">Ukuran: {notes.map(([label, value]) => `${label} ${formatNumber(value, 1)} cm`).join(', ')}.</p>}
    </>
  );
}
