import { Suspense, lazy, useEffect, useId, useRef, useState } from 'react';
import { Calculator as CalculatorIcon } from 'lucide-react';
import { MOTION_OK, SplitText, gsap, useGSAP } from '../../animations/gsap.js';
import { PRODUCTS, colorById, productById } from '../../data/products.js';
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery.js';
import { useIntro } from '../../intro/state.js';
import { useRoofStore } from '../../store/useRoofStore.js';
import { antre } from '../../utils/antrean.js';
import { calculatorLink } from '../../utils/calculatorLink.js';
import { grainBackground, roofBackground } from '../../utils/roofCss.js';
import { linkTo } from '../../utils/scrollTo.js';
import { hasWebGL } from '../../utils/webgl.js';

const loadCanvas = () => import('./HeroCanvas.jsx');
const HeroCanvas = lazy(loadCanvas);
const asset = (path) => `${import.meta.env.BASE_URL}hero/${path}`;

/** Motif dan warna untuk atap rumah di halaman pembuka. */
function RoofPicker() {
  const name = useId();
  const productId = useRoofStore((s) => s.productId);
  const colorId = useRoofStore((s) => s.colorId);
  const setProduct = useRoofStore((s) => s.setProduct);
  const setColor = useRoofStore((s) => s.setColor);
  const product = productById(productId);
  const color = colorById(product, colorId);

  return (
    <div data-picker="" className="rounded-[26px] bg-night/85 p-3.5 text-white sm:p-5 lg:flex lg:items-center lg:gap-8 lg:px-6 lg:py-4">
      <fieldset className="min-w-0">
        <legend className="sr-only">Ganti motif atap rumah ini</legend>
        <div className="grid grid-cols-4 gap-2 sm:gap-3">
          {PRODUCTS.map((p) => (
            <label key={p.id} className="group cursor-pointer text-center">
              <input type="radio" name={name} className="peer sr-only" checked={p.id === product.id} onChange={() => setProduct(p.id)} />
              <span className="relative mx-auto block h-11 overflow-hidden sm:h-12 rounded-xl ring-2 ring-white/20 transition-shadow peer-checked:ring-3 peer-checked:ring-sun peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-sun sm:w-28">
                <span className="absolute inset-0" style={roofBackground(p.id, p.id === product.id ? color.id : p.colors[0].id, 120)} />
              </span>
              <span className="mt-1.5 block text-[0.78rem] leading-tight font-medium whitespace-nowrap text-sky peer-checked:text-white sm:text-[0.9375rem]">{p.shortName}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-3 border-t border-white/14 pt-3 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
        <legend className="sr-only">Ganti warna</legend>
        {/* lebarnya tetap untuk tiga warna, jadi bilahnya tidak berubah ukuran saat motif berganti */}
        <div className="flex gap-2.5 max-lg:justify-center lg:w-35">
          {product.colors.map((c) => (
            <label key={c.id} title={c.name} className="cursor-pointer">
              <input type="radio" name={`${name}-c`} className="peer sr-only" checked={c.id === color.id} onChange={() => setColor(c.id)} />
              <span className="relative block size-10 overflow-hidden rounded-full ring-2 ring-white/30 transition-shadow peer-checked:ring-3 peer-checked:ring-sun peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-sun">
                <span className="absolute inset-0" style={grainBackground(product.id, c.id, 90)} />
              </span>
              <span className="sr-only">{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

export function Hero() {
  const section = useRef(null);
  const title = useRef(null);
  const reduced = useReducedMotion();
  const small = useMediaQuery('(max-width: 820px)');
  const opening = useIntro((s) => s.fase === 'putar'); // halaman masih tertutup animasi pembuka
  const [load3d, setLoad3d] = useState(false);

  // pustaka 3D dimuat di waktu luang; sampai rumahnya siap, gambar di bawahnya sudah terlihat sama persis
  useEffect(() => (hasWebGL() ? antre(() => loadCanvas().then(() => setLoad3d(true)), 0).batal : undefined), []);

  // Gerakan masuk disusun sejak awal, selagi tertutup animasi pembuka, dan baru dijalankan saat penutupnya terangkat.
  const entrance = useRef(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        let split;
        const tl = gsap.timeline({ paused: true });
        tl.from('[data-hero]', { y: 26, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.55).from('[data-picker]', { y: 60, opacity: 0, duration: 1 }, 0.5);
        gsap.set(title.current, { autoAlpha: 0 });
        // pembagian baris baru benar setelah hurufnya selesai dimuat
        document.fonts.ready.then(() => {
          if (entrance.current !== tl) return;
          split = SplitText.create(title.current, { type: 'lines', mask: 'lines', linesClass: 'reveal-line' });
          gsap.set(title.current, { autoAlpha: 1 });
          tl.from(split.lines, { yPercent: 108, duration: 1.15, stagger: 0.11, ease: 'power4.out', onComplete: () => split.revert() }, 0.15);
          tl.ready = true;
          if (tl.wanted) tl.play(0);
        });
        entrance.current = tl;
        // digulir: gambarnya mendekat ke atap dan teks naik sedikit lebih cepat; keduanya hanya digeser kartu grafis
        const range = { trigger: section.current, start: 'top top', scrub: true };
        gsap.fromTo('[data-near]', { scale: 1 }, { scale: 1.24, ease: 'none', scrollTrigger: { ...range, end: 'bottom top' } });
        gsap.fromTo('[data-copy]', { yPercent: 0, opacity: 1 }, { yPercent: -22, opacity: 0, ease: 'none', scrollTrigger: { ...range, end: '62% top' } });
        return () => {
          entrance.current = null;
          split?.revert();
        };
      });
    },
    { scope: section },
  );
  useEffect(() => {
    const tl = entrance.current;
    if (opening || !tl) return;
    tl.wanted = true;
    if (tl.ready) tl.play(0);
  }, [opening]);

  return (
    <section id="beranda" ref={section} className="hero relative overflow-hidden bg-night text-white">
      <div data-near="" className="hero-near absolute inset-0">
        <picture>
          <source media="(max-width: 820px)" srcSet={asset('poster-s.webp')} />
          <img
            className="hero-poster"
            src={asset('poster.webp')}
            width="1920"
            height="1080"
            alt="Rumah modern beratap shingles biru di tengah halaman hijau saat matahari rendah"
            fetchPriority="high"
          />
        </picture>
        <div className="absolute inset-0">
          {load3d && (
            <Suspense fallback={null}>
              <HeroCanvas small={small} reduced={reduced} />
            </Suspense>
          )}
        </div>
      </div>
      <div className="hero-shade pointer-events-none absolute inset-0" />

      <div className="hero-content wrap pointer-events-none relative h-full pt-[104px] pb-5 sm:pb-7 [&_a]:pointer-events-auto [&_label]:pointer-events-auto">
        <div data-copy="">
          <h1 ref={title} className="hero-title max-w-[12.2em] font-bold">
            Temukan solusi atap yang tepat untuk bangunan Anda.
          </h1>
          <p data-hero="" className="hero-lead mt-5 max-w-[42ch] text-lead text-white/90 lg:max-w-[33ch]">
            Perkirakan kebutuhan material atap dengan lebih jelas, akurat, dan yakin lewat kalkulator interaktif kami.
          </p>
        </div>
        <div data-hero="" className="hero-actions flex flex-wrap gap-3">
          <a {...calculatorLink} className="btn btn-sun">
            <CalculatorIcon size="1.25rem" /> Mulai hitung
          </a>
          <a {...linkTo('produk')} className="btn bg-night/75 text-white hover:bg-white hover:text-navy">
            Lihat produk
          </a>
        </div>
        <div className="hero-picker lg:w-max lg:max-w-full">
          <RoofPicker />
        </div>
      </div>
    </section>
  );
}
