import { useMemo, useRef } from 'react';
import { ExternalLink, MessageCircle } from 'lucide-react';
import { MOTION_OK, gsap, useGSAP } from '../../animations/gsap.js';
import { STOCK_NOTE } from '../../data/products.js';
import { NAV, SITE, whatsappLink } from '../../data/site.js';
import { linkTo } from '../../utils/scrollTo.js';
import { streetDrawing } from '../../utils/streetDrawing.js';
import { Logo } from './Logo.jsx';

/** Deretan rumah bergaya gambar arsitek. Penutupnya bergeser ke kanan selama digulir, jadi garisnya seperti sedang digambar. */
function Street() {
  const ref = useRef(null);
  const { width, height, paths } = useMemo(streetDrawing, []);
  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.fromTo('[data-cover]', { xPercent: 0 }, { xPercent: 104, ease: 'none', scrollTrigger: { trigger: ref.current, start: 'top 94%', end: 'bottom 88%', scrub: true } });
      });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} className="relative" aria-hidden="true">
      <svg
        viewBox={`0 ${-height} ${width} ${height + 1}`}
        preserveAspectRatio="xMidYMax slice"
        className="block h-[150px] w-full sm:h-[210px] lg:h-[260px]"
        fill="none"
        stroke="#c3cadb"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d={paths.join('')} vectorEffect="non-scaling-stroke" />
      </svg>
      <div data-cover="" className="absolute inset-y-0 -left-[6%] w-[112%] bg-linear-to-r from-mist/0 via-mist via-6% to-mist will-change-transform motion-reduce:hidden" />
    </div>
  );
}

export function Footer() {
  return (
    <footer>
      <div className="overflow-hidden bg-mist">
        <Street />
      </div>
      <div className="border-t-[5px] border-sun bg-navy text-white">
        <div className="wrap grid gap-x-14 gap-y-10 py-14 lg:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <Logo className="h-7 w-auto max-w-full min-[25rem]:h-8 sm:h-10" />
            <p className="mt-5 max-w-[36ch] text-sky">Atap bitumen GNET dalam empat motif. Lihat di rumah 3D, hitung kebutuhannya, lalu beli di cabang terdekat.</p>
          </div>
          <nav aria-label="Menu kaki halaman">
            <ul className="grid grid-cols-2 gap-x-6">
              {NAV.map(({ id, label }) => (
                <li key={id}>
                  <a {...linkTo(id)} className="inline-flex min-h-11 items-center text-sky transition-colors hover:text-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <p className="font-semibold">Konsultasi gratis</p>
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex min-h-11 items-center gap-2.5 text-xl font-bold underline decoration-white/30 underline-offset-4 hover:decoration-white"
            >
              <MessageCircle size="1.3125rem" aria-hidden="true" /> {SITE.whatsappLabel}
            </a>
            <p>
              <a href={SITE.productSite} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 text-sky transition-colors hover:text-white">
                gnetindonesia.com <ExternalLink size="1rem" aria-hidden="true" />
              </a>
            </p>
          </div>
        </div>
        <div className="border-t border-white/14">
          <p className="wrap py-5 text-[0.9375rem] text-sky">Hasil kalkulator adalah perkiraan. Ukur ulang di lapangan sebelum memesan. {STOCK_NOTE}</p>
        </div>
      </div>
    </footer>
  );
}
