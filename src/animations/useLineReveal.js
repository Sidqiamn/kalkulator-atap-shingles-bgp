import { MOTION_OK, ScrollTrigger, SplitText, gsap, useGSAP } from './gsap.js';

/**
 * Teks muncul per baris dari balik topengnya, sekali saja, saat masuk layar. Pembagian barisnya baru dikerjakan saat
 * itu juga, jadi judul di bawah tidak ikut dihitung waktu halaman dibuka.
 */
export function useLineReveal(ref) {
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        let split;
        gsap.set(ref.current, { autoAlpha: 0 });
        const trigger = ScrollTrigger.create({
          trigger: ref.current,
          start: 'top 88%',
          once: true,
          onEnter: () =>
            // pembagian baris baru benar setelah hurufnya selesai dimuat
            document.fonts.ready.then(() => {
              if (!ref.current) return;
              split = SplitText.create(ref.current, { type: 'lines', mask: 'lines', linesClass: 'reveal-line' });
              gsap.set(ref.current, { autoAlpha: 1 });
              gsap.from(split.lines, {
                yPercent: 105,
                duration: 0.95,
                stagger: 0.09,
                ease: 'power4.out',
                onComplete: () => split.revert(), // kembali menjadi teks biasa, jadi ikut berubah bila layarnya berubah
              });
            }),
        });
        return () => {
          trigger.kill();
          split?.revert();
        };
      });
    },
    { scope: ref },
  );
}
