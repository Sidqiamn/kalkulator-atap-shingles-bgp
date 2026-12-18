import { useRef, useState } from 'react';
import { MessageCircle, Plus } from 'lucide-react';
import { FAQ } from '../../data/faq.js';
import { SITE, whatsappLink } from '../../data/site.js';
import { SectionTitle } from '../ui/SectionTitle.jsx';

export function Faq() {
  const [open, setOpen] = useState(0);
  const ref = useRef(null);
  return (
    <section id="faq" ref={ref} className="on-light bg-mist py-20 lg:py-28">
      <div className="wrap grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.5fr]">
        <div className="self-start lg:sticky lg:top-28">
          <SectionTitle title="Yang sering ditanyakan.">Belum terjawab? Tanyakan langsung lewat WhatsApp, konsultasinya gratis.</SectionTitle>
          <a href={whatsappLink('Halo, saya ingin bertanya tentang atap shingles.')} target="_blank" rel="noreferrer" className="btn btn-navy mt-7">
            <MessageCircle size="1.1875rem" /> WhatsApp {SITE.whatsappLabel}
          </a>
        </div>
        <ul className="border-t border-line">
          {FAQ.map((item, i) => {
            const on = open === i;
            return (
              <li key={item.q} className="border-b border-line">
                <h3>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`faq-${i}`}
                    onClick={() => setOpen(on ? null : i)}
                    className="flex w-full items-center gap-6 py-5 text-left text-lg font-semibold text-navy"
                  >
                    <span className="flex-1 text-pretty">{item.q}</span>
                    <Plus size="1.5rem" className={`shrink-0 text-royal transition-transform duration-300 ease-roof ${on ? 'rotate-45' : ''}`} aria-hidden="true" />
                  </button>
                </h3>
                <div id={`faq-${i}`} className={`grid transition-[grid-template-rows] duration-400 ease-roof ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`} inert={!on}>
                  <p className="overflow-hidden text-steel">
                    <span className="block max-w-[66ch] pb-6">{item.a}</span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
