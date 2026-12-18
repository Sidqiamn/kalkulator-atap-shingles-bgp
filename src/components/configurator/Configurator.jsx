import { useId } from 'react';
import { PRODUCTS, colorById, productById } from '../../data/products.js';
import { PITCH_RANGE } from '../../data/installation.js';
import { DEFAULT_DIMS, ROOF_TYPES } from '../../data/roofTypes.js';
import { useRoofStore } from '../../store/useRoofStore.js';
import { scrollToSection } from '../../utils/scrollTo.js';
import { HouseDrawing } from '../ui/HouseDrawing.jsx';
import { SectionTitle } from '../ui/SectionTitle.jsx';
import { ColorPicker, PitchField, RoofPatch } from '../ui/controls.jsx';
import { RoofStage } from './RoofStage.jsx';

const ICON_DIMS = Object.fromEntries(ROOF_TYPES.map((t) => [t.id, { ...DEFAULT_DIMS, length: 11, pitch: t.id === 'shed' ? 16 : 34 }]));

/** Rancang atap: bentuk, kemiringan, motif, dan warna. Tombolnya membawa bentuk, sudut, dan motif itu ke kalkulator. */
export function Configurator() {
  const name = useId();
  const { productId, colorId, roofType, dims, setRoofType, setProduct, setColor, setPitch, titipkan } = useRoofStore();
  const product = productById(productId);
  const color = colorById(product, colorId);

  return (
    <section id="rancang" className="relative flex flex-col bg-night text-white lg:min-h-[max(calc(100svh-73px),780px)]">
      <div className="wrap pointer-events-none relative z-10 pt-20 pb-8 lg:pt-20">
        <SectionTitle dark title="Rancang bentuk atapnya.">
          Putar rumahnya, lalu ganti bentuk, kemiringan, dan materialnya.
        </SectionTitle>
      </div>
      <RoofStage className="h-[46svh] min-h-[320px] lg:absolute lg:inset-0 lg:h-full" fit={1.5} shift={[-0.09, 0.035]} />
      <div className="wrap pointer-events-none relative z-10 pt-9 pb-16 lg:mt-auto lg:pb-10 [&_button]:pointer-events-auto [&_fieldset]:pointer-events-auto [&_input]:pointer-events-auto [&_label]:pointer-events-auto">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end">
          <div>
            <fieldset>
              <legend className="mb-3 font-semibold">Bentuk atap</legend>
              <div className="grid grid-cols-4 gap-2.5 sm:gap-3.5 lg:max-w-[620px]">
                {ROOF_TYPES.map((t) => (
                  <label key={t.id} className="cursor-pointer">
                    <input type="radio" name={`${name}-type`} className="peer sr-only" checked={t.id === roofType} onChange={() => setRoofType(t.id)} />
                    <span className="block rounded-2xl bg-[#34437e] px-2 pt-3 pb-2.5 text-center ring-1 ring-white/16 transition-colors peer-checked:bg-white peer-checked:text-navy peer-checked:ring-3 peer-checked:ring-sun peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-sun hover:bg-[#465594] peer-checked:hover:bg-white">
                      <HouseDrawing type={t.id} dims={ICON_DIMS[t.id]} color={color.swatch} className="mx-auto h-12 w-full sm:h-16" />
                      <span className="mt-1.5 block text-[0.9375rem] leading-tight font-semibold max-sm:text-[0.8125rem]">{t.name}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <button
              type="button"
              className="btn btn-sun mt-8"
              onClick={() => {
                titipkan({ productId, roofType, pitch: dims.pitch });
                scrollToSection('kalkulator');
              }}
            >
              Hitung atap ini
            </button>
          </div>

          <div className="pointer-events-auto grid gap-6 rounded-[26px] bg-night/85 p-6">
            <fieldset>
              <legend className="font-semibold">
                Motif: <span className="font-normal text-sky">{product.shortName}</span>
              </legend>
              <div className="mt-3 grid grid-cols-4 gap-2.5">
                {PRODUCTS.map((p) => (
                  <label key={p.id} title={p.shortName} className="cursor-pointer">
                    <input type="radio" name={`${name}-product`} className="peer sr-only" checked={p.id === product.id} onChange={() => setProduct(p.id)} />
                    <span className="block overflow-hidden rounded-xl ring-2 ring-white/20 transition-shadow peer-checked:ring-3 peer-checked:ring-sun peer-focus-visible:outline-3 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-sun">
                      <RoofPatch productId={p.id} colorId={p.id === product.id ? color.id : p.colors[0].id} scale={120} className="h-14" />
                    </span>
                    <span className="sr-only">{p.shortName}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <ColorPicker dark product={product} value={color.id} onChange={setColor} size="size-10.5" />
            <PitchField label="Kemiringan" value={dims.pitch} min={PITCH_RANGE.min} max={70} onChange={setPitch} />
          </div>
        </div>
      </div>
    </section>
  );
}
