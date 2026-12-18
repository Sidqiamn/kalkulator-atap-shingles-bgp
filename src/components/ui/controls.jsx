import { useId, useState } from 'react';
import { grainBackground, roofBackground } from '../../utils/roofCss.js';
import { formatNumber, parseNumber } from '../../utils/units.js';

/** Kemiringan dalam derajat: digeser atau diketik. Angka di luar batas ditahan sampai isiannya selesai. */
export function PitchField({ label, value, onChange, min, max }) {
  const id = useId();
  const shown = formatNumber(value, 1);
  const [draft, setDraft] = useState(null); // teks selama diketik, supaya "32," tidak langsung dirapikan
  const typed = draft === null ? value : parseNumber(draft);
  const wrong = !(typed >= min && typed <= max);
  const set = (next) => {
    setDraft(null);
    onChange(Math.min(max, Math.max(min, next)));
  };

  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <div className="range-dark mt-2 flex items-center gap-5">
        <input
          type="range"
          className="range block min-w-0 flex-1"
          min={min}
          max={max}
          step={1}
          value={value}
          style={{ '--fill': `${((value - min) / (max - min)) * 100}%` }}
          aria-label={`${label}, penggeser`}
          aria-valuetext={`${shown} derajat`}
          onChange={(e) => set(Number(e.target.value))}
        />
        <div
          className={`flex items-baseline rounded-field border px-3.5 focus-within:ring-3 ${wrong ? 'border-[#ff9d94] ring-[#ff9d94]/30' : 'border-white/30 ring-sun/60 focus-within:border-sun'}`}
        >
          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={draft ?? shown}
            onChange={(e) => {
              setDraft(e.target.value);
              const n = parseNumber(e.target.value);
              if (n >= min && n <= max) onChange(n);
            }}
            onFocus={(e) => e.target.select()}
            onBlur={() => setDraft(null)}
            onKeyDown={(e) => {
              if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
              e.preventDefault();
              set(value + (e.key === 'ArrowUp' ? 1 : -1));
            }}
            aria-invalid={wrong}
            aria-describedby={wrong ? `${id}-note` : undefined}
            className="figures w-[4.6ch] bg-transparent py-2.5 text-right text-lg font-semibold outline-none"
          />
          <span className="pl-1.5 text-sky">°</span>
        </div>
      </div>
      {wrong && (
        <p id={`${id}-note`} role="alert" className="mt-1.5 text-[0.9375rem] leading-snug font-medium text-[#ffb4ac]">
          Isi {min}° sampai {max}°.
        </p>
      )}
    </div>
  );
}

/** Contoh warna memakai foto butiran aslinya. */
export function ColorPicker({ product, value, onChange, dark = false, label = 'Warna', size = 'size-12' }) {
  const name = useId();
  const current = product.colors.find((c) => c.id === value) ?? product.colors[0];
  return (
    <fieldset>
      <legend className="font-semibold">
        {label}: <span className={`font-normal ${dark ? 'text-sky' : 'text-steel'}`}>{current.name}</span>
      </legend>
      <div className="mt-3 flex flex-wrap gap-3">
        {product.colors.map((c) => (
          <label key={c.id} title={c.name} className="cursor-pointer">
            <input type="radio" className="peer sr-only" name={name} checked={c.id === current.id} onChange={() => onChange(c.id)} />
            <span
              className={`relative block overflow-hidden rounded-full ring-2 ring-offset-3 transition-shadow peer-focus-visible:outline-3 peer-focus-visible:outline-offset-6 peer-focus-visible:outline-royal ${size} ${
                dark ? 'ring-transparent ring-offset-night peer-checked:ring-sun' : 'ring-transparent ring-offset-white peer-checked:ring-royal'
              }`}
            >
              <span className="absolute inset-0" style={grainBackground(product.id, c.id)} />
            </span>
            <span className="sr-only">{c.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Potongan atap terpasang dengan motif dan warna tertentu. */
export function RoofPatch({ productId, colorId, scale, className = '' }) {
  return (
    <span className={`relative block overflow-hidden ${className}`}>
      <span className="absolute inset-0 transition-transform duration-700 ease-roof group-hover:scale-105" style={roofBackground(productId, colorId, scale)} />
    </span>
  );
}

export function IconButton({ label, pressed, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      className="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15 aria-pressed:bg-sun aria-pressed:text-navy"
    >
      {children}
    </button>
  );
}
