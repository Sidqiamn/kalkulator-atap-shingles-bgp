import { gsap } from '../animations/gsap.js';

/** Tinggi navigasi yang menempel di atas, dalam piksel layar. */
const navHeight = () => document.querySelector('header')?.getBoundingClientRect().height ?? 0;

/**
 * Gulir halus ke satu bagian, lalu pindahkan fokus ke sana supaya pengguna keyboard ikut berpindah.
 * Bagian yang baru dimuat di tengah jalan bisa menggeser tujuan, jadi letaknya diperiksa lagi setelah sampai.
 */
export function scrollToSection(id, { focus = true, tries = 2 } = {}) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offset = id === 'beranda' ? 0 : navHeight() - 1;
  const away = () => target.getBoundingClientRect().top - offset;
  gsap.to(window, {
    scrollTo: { y: target, offsetY: offset, autoKill: true },
    duration: reduced ? 0 : Math.min(1.5, 0.55 + Math.abs(away()) / 5200),
    ease: 'power2.inOut',
    onComplete: () => {
      const end = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      if (tries > 0 && Math.abs(away()) > 4 && !end) {
        scrollToSection(id, { focus, tries: tries - 1 });
        return;
      }
      if (!focus) return;
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    },
  });
  try {
    window.history.replaceState(null, '', `#${id}`);
  } catch {
    // alamat tidak bisa diubah di beberapa tempat tertanam; tidak mengganggu pengguliran
  }
}

export const linkTo = (id) => ({
  href: `#${id}`,
  onClick: (event) => {
    event.preventDefault();
    scrollToSection(id);
  },
});
