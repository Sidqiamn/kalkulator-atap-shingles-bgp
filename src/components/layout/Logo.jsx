import { MARK, WORDMARK } from './wordmark.js';

/** Logo tulisan. Warna hurufnya mengikuti warna teks di sekitarnya. */
export function Logo({ className = 'h-9 w-auto', mark = false, ...rest }) {
  const shape = mark ? MARK : WORDMARK;
  return (
    <svg viewBox={shape.viewBox} className={className} role={mark ? undefined : 'img'} aria-label={mark ? undefined : 'GNET Atap Shingles'} aria-hidden={mark || undefined} {...rest}>
      {shape.prefix && <path fill="currentColor" d={shape.prefix} />}
      <path fill="currentColor" d={shape.letters} />
      <path fill="#f9d52b" d={shape.accents} />
    </svg>
  );
}
