import { useRef, useState } from 'react';
import { CloudRain, Droplets, Feather, TriangleRight, VolumeX, Wrench } from 'lucide-react';
import { MOTION_OK, ScrollTrigger, gsap, useGSAP } from '../../animations/gsap.js';
import { BENEFITS, LAYERS, SEAL_STRIP } from '../../data/benefits.js';
import { useReducedMotion } from '../../hooks/useMediaQuery.js';
import { SectionTitle } from '../ui/SectionTitle.jsx';
import { LayerStack } from './LayerStack.jsx';

const ICONS = { light: Feather, storm: CloudRain, water: Droplets, install: Wrench, quiet: VolumeX, slope: TriangleRight };
const STOPS = [LAYERS[0], SEAL_STRIP, ...LAYERS.slice(1)];

/** Lembaran terbuka lapis demi lapis selama digulir; teksnya mengikuti lapisan yang sedang disorot. */
function LayerStory() {
  const story = useRef(null);
  const stack = useRef(null);
  const [active, setActive] = useState(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add(MOTION_OK, () => {
        const trigger = ScrollTrigger.create({
          trigger: story.current,
          start: 'top top',
          end: 'bottom bottom',
          onUpdate: ({ progress: p }) => {
            stack.current.style.setProperty(
              '--buka',
              gsap
                .parseEase('power2.inOut')(gsap.utils.clamp(0, 1, p / 0.24))
                .toFixed(4),
            );
            const i = Math.floor((p - 0.17) / (0.83 / STOPS.length));
            setActive(p < 0.17 ? null : STOPS[Math.min(i, STOPS.length - 1)].id);
          },
        });
        return () => trigger.kill();
      });
      media.add('(prefers-reduced-motion: reduce)', () => stack.current.style.setProperty('--buka', 1));
    },
    { scope: story },
  );

  const go = (i) => {
    const box = story.current.getBoundingClientRect();
    const top = box.top + window.scrollY;
    const p = 0.17 + ((i + 0.45) * 0.83) / STOPS.length;
    if (reduced) setActive(STOPS[i].id);
    else gsap.to(window, { scrollTo: top + p * (box.height - window.innerHeight), duration: 0.7, ease: 'power2.inOut' });
  };

  return (
    <div ref={story} className={`relative ${reduced ? '' : 'h-[330svh]'}`}>
      <div className={`${reduced ? '' : 'sticky top-0 h-svh'} overflow-hidden`}>
        <div className="wrap grid h-full gap-x-10 pt-[92px] pb-8 max-lg:grid-rows-[auto_minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.3fr)] lg:items-center lg:pt-[72px] pendek:pb-5">
          <div className="lg:order-1 pendek:[--text-title:2.7rem]">
            <SectionTitle title="Satu lembar, lima lapisan.">Tipis di tangan, tetapi setiap lapisan punya tugas sendiri.</SectionTitle>
            <ol className="mt-8 hidden lg:block pendek:mt-5">
              {STOPS.map((s, i) => (
                <li key={s.id} className="border-t border-line last:border-b">
                  <button type="button" onClick={() => go(i)} aria-expanded={active === s.id} className="block w-full py-3 text-left pendek:py-2">
                    <span className={`block font-semibold transition-colors duration-300 ${active === s.id ? 'text-navy' : 'text-steel'}`}>{s.name}</span>
                    <span
                      className={`grid transition-[grid-template-rows,opacity] duration-400 ease-roof ${active === s.id ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                    >
                      <span className="overflow-hidden text-steel">
                        <span className="block max-w-[48ch] pt-1">{s.text}</span>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <div className="relative min-h-[260px] lg:order-2 lg:h-[min(80svh,720px)]">
            <LayerStack ref={stack} active={active} />
          </div>
          <div className="min-h-[112px] lg:hidden" aria-live="polite">
            {STOPS.filter((s) => s.id === (active ?? STOPS[0].id)).map((s) => (
              <div key={s.id} className={active ? '' : 'opacity-0'}>
                <p className="text-xl font-bold text-navy">{s.name}</p>
                <p className="mt-1.5 text-steel">{s.text}</p>
              </div>
            ))}
            <div className="mt-4 flex gap-1.5" aria-hidden="true">
              {STOPS.map((s) => (
                <span key={s.id} className={`h-1.5 flex-1 rounded-full transition-colors ${active === s.id ? 'bg-royal' : 'bg-line'}`} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Benefits() {
  return (
    <section id="keunggulan" className="on-light bg-white">
      <LayerStory />
      <div className="wrap pt-8 pb-20 lg:pt-12 lg:pb-28">
        <h3 className="max-w-[22ch] text-[clamp(1.6rem,1.2rem+1.5vw,2.4rem)] leading-tight font-bold tracking-tight text-navy">Ringan di rangka, tenang saat hujan.</h3>
        <ul className="mt-10 grid gap-x-16 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => {
            const Icon = ICONS[b.id];
            return (
              <li key={b.id} className="flex gap-5">
                <Icon size="1.875rem" strokeWidth={1.75} className="mt-0.5 shrink-0 text-royal" aria-hidden="true" />
                <div>
                  <h4 className="text-lg leading-snug font-bold text-navy">{b.title}</h4>
                  <p className="mt-1.5 text-steel">{b.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
