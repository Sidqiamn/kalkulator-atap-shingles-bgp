import { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { gsap, useGSAP } from '../../animations/gsap.js';
import { formatNumber } from '../../utils/units.js';
import { PRODUCTS, SPEC_ROWS, productById } from '../../data/products.js';
import { useReducedMotion } from '../../hooks/useMediaQuery.js';
import { useRoofStore } from '../../store/useRoofStore.js';
import { scrollToSection } from '../../utils/scrollTo.js';
import { ColorPicker } from '../ui/controls.jsx';
import { SectionTitle } from '../ui/SectionTitle.jsx';
import { SheetRing } from './SheetRing.jsx';

const colorCount = PRODUCTS.reduce((n, p) => n + p.colors.length, 0);
const WORDS = { 4: 'Empat', 11: 'sebelas' };
const word = (n) => WORDS[n] ?? String(n);
const HIGHLIGHTS = ['coveragePerBundle', 'thickness', 'windResistance'].map((key) => SPEC_ROWS.find((r) => r.key === key));

/** Etalase produk: lembaran yang bisa diseret, dengan warna dan data yang ikut berganti. */
export function Showcase() {
  const productId = useRoofStore((s) => s.productId);
  const colorId = useRoofStore((s) => s.colorId);
  const setProduct = useRoofStore((s) => s.setProduct);
  const setColor = useRoofStore((s) => s.setColor);
  const titipkan = useRoofStore((s) => s.titipkan);
  const product = productById(productId);
  const index = PRODUCTS.indexOf(product);
  const remembered = useRef({});
  remembered.current = { ...remembered.current, [productId]: colorId };
  const info = useRef(null);
  const reduced = useReducedMotion();

  const select = (i) => {
    const next = PRODUCTS[(i + PRODUCTS.length) % PRODUCTS.length];
    setProduct(next.id, remembered.current[next.id] ?? next.colors[0].id);
  };

  useGSAP(
    () => {
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('[data-swap]', { y: 18, opacity: 0, duration: 0.5, stagger: 0.05, delay: 0.28, clearProps: 'all' });
      });
    },
    { scope: info, dependencies: [productId], revertOnUpdate: true },
  );

  return (
    <section id="produk" className="on-light relative overflow-hidden border-t border-line bg-white pt-20 pb-20 lg:pt-28 lg:pb-28">
      <div className="wrap">
        <SectionTitle title={`${word(PRODUCTS.length)} motif, ${word(colorCount)} pilihan warna.`}>Seret lembarannya ke samping, atau pakai panah untuk berpindah.</SectionTitle>
      </div>

      <div className="relative h-[min(62svh,620px,60vw)] min-h-[230px]">
        <SheetRing index={index} colors={remembered.current} onSelect={select} reduced={reduced} />
      </div>

      <div className="wrap" ref={info}>
        <div className="flex items-center justify-center gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => select(index - 1)}
            aria-label="Produk sebelumnya"
            className="grid size-13 shrink-0 place-items-center rounded-full border-2 border-navy text-navy transition-colors hover:border-sun hover:bg-sun"
          >
            <ChevronLeft size="1.625rem" />
          </button>
          <h3
            className="min-w-0 text-center text-navy text-[clamp(1.5rem,1.1rem+1.7vw,2.5rem)] leading-tight font-bold tracking-tight text-navy sm:min-w-[15em]"
            aria-live="polite"
          >
            <span data-swap="" className="block">
              {product.name}
            </span>
          </h3>
          <button
            type="button"
            onClick={() => select(index + 1)}
            aria-label="Produk berikutnya"
            className="grid size-13 shrink-0 place-items-center rounded-full border-2 border-navy text-navy transition-colors hover:border-sun hover:bg-sun"
          >
            <ChevronRight size="1.625rem" />
          </button>
        </div>

        <div className="mt-10 grid gap-x-14 gap-y-9 lg:grid-cols-[1.15fr_1.25fr_auto]">
          <div>
            <p data-swap="" className="max-w-[46ch] text-lead text-steel">
              {product.description}
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-5 self-start">
            {HIGHLIGHTS.map((row) => (
              <div key={row.key} data-swap="" className="border-l-2 border-sun pl-4">
                <dt className="text-[0.9375rem] leading-snug text-steel">{row.label}</dt>
                <dd className="figures mt-1 text-xl font-bold text-navy sm:text-2xl">
                  {formatNumber(product.specs[row.key], row.digits)} <span className="text-base font-medium text-steel">{row.unit}</span>
                </dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col items-start gap-6">
            <ColorPicker product={product} value={colorId} onChange={setColor} />
            <button
              type="button"
              className="btn btn-sun"
              onClick={() => {
                titipkan({ productId });
                scrollToSection('kalkulator');
              }}
            >
              Pakai di kalkulator
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
