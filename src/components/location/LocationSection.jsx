import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { antre } from '../../utils/antrean.js';
import { hasWebGL } from '../../utils/webgl.js';
import { SectionTitle } from '../ui/SectionTitle.jsx';

// Peta buatan Anda (src/map) dipakai apa adanya; bagian ini hanya menyiapkan bingkai dan mengatur kapan ia bekerja.
const BranchList = lazy(() => import('./BranchList.jsx').then((m) => ({ default: m.BranchList })));

const photo = (name) => `${import.meta.env.BASE_URL}gambar/${name}.webp`;

let showNote = () => {};
const PetaApp = lazy(async () => {
  const [app, { live }, { locateNearest }] = await Promise.all([import('../../map/PetaApp.jsx'), import('../../map/lib/store.js'), import('../../map/lib/nearest.js')]);
  live.notify = (message) => showNote(message);
  live.locate = () => locateNearest(live.notify);
  return app;
});

/**
 * Petanya disiapkan di waktu luang setelah halaman tampil, jadi sudah jadi saat pengguna sampai di sini. Sampai petanya
 * siap, yang terlihat adalah foto dari peta yang sama.
 */
export function LocationSection() {
  const frame = useRef(null);
  const done = useRef(() => {});
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    showNote = setNote; // pesan dari peta, misalnya izin lokasi ditolak, tampil di bawah bingkai
    const inView = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: '100px' });
    inView.observe(frame.current);
    if (!hasWebGL()) return () => inView.disconnect();
    const job = antre(
      () =>
        new Promise((finish) => {
          done.current = finish;
          setMounted(true);
        }),
      4,
    );
    const near = new IntersectionObserver(([e]) => e.isIntersecting && job.dahulukan(), { rootMargin: '150% 0px' });
    near.observe(frame.current);
    return () => {
      showNote = () => {};
      job.batal();
      inView.disconnect();
      near.disconnect();
    };
  }, []);

  // beberapa bingkai pertama menyusun shader petanya; foto baru diangkat setelah itu
  const loaded = useRef(() => {
    setTimeout(() => {
      setReady(true);
      done.current();
    }, 900);
  });

  return (
    <section id="lokasi" className="on-light bg-white py-20 lg:py-28">
      <div className="wrap">
        <SectionTitle title="Lihat dan beli di cabang terdekat.">Geser untuk memutar peta, lalu ketuk pin cabangnya.</SectionTitle>
      </div>
      <div className="mt-10 sm:wrap lg:mt-14">
        <div ref={frame} className="relative h-[min(82svh,700px)] min-h-[520px] overflow-hidden bg-[#12324a] sm:rounded-stage">
          {mounted && (
            <Suspense fallback={null}>
              <PetaApp active={visible || !ready} onReady={loaded.current} />
            </Suspense>
          )}
          {hasWebGL() ? (
            <picture className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-0' : ''}`}>
              <source media="(max-aspect-ratio: 4/5)" srcSet={photo('peta-s')} />
              <img src={photo('peta')} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
            </picture>
          ) : (
            <Suspense fallback={null}>
              <BranchList />
            </Suspense>
          )}
        </div>
        <p role="status" className="wrap pt-3 text-steel empty:hidden">
          {note}
        </p>
      </div>
    </section>
  );
}
