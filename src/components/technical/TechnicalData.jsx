import { useId, useState } from 'react';
import { MATERIAL_ROWS, PRODUCTS, SPEC_ROWS, colorById, productById } from '../../data/products.js';
import { useRoofStore } from '../../store/useRoofStore.js';
import { formatNumber } from '../../utils/units.js';
import { SectionTitle } from '../ui/SectionTitle.jsx';
import { SheetDrawing } from './SheetDrawing.jsx';

export function TechnicalData() {
  const name = useId();
  const chosen = useRoofStore((s) => s.productId);
  const chosenColor = useRoofStore((s) => s.colorId);
  const [own, setOwn] = useState(null); // tab yang dibuka di sini tidak mengubah pilihan di bagian lain
  const product = productById(own ?? chosen);
  const color = colorById(product, product.id === chosen ? chosenColor : undefined);

  return (
    <section id="data-teknis" className="on-light bg-white py-20 lg:py-28">
      <div className="wrap">
        <SectionTitle title="Data teknis tiap lembar.">Luas per bundle di tabel ini sama dengan yang dipakai kalkulator.</SectionTitle>

        <fieldset className="mt-10 lg:mt-14">
          <legend className="sr-only">Pilih tipe</legend>
          <div className="-mx-5 flex gap-1 overflow-x-auto border-b border-line px-5 [scrollbar-width:none] lg:mx-0 lg:px-0">
            {PRODUCTS.map((p) => (
              <label key={p.id} className="cursor-pointer">
                <input type="radio" name={name} className="peer sr-only" checked={p.id === product.id} onChange={() => setOwn(p.id)} />
                <span className="-mb-px flex min-h-13 items-center border-b-[5px] border-transparent px-4 pt-1 text-lg font-semibold whitespace-nowrap text-steel transition-colors peer-checked:border-sun peer-checked:text-navy peer-focus-visible:outline-3 peer-focus-visible:-outline-offset-3 peer-focus-visible:outline-royal hover:text-navy">
                  {p.shortName}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-10 grid gap-x-16 gap-y-10 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <SheetDrawing product={product} color={color} />
            <p className="mt-4 max-w-[58ch] text-steel">{product.description}</p>
          </div>
          <table className="w-full self-start">
            <caption className="sr-only">Spesifikasi {product.name}</caption>
            <tbody>
              {SPEC_ROWS.map((row) => (
                <tr key={row.key} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 text-left font-normal whitespace-nowrap text-steel">
                    {row.label}
                  </th>
                  <td className="figures py-3 text-right font-semibold whitespace-nowrap">
                    {product.specs[row.key] == null ? 'Belum tersedia' : `${row.prefix ?? ''}${formatNumber(product.specs[row.key], row.digits)} ${row.unit}`}
                  </td>
                </tr>
              ))}
              {MATERIAL_ROWS.map(([label, value]) => (
                <tr key={label} className="border-b border-line">
                  <th scope="row" className="py-3 pr-4 text-left align-top font-normal whitespace-nowrap text-steel">
                    {label}
                  </th>
                  <td className="py-3 text-right font-semibold text-balance">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
