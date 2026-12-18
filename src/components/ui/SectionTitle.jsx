import { useRef } from 'react';
import { useLineReveal } from '../../animations/useLineReveal.js';

/** Judul bagian. Barisnya naik dari balik garis saat pertama kali terlihat. */
export function SectionTitle({ title, children, dark = false, className = '', as: Tag = 'h2' }) {
  const ref = useRef(null);
  useLineReveal(ref);
  return (
    <div className={className}>
      <Tag ref={ref} className={`max-w-[18ch] text-title font-bold lg:max-w-none ${dark ? 'text-white' : 'text-navy'}`}>
        {title}
      </Tag>
      {children && <p className={`mt-5 max-w-[56ch] text-lead ${dark ? 'text-sky' : 'text-steel'}`}>{children}</p>}
    </div>
  );
}
