import { useEffect, useRef, useState } from 'react';
import { Menu, MessageCircle, X } from 'lucide-react';
import { ScrollTrigger, gsap, useGSAP } from '../../animations/gsap.js';
import { NAV, SITE, whatsappLink } from '../../data/site.js';
import { useRoofStore } from '../../store/useRoofStore.js';
import { calculatorLink } from '../../utils/calculatorLink.js';
import { linkTo, scrollToSection } from '../../utils/scrollTo.js';
import { Logo } from './Logo.jsx';

// bagian halaman -> menu yang ditandai; bagian Rancang tidak punya menu sendiri
const SECTIONS = { ...Object.fromEntries(NAV.map(({ id }) => [id, id])), rancang: 'produk' };

export function Nav() {
  const bar = useRef(null);
  const sheet = useRef(null);
  const [solid, setSolid] = useState(false);
  const [active, setActive] = useState('beranda');
  const [open, setOpen] = useState(false);

  useGSAP(() => {
    // transparan di atas rumah, biru tua setelah digulir
    // batas akhirnya sengaja jauh di luar halaman: tinggi halaman bertambah saat bidang atap ditambah di kalkulator
    ScrollTrigger.create({ start: 90, end: 1e7, onToggle: (self) => setSolid(self.isActive) });
    // menu menandai bagian terakhir yang sudah melewati garis di 45% tinggi layar
    const sections = Object.keys(SECTIONS)
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    // letaknya dicatat sekali setiap kali tata letak berubah, jadi menggulir tidak mengukur apa pun
    let tops = [];
    const measure = () => {
      tops = sections.map((s) => [s.id, s.getBoundingClientRect().top + window.scrollY]).sort((a, b) => a[1] - b[1]);
    };
    const mark = () => {
      const line = window.scrollY + window.innerHeight * 0.45;
      let id = 'beranda';
      for (const [name, top] of tops) if (top <= line) id = name;
      setActive(SECTIONS[id]);
    };
    ScrollTrigger.create({
      start: 0,
      end: 1e7,
      onUpdate: mark,
      onRefresh: () => {
        measure();
        mark();
      },
    });
  });

  useEffect(() => {
    const dialog = sheet.current;
    if (open && !dialog.open) {
      dialog.showModal();
      gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(dialog, { yPercent: -100 }, { yPercent: 0, duration: 0.55, ease: 'power3.out' });
        gsap.from(dialog.querySelectorAll('[data-item]'), { y: 24, opacity: 0, stagger: 0.04, delay: 0.16, duration: 0.45 });
      });
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const go = (id) => (event) => {
    event.preventDefault();
    setOpen(false);
    setTimeout(() => scrollToSection(id), 60);
  };

  return (
    <header ref={bar} className={`fixed inset-x-0 top-0 z-40 text-white transition-colors duration-300 ${solid ? 'stripe bg-navy' : 'border-b-[5px] border-transparent'}`}>
      <div className="wrap flex h-[68px] items-center gap-6">
        <a {...linkTo('beranda')} aria-label="GNET Atap Shingles, ke atas halaman" className="shrink-0">
          <Logo data-logo-nav="" className="h-6 w-auto min-[25rem]:h-[29px] sm:h-8" />
        </a>
        <nav aria-label="Menu utama" className="ml-auto hidden xl:block">
          <ul className="flex items-center gap-1">
            {NAV.map(({ id, label }) => (
              <li key={id}>
                <a
                  {...linkTo(id)}
                  aria-current={active === id ? 'true' : undefined}
                  className="relative block rounded-full px-2.5 py-2.5 font-medium whitespace-nowrap text-white/85 2xl:px-3.5 transition-colors hover:text-white aria-[current]:bg-white/14 aria-[current]:text-white"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a {...calculatorLink} className="btn btn-sun ml-auto min-h-11 px-5 max-[559px]:hidden xl:ml-0">
          Mulai hitung
        </a>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu"
          aria-haspopup="dialog"
          className="-mr-2 grid max-[559px]:ml-auto size-12 place-items-center rounded-full hover:bg-white/12 xl:hidden"
        >
          <Menu size="1.625rem" />
        </button>
      </div>

      <dialog ref={sheet} onClose={() => setOpen(false)} aria-label="Menu" className="stripe m-0 h-dvh max-h-none w-full max-w-none bg-navy p-0 text-white backdrop:bg-night/60">
        <div className="wrap flex min-h-full flex-col pb-8">
          <div className="flex h-[68px] items-center justify-between">
            <Logo className="h-6 w-auto min-[25rem]:h-[29px] sm:h-8" />
            <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="-mr-2 grid size-12 place-items-center rounded-full hover:bg-white/12">
              <X size="1.625rem" />
            </button>
          </div>
          <ul className="mt-4 flex-1">
            {NAV.map(({ id, label }) => (
              <li key={id} data-item="" className="border-b border-white/12">
                <a href={`#${id}`} onClick={go(id)} className="flex min-h-[58px] items-center text-2xl font-semibold">
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-3 sm:grid-cols-2" data-item="">
            <a
              href="#kalkulator"
              onClick={(event) => {
                useRoofStore.getState().titipkanPilihan();
                go('kalkulator')(event);
              }}
              className="btn btn-sun"
            >
              Mulai hitung
            </a>
            <a href={whatsappLink()} target="_blank" rel="noreferrer" className="btn btn-line">
              <MessageCircle size="1.1875rem" /> WhatsApp {SITE.whatsappLabel}
            </a>
          </div>
        </div>
      </dialog>
    </header>
  );
}
