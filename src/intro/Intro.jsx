import { useEffect, useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useMediaQuery.js';
import { DOT, LEGS, LOGO, NAME, PREFIX, RIDGE, ROOF, TILES, toPoints } from './logoParts.js';
import { createRoofLight } from './roofLight.js';
import { useIntro } from './state.js';
import { buildQuiet, buildTimeline, measure } from './timeline.js';
import './intro.css';

const TAGLINE = 'ELEVATE YOUR ROOFING EXPERIENCE';
// sedikit beda emas di tiap lembar, seperti butiran pada shingles sungguhan
const GOLDS = ['#f5c928', '#eabd1f', '#fbd544', '#e2b41a', '#f8cf37'];
// gigi segi enam di tepi bawah latar cadangan, dilebihkan ke kiri dan kanan untuk layar yang sangat lebar
const TEETH = Array.from({ length: 15 }, (_, i) => `M${(i - 6) * 346.4} 0l57.7 100h115.5l57.7-100z`).join('');
const html = document.documentElement;
// saat pengembangan: window.__introTahan = true menahan animasinya supaya bisa diperiksa bingkai demi bingkai lewat window.__intro
const held = () => import.meta.env.DEV && window.__introTahan;

/** Tunggu gambar pembuka halaman selesai dibaca, paling lama `limit` milidetik. */
const poster = (limit) => {
  const image = document.querySelector('.hero-poster');
  return Promise.race([image?.decode?.().catch(() => {}) ?? Promise.resolve(), new Promise((done) => setTimeout(done, limit))]);
};

/**
 * Animasi pembuka. Diputar setiap kali website dibuka (diputuskan di index.html), bisa dilewati kapan saja, dan
 * dilepas dari halaman begitu selesai.
 */
export function Intro() {
  const fase = useIntro((s) => s.fase);
  return fase === 'selesai' ? null : <Opening />;
}

function Opening() {
  const root = useRef(null);
  const skip = useRef(() => {});
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const host = root.current;
    const one = (name) => host.querySelector(`[data-i="${name}"]`);
    const all = (name) => [...host.querySelectorAll(`[data-i="${name}"]`)];
    const names = [
      'stage',
      'camera',
      'left',
      'right',
      'eave',
      'axis',
      'ridge',
      'legsClip',
      'mask',
      'name',
      'maskFront',
      'prefix',
      'dot',
      'sheen',
      'glow',
      'tagline',
      'ruler',
      'rule',
      'glint',
      'canvas',
      'plain',
    ];
    const el = { root: host, ...Object.fromEntries(names.map((n) => [n, one(n)])), tiles: all('tile'), letters: all('letter') };

    let tl;
    let light;
    let alive = true;
    let skipping = false;

    const open = () => {
      html.classList.add('intro-buka'); // penutup awal dari index.html dilepas, halaman di baliknya mulai terlihat
      useIntro.setState({ fase: 'buka' });
    };
    const done = () => {
      html.classList.remove('intro', 'intro-buka');
      useIntro.setState({ fase: 'selesai' });
    };
    const proceed = () => poster(1500).then(() => alive && tl.play());
    const load = () => {
      // gambar halaman belum siap: animasi berhenti sebentar di logo, bukan membuka halaman kosong
      if (held() || skipping) return;
      tl.pause();
      proceed();
    };

    const forced = /[?&]intro=on\b/.test(window.location.search);
    if (!reduced) light = createRoofLight(el.canvas, { forced });
    // tanpa WebGL, bidang biru polos yang dipakai; tata geraknya sama
    el.canvas.hidden = !light;
    el.plain.hidden = Boolean(light);
    const fit = () => {
      el.stage.setAttribute('viewBox', `0 0 ${window.innerWidth} ${window.innerHeight}`);
      light?.resize(window.innerWidth, window.innerHeight);
    };
    const build = () => {
      fit();
      const size = measure(window.innerWidth, window.innerHeight);
      host.style.setProperty('--logo', `${size.logo}px`);
      host.style.setProperty('--poros', `${size.cy}px`);
      const target = document.querySelector('[data-logo-nav]')?.getBoundingClientRect();
      const on = { load, open, done };
      tl = (reduced ? buildQuiet : buildTimeline)({ el, light, size, target, on });
      light?.draw();
      return tl;
    };
    try {
      build();
    } catch (error) {
      console.error(error);
      done(); // halaman tidak boleh tertahan oleh animasinya
      return undefined;
    }
    html.classList.add('intro-siap');

    // pengaman: empat detik tanpa kemajuan selagi halaman terlihat berarti animasinya macet, jadi halaman langsung dibuka
    let last = -1;
    let still = 0;
    const guard = setInterval(() => {
      if (document.hidden || held()) return;
      still = tl.time() === last ? still + 1 : 0;
      last = tl.time();
      if (still >= 4) done();
    }, 1000);

    // mulai setelah gambar pertama halaman selesai dan bingkainya sudah berjalan lancar, paling lama setengah detik
    const asked = performance.now();
    let before = asked;
    let smooth = 0;
    const begin = (now) => {
      if (held()) return;
      smooth = now - before < 30 ? smooth + 1 : 0;
      before = now;
      if (smooth >= 3 || now - asked > 500) tl.play();
      else raf = requestAnimationFrame(begin);
    };
    let raf = requestAnimationFrame(begin);

    // layar berubah ukuran atau diputar di tengah animasi: susun ulang dan lanjutkan dari detik yang sama
    const resize = () => {
      const at = tl.time();
      if (skipping || at >= (tl.labels.buka ?? Infinity) - 0.35) {
        fit();
        light?.draw();
        return;
      }
      tl.kill();
      build().time(at, true);
      if (!held()) tl.play();
    };

    skip.current = () => {
      const end = tl.labels.buka - 0.1;
      const at = tl.time();
      if (skipping || !(at < end)) return;
      skipping = true;
      tl.pause();
      tl.tweenTo(end, { duration: Math.min(0.5, (end - at) * 0.25), ease: 'power1.inOut', onComplete: proceed });
    };
    const key = (e) => {
      if (e.key === 'Tab') {
        // satu-satunya tombol yang bisa dituju selama animasi; halaman di baliknya belum terlihat
        e.preventDefault();
        host.querySelector('button')?.focus();
      }
      if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key) || e.target.closest?.('button')) return;
      skip.current();
    };
    const move = (e) => {
      e.preventDefault(); // halaman di baliknya jangan ikut bergulir
      skip.current();
    };
    window.addEventListener('resize', resize);
    window.addEventListener('keydown', key);
    host.addEventListener('wheel', move, { passive: false });
    host.addEventListener('touchmove', move, { passive: false });
    if (held()) window.__intro = { tl, el, light };

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearInterval(guard);
      tl.kill();
      light?.dispose();
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', key);
    };
  }, [reduced]);

  useEffect(
    () => () => {
      html.classList.remove('intro', 'intro-siap', 'intro-buka');
      // warna bilah gulir diwariskan ke seluruh halaman, jadi menggantinya ditunda sampai semuanya diam
      setTimeout(() => html.classList.remove('intro-gulung'), 1700);
    },
    [],
  );

  return (
    <div ref={root} className="intro-layar" role="dialog" aria-modal="true" aria-label="Animasi pembuka GNET Atap Shingles">
      <canvas data-i="canvas" aria-hidden="true" />
      <div data-i="plain" className="intro-polos" aria-hidden="true">
        <svg viewBox="0 0 692.8 100" preserveAspectRatio="xMidYMin slice">
          <path d={TEETH} />
        </svg>
      </div>

      <svg data-i="stage" className="intro-panggung" aria-hidden="true">
        <defs>
          <clipPath id="intro-kaki">
            <rect data-i="legsClip" x="-6" y="-51" width="130" height="0" />
          </clipPath>
          <clipPath id="intro-nama">
            <polygon data-i="mask" points="104,-125 104,45" />
          </clipPath>
          <clipPath id="intro-depan">
            <polygon data-i="maskFront" points="0,-125 0,45" />
          </clipPath>
          <clipPath id="intro-emas">
            <path d={LOGO.accents} />
          </clipPath>
          <linearGradient data-i="glow" id="intro-nyala" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="300" y2="0">
            <stop offset="0" stopColor="#fff" />
            <stop offset="0.5" stopColor="#fff" />
            <stop offset="0.74" stopColor="#fff0b8" />
            <stop offset="1" stopColor="#c8d5fb" />
          </linearGradient>
          <linearGradient id="intro-kilau">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.95" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g data-i="camera">
          <g fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke">
            <line
              data-i="axis"
              x1={ROOF.cx}
              y1={ROOF.apex[1]}
              x2={ROOF.cx}
              y2={ROOF.left[1]}
              stroke="#fff"
              strokeWidth="1"
              strokeDasharray="5 6"
              vectorEffect="non-scaling-stroke"
            />
            <line data-i="eave" x1={ROOF.left[0]} y1={ROOF.left[1]} x2={ROOF.right[0]} y2={ROOF.left[1]} stroke="#f5c928" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </g>
          {TILES.map((t) => (
            <polygon
              key={`${t.row}-${t.order}`}
              data-i="tile"
              data-row={t.row}
              data-order={t.order}
              data-hx={t.hinge[0]}
              data-hy={t.hinge[1]}
              points={toPoints(t.points)}
              fill={GOLDS[(t.row * 3 + t.order * 2) % GOLDS.length]}
            />
          ))}
          <g clipPath="url(#intro-kaki)">
            <path d={LEGS} fill="url(#intro-nyala)" />
          </g>
          <path data-i="ridge" d={RIDGE} fill="#f9d52b" />
          <line data-i="left" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <line data-i="right" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <g clipPath="url(#intro-nama)">
            <path data-i="name" d={NAME} fill="url(#intro-nyala)" />
          </g>
          <g clipPath="url(#intro-depan)">
            <path data-i="prefix" d={PREFIX} fill="url(#intro-nyala)" />
          </g>
          <path data-i="dot" d={DOT} fill="#f9d52b" />
          <g clipPath="url(#intro-emas)">
            <g data-i="sheen">
              <rect x="-60" y="-140" width="190" height="200" fill="url(#intro-kilau)" transform="skewX(30)" />
            </g>
          </g>
        </g>
      </svg>

      <div className="intro-slogan">
        <p data-i="tagline" aria-label={TAGLINE}>
          {TAGLINE.split(' ').map((word, i) => (
            <span key={word} aria-hidden="true" className="intro-kata">
              {i > 0 && ' '}
              {[...word].map((letter, k) => (
                <span key={k} data-i="letter">
                  {letter}
                </span>
              ))}
            </span>
          ))}
        </p>
        <div data-i="ruler" className="intro-garis" aria-hidden="true">
          <span data-i="rule">
            <i data-i="glint" />
          </span>
        </div>
      </div>

      <button type="button" className="intro-lewati" onClick={() => skip.current()}>
        Lewati
      </button>
    </div>
  );
}
