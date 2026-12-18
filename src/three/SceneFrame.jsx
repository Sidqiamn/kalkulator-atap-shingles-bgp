import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Logo } from '../components/layout/Logo.jsx';
import { antre } from '../utils/antrean.js';
import { hasWebGL } from '../utils/webgl.js';

const SceneCanvas = lazy(() => import('./SceneCanvas.jsx'));

/**
 * Bingkai untuk satu panggung 3D. Tidak menyentuh three.js sama sekali: pustaka, kanvas, dan teksturnya disiapkan
 * lewat antrean di waktu luang, lalu tetap terpasang supaya menggulir bolak-balik tidak memuat ulang apa pun.
 * @param urutan giliran di antrean; bagian yang sudah dekat layar otomatis didahulukan
 * @param poster gambar yang tampil sampai kanvasnya siap, persis sama dengan bingkai pertamanya
 * @param fallback pengganti bila WebGL tidak ada atau gagal
 */
export function SceneFrame({ children, fallback = null, poster = null, className = '', urutan = 5, loader = true, onReady, ...options }) {
  const host = useRef(null);
  const selesai = useRef(() => {});
  const loop = useRef({ visible: false, apply: null }); // dibaca SceneCanvas; tanpa state React supaya masuk dan keluar layar tidak merender apa pun
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(() => !hasWebGL());
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    if (failed || !host.current) return undefined;
    const tugas = antre(
      () =>
        new Promise((done) => {
          selesai.current = done;
          setMounted(true);
        }),
      urutan,
    );
    const near = new IntersectionObserver(([e]) => e.isIntersecting && tugas.dahulukan(), { rootMargin: '150% 0px' });
    const inView = new IntersectionObserver(
      ([e]) => {
        loop.current.visible = e.isIntersecting;
        loop.current.apply?.();
      },
      { rootMargin: '80px' },
    );
    near.observe(host.current);
    inView.observe(host.current);
    return () => {
      tugas.batal();
      selesai.current();
      near.disconnect();
      inView.disconnect();
    };
  }, [failed, urutan]);

  return (
    <div ref={host} className={`relative ${className}`}>
      {failed && fallback}
      {!failed && poster && <div className={`absolute inset-0 transition-opacity delay-150 duration-500 ${ready ? 'opacity-0' : ''}`}>{poster}</div>}
      {loader && !failed && !poster && (
        <span className={`stage-wait absolute inset-0 grid place-items-center transition-opacity duration-500 ${ready ? 'siap opacity-0' : ''}`} aria-hidden="true">
          <Logo mark className="h-12 w-auto text-current opacity-60" />
        </span>
      )}
      {mounted && !failed && (
        <Suspense fallback={null}>
          <SceneCanvas
            key={generation}
            loop={loop.current}
            onReady={() => {
              setReady(true);
              onReady?.();
              selesai.current();
            }}
            onFail={() => {
              setFailed(true);
              selesai.current();
            }}
            onLost={() => (generation < 2 ? setGeneration(generation + 1) : setFailed(true))} // konteks grafis diambil alih: coba lagi dua kali
            className={`transition-opacity duration-500 ${ready ? 'opacity-100' : 'opacity-0'}`}
            {...options}
          >
            {children}
          </SceneCanvas>
        </Suspense>
      )}
    </div>
  );
}
