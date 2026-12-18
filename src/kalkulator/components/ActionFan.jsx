import { useLayoutEffect, useRef, useState } from 'react';
import shopeeIcon from '../assets/shopee.webp';
import tokopediaIcon from '../assets/tokopedia.webp';
import waIcon from '../assets/whatsapp.webp';
import pinIcon from '../assets/lokasi.webp';
import { TAUTAN } from '../config';
import { waTo } from '../lib/summary';
import { scrollToSection } from '../../utils/scrollTo.js';
import { IconCalc, IconReset } from './icons';

const LINKS = [
  ['tokopedia', 'Tokopedia', tokopediaIcon],
  ['shopee', 'Shopee', shopeeIcon],
  ['whatsapp', 'WhatsApp', waIcon],
];

/* urutan animasi (ms) */
const T = { line: 90, pop: 380, popStep: 110, find: 760 };

const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const cx = (...c) => c.filter(Boolean).join(' ');

/**
 * Tombol "Hitung kebutuhan" + "Reset" (alurnya sama dengan kalkulator Cat Terbaix). Setelah dihitung, garis tergambar
 * dari tombol ke ikon Tokopedia, Shopee dan WhatsApp, lalu tombol "Find Us!" meluncur masuk.
 * Wadah >= 36rem: ikon bertumpuk di kanan tombol; lebih sempit: kipas ke bawah.
 *
 * @param open      sudah pernah dihitung (ada hasil)
 * @param calcRev   bertambah setiap kali dihitung; animasinya diputar ulang
 * @param waText    isi pesan WhatsApp dari hasil hitung
 * @param onNote    (pesan) -> tampilkan toast
 */
export default function ActionFan({ open, calcRev, stale, computing, waText, onHitung, onReset, onNote }) {
  const wrapRef = useRef(null);
  const btnBoxRef = useRef(null);
  const colRef = useRef(null);
  const slotRefs = useRef([]);
  const last = useRef({ h: 0, top: 0 });
  const [geo, setGeo] = useState(null);
  const [hover, setHover] = useState(-1);
  const calm = calmMotion();

  /* ukur posisi tombol & ikon -> jalur garis penghubung */
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return undefined;
    // tinggi & posisi kolom tombol berubah saat kipas terbuka: animasikan dari posisi lama (FLIP)
    const h = wrap.offsetHeight;
    const top = colRef.current ? colRef.current.offsetTop : 0;
    if (!calm && last.current.h && last.current.h !== h && wrap.animate) {
      wrap.animate([{ height: `${last.current.h}px` }, { height: `${h}px` }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
      if (colRef.current && last.current.top !== top) {
        colRef.current.animate([{ transform: `translateY(${last.current.top - top}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    last.current = { h, top };
    if (!open) {
      setGeo(null);
      return undefined;
    }
    const measure = () => {
      const wr = wrap.getBoundingClientRect();
      const br = btnBoxRef.current.getBoundingClientRect();
      const slots = slotRefs.current.filter(Boolean).map((el) => el.getBoundingClientRect());
      if (slots.length < LINKS.length) return;
      const side = slots[0].left >= br.right - 1;
      const paths = slots.map((ir) => {
        if (side) {
          const ax = br.right - wr.left + 4;
          const ay = br.top + br.height / 2 - wr.top;
          const tx = ir.left - wr.left - 7;
          const ty = ir.top + ir.height / 2 - wr.top;
          const dx = (tx - ax) * 0.55;
          return `M${ax.toFixed(1)} ${ay.toFixed(1)}C${(ax + dx).toFixed(1)} ${ay.toFixed(1)} ${(tx - dx).toFixed(1)} ${ty.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
        }
        // di bawah tombol; bila Reset turun ke baris berikutnya, garisnya mulai di bawah Reset
        const col = colRef.current.getBoundingClientRect();
        const ax = br.left + br.width / 2 - wr.left;
        const ay = Math.max(br.bottom, col.bottom) - wr.top + 4;
        const tx = ir.left + ir.width / 2 - wr.left;
        const ty = ir.top - wr.top - 7;
        const dy = (ty - ay) * 0.55;
        return `M${ax.toFixed(1)} ${ay.toFixed(1)}C${ax.toFixed(1)} ${(ay + dy).toFixed(1)} ${tx.toFixed(1)} ${(ty - dy).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`;
      });
      setGeo({ w: wr.width, h: wr.height, paths });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, calcRev]);

  const hrefOf = (k) => (k === 'whatsapp' ? waTo(TAUTAN.whatsapp, waText) : String(TAUTAN[k] || '').trim() || null);

  const onLink = (e, k, name) => {
    if (!hrefOf(k)) {
      e.preventDefault();
      onNote(`Tautan ${name} belum tersedia.`);
    }
  };

  /* Find Us: ke peta cabang di halaman ini, atau ke tautan peta di config */
  const maps = String(TAUTAN.maps || '').trim() || null;
  const onFind = (e) => {
    if (document.getElementById('lokasi')) {
      e.preventDefault();
      scrollToSection('lokasi');
      return;
    }
    if (!maps) {
      e.preventDefault();
      onNote('Lokasi toko belum tersedia.');
    }
  };

  const label = computing ? 'Menghitung…' : stale ? 'Hitung ulang' : 'Hitung kebutuhan';

  return (
    <div className="@container print:hidden">
      <div ref={wrapRef} className={cx('relative flex flex-col', open && '@xl:flex-row @xl:items-center @xl:py-1')}>
        {/* tombol */}
        <div ref={colRef} className={cx('flex flex-wrap gap-2.5', open && '@xl:w-[220px] @xl:flex-none @xl:flex-col @xl:flex-nowrap')}>
          <span ref={btnBoxRef} className={cx('relative flex max-[399px]:flex-auto', open && 'flex-auto @xl:flex-none')}>
            {stale && !computing && <i aria-hidden="true" className="kalk-stale-ring pointer-events-none absolute -inset-[3px] rounded-[19px] border-2 border-accent" />}
            <button
              type="button"
              onClick={onHitung}
              aria-busy={computing}
              className={cx(
                'relative inline-flex min-h-[54px] w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-2xl bg-gradient-to-br from-navy via-navy-700 to-navy-600 px-6 text-[15px] font-extrabold text-white',
                'shadow-lg shadow-navy/25 transition hover:-translate-y-px hover:shadow-xl hover:shadow-navy/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-200',
                open && '@xl:w-[220px]',
              )}
            >
              {computing ? (
                <i aria-hidden="true" className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-white/35 border-t-white" />
              ) : (
                <IconCalc className="h-[18px] w-[18px]" />
              )}
              {label}
            </button>
          </span>
          <button
            type="button"
            onClick={onReset}
            className={cx(
              'inline-flex min-h-[54px] items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-[1.5px] border-navy/80 bg-white px-6 text-[15px] font-bold text-navy transition hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100 max-[399px]:flex-auto',
              open && 'flex-auto @xl:w-full @xl:flex-none',
            )}
          >
            <IconReset className="h-4 w-4" />
            Reset
          </button>
        </div>

        {open && (
          <>
            {/* garis penghubung */}
            {geo && (
              <svg key={`l${calcRev}`} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible" width={geo.w} height={geo.h} viewBox={`0 0 ${geo.w} ${geo.h}`}>
                {geo.paths.map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    pathLength="1"
                    fill="none"
                    strokeLinecap="round"
                    className={cx('kalk-fan-line transition-[stroke,stroke-width] duration-200', hover === i ? 'stroke-accent [stroke-width:2.4]' : 'stroke-navy/40 [stroke-width:1.5]')}
                    style={{ '--d': `${i * T.line}ms` }}
                  />
                ))}
                {!calm &&
                  geo.paths.map((d, i) => (
                    <circle key={`s${i}`} r="3.2" fill="#f9d52b" opacity="0">
                      <animateMotion dur="1.4s" begin={`${1.5 + i * 0.35}s;s${calcRev}x${i}.end+2.2s`} id={`s${calcRev}x${i}`} path={d} fill="freeze" />
                      <animate attributeName="opacity" dur="1.4s" begin={`${1.5 + i * 0.35}s;s${calcRev}x${i}.end+2.2s`} values="0;1;1;0" keyTimes="0;.15;.8;1" />
                    </circle>
                  ))}
              </svg>
            )}

            <div key={`c${calcRev}`} className="contents">
              {/* ikon toko */}
              <ul className="mt-[62px] flex justify-center gap-[clamp(16px,6vw,30px)] @xl:mt-0 @xl:ml-[clamp(44px,9cqi,92px)] @xl:flex-col @xl:gap-3.5">
                {LINKS.map(([k, name, src], i) => {
                  const href = hrefOf(k);
                  return (
                    <li
                      key={k}
                      ref={(el) => {
                        slotRefs.current[i] = el;
                      }}
                      className="relative h-16 w-16 @xl:h-[66px] @xl:w-[66px]"
                    >
                      <span className="kalk-fan-pop block h-full w-full" style={{ '--d': `${T.pop + i * T.popStep}ms` }}>
                        <span className="kalk-fan-float block h-full w-full" style={{ '--f': `${i * -1.1}s` }}>
                          <a
                            href={href || '#'}
                            target={href ? '_blank' : undefined}
                            rel={href ? 'noopener' : undefined}
                            aria-label={k === 'whatsapp' ? 'Pesan lewat WhatsApp' : `Kunjungi GNET di ${name}`}
                            onClick={(e) => onLink(e, k, name)}
                            onMouseEnter={() => setHover(i)}
                            onMouseLeave={() => setHover(-1)}
                            onFocus={() => setHover(i)}
                            onBlur={() => setHover(-1)}
                            className={
                              'group relative grid h-full w-full place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#f4f5f8,#dcdfe6)] ' +
                              'shadow-[inset_0_-3px_6px_rgba(16,26,82,.08),0_8px_18px_-10px_rgba(16,26,82,.45)] outline-offset-4 ' +
                              'transition-[transform,box-shadow] duration-200 hover:scale-110 hover:shadow-[0_14px_26px_-10px_rgba(16,26,82,.5)] focus-visible:scale-110'
                            }
                          >
                            <img src={src} alt="" width="192" height="192" className="h-[46px] w-[46px] drop-shadow-[0_3px_3px_rgba(0,0,0,.18)] @xl:h-12 @xl:w-12" />
                            <span
                              aria-hidden="true"
                              className={
                                'pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 translate-y-1 rounded-lg bg-ink px-2.5 py-1 text-[12px] font-bold whitespace-nowrap text-white opacity-0 ' +
                                'transition-[opacity,translate] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100'
                              }
                            >
                              {name}
                            </span>
                          </a>
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ul>

              {/* Find Us */}
              <div className="kalk-fan-slide mt-6 grid justify-items-center gap-2 @xl:mt-0 @xl:ml-[clamp(18px,5cqi,44px)] @xl:justify-items-start" style={{ '--d': `${T.find}ms` }}>
                <p className="max-w-[16em] text-center text-[13px] leading-[1.4] text-slate-500 @xl:text-left">Pesan lewat toko online kami, atau kunjungi cabang terdekat.</p>
                <a
                  href={document.getElementById('lokasi') ? '#lokasi' : maps || '#'}
                  target={maps && !document.getElementById('lokasi') ? '_blank' : undefined}
                  rel={maps && !document.getElementById('lokasi') ? 'noopener' : undefined}
                  onClick={onFind}
                  className={
                    'group inline-flex h-16 items-center gap-4 rounded-full bg-[linear-gradient(180deg,#eceef3,#dfe2e9)] py-1.5 pr-1.5 pl-6 ' +
                    'text-[19px] font-extrabold text-ink no-underline shadow-[0_10px_22px_-14px_rgba(16,26,82,.5)] transition-[transform,box-shadow] duration-200 ' +
                    'hover:-translate-y-0.5 hover:shadow-[0_16px_28px_-14px_rgba(16,26,82,.55)]'
                  }
                >
                  Find Us!
                  <span className="relative grid h-[52px] w-[52px] place-items-center overflow-hidden rounded-[14px] bg-white shadow-[0_2px_6px_rgba(16,26,82,.12)]">
                    <i aria-hidden="true" className="kalk-pin-ring absolute bottom-[7px] left-1/2 h-[9px] w-[30px] -translate-x-1/2 rounded-[50%] border-2 border-red-500/55" />
                    <img
                      src={pinIcon}
                      alt=""
                      width="160"
                      height="160"
                      className="kalk-pin-drop relative h-10 w-10 transition-transform duration-300 group-hover:-translate-y-1"
                      style={{ '--d': `${T.find + 160}ms` }}
                    />
                  </span>
                </a>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
