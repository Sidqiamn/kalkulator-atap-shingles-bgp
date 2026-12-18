import { Suspense, lazy, startTransition, useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from '../../animations/gsap.js';
import { useNearViewport } from '../../hooks/useNearViewport.js';
import { useIntro } from '../../intro/state.js';

const Kalkulator = lazy(() => import('../../kalkulator/Kalkulator.jsx'));

/** Wadah untuk kalkulator Anda (src/kalkulator). Dimuat di waktu luang setelah halaman tampil, atau lebih cepat bila sudah dekat. */
export function CalculatorSection() {
  const ref = useRef(null);
  const near = useNearViewport(ref, '2000px');
  const done = useIntro((s) => s.fase === 'selesai');
  const [idle, setIdle] = useState(false);

  // setelah teks halaman pembuka selesai masuk; dirender sedikit demi sedikit supaya tidak terasa
  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => startTransition(() => setIdle(true)), 1300);
    return () => clearTimeout(timer);
  }, [done]);

  // tingginya berubah setiap kali bidang ditambah atau diciutkan; pemicu animasi di bawahnya perlu menyesuaikan
  useEffect(() => {
    let height = 0;
    let timer;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.height;
      if (Math.abs(next - height) < 2) return;
      height = next;
      clearTimeout(timer);
      timer = setTimeout(() => ScrollTrigger.refresh(), 250);
    });
    observer.observe(ref.current);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  return (
    <section id="kalkulator" ref={ref} aria-label="Kalkulator kebutuhan atap shingles" className="kalkulator on-light">
      {near || idle ? (
        <Suspense fallback={<div className="h-[100rem]" />}>
          <Kalkulator />
        </Suspense>
      ) : (
        <div className="h-[100rem]" />
      )}
    </section>
  );
}
