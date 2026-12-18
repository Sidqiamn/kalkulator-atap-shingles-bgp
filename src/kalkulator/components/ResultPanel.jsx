import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { m2, f2, fx, inputNum } from '../lib/format';
import { useTilt } from '../lib/useTilt';
import { IconCopy, IconPrinter, IconReset, IconAlert, IconCalc } from './icons';

function Row({ label, value, strong }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5">
      <span className="text-sm text-slate-600">{label}</span>
      <span className={`text-right tabular-nums ${strong ? 'font-extrabold text-navy' : 'font-bold text-ink'}`}>{value}</span>
    </div>
  );
}

const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Jumlah bundle yang "menghitung" dari 0 setiap kali dihitung (rev berubah). null = "—" */
function useCountTo(ref, to, rev) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (to == null) {
      el.textContent = '—';
      return undefined;
    }
    if (calmMotion() || to < 2) {
      el.textContent = String(to);
      return undefined;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 800);
      el.textContent = String(Math.round(to * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [ref, to, rev]);
}

/**
 * Hasil hanya berubah saat "Hitung kebutuhan" diklik.
 * @param view    hasil yang ditampilkan { product, planes, results, sum }, atau null bila belum pernah dihitung
 * @param live    ringkasan isian saat ini (untuk keterangan "lengkapi ... bidang lagi")
 * @param status  'none' | 'fresh' | 'stale'
 * @param cardRef kartu jumlah bundle (dimiringkan dan berdenyut saat dihitung)
 */
export default function ResultPanel({ view, live, product, status, calcRev, computing, cardRef, onHitung, onCopy, onPrint, onReset, onJump, nameOf }) {
  const ready = Boolean(view);
  const sum = view?.sum;
  const shown = view?.product ?? product;
  const dash = '—';
  const maxOrder = ready ? Math.max(...view.results.map((r) => r.order)) : 0;
  const boundsRef = useRef(null);
  const countRef = useRef(null);

  useCountTo(countRef, ready ? sum.bundles : null, calcRev);

  /* 3D tilt: kartu miring, diukur dari pembungkus yang tidak ikut miring */
  useTilt(cardRef, boundsRef);

  /* setelah dihitung: cahaya berjalan di tepi kartu lebih cepat selama beberapa detik */
  const [lit, setLit] = useState(false);
  useEffect(() => {
    if (!calcRev || calmMotion()) return undefined;
    setLit(true);
    const t = setTimeout(() => setLit(false), 3600);
    return () => clearTimeout(t);
  }, [calcRev]);

  let statusText;
  let dot;
  if (status === 'fresh') {
    statusText = `Hasil terbaru · ${sum.count} bidang`;
    dot = 'bg-emerald-300';
  } else if (status === 'stale') {
    statusText = 'Perlu dihitung ulang';
    dot = 'bg-accent animate-pulse';
  } else if (!live.count) {
    statusText = 'Tambahkan minimal satu bidang atap.';
    dot = 'bg-indigo-200';
  } else if (live.errorCount) {
    statusText = `${live.errorCount} bidang perlu diperiksa`;
    dot = 'bg-red-300';
  } else if (!live.complete) {
    statusText = `Lengkapi ${live.pending} bidang lagi`;
    dot = 'bg-indigo-200';
  } else {
    statusText = 'Siap dihitung';
    dot = 'bg-[#f9d52b]';
  }
  const pill =
    status === 'fresh'
      ? 'bg-emerald-400/15 text-emerald-200'
      : status === 'stale'
        ? 'bg-accent/20 text-[#FFD2A6]'
        : live.errorCount
          ? 'bg-red-400/20 text-red-100'
          : 'bg-white/10 text-indigo-100';
  const dim = status === 'stale' ? 'opacity-55 transition-opacity duration-300' : 'transition-opacity duration-300';

  return (
    <div className="space-y-4">
      <div ref={boundsRef}>
        <div ref={cardRef} data-lit={lit ? '' : undefined} className="kalk-tilt">
          <span aria-hidden="true" className="kalk-glow" />
          <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-navy via-navy-700 to-navy-600 p-6 text-white shadow-xl shadow-navy/20 print:shadow-none">
            <span aria-hidden="true" className="kalk-spot" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[.07]"
              style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '28px 28px' }}
            />
            <div className="relative">
              <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-indigo-200">Jumlah bundle yang dibeli</p>
              <div className={`kalk-depth-1 mt-2 flex items-end gap-3 ${dim}`}>
                <span key={calcRev} ref={countRef} aria-live="polite" className="animate-pop text-7xl font-extrabold leading-none tracking-tight tabular-nums" />
                <span className="pb-1.5 text-xl font-bold text-indigo-200">bundle</span>
              </div>
              <p className={`mt-3 text-sm text-indigo-100 ${dim}`}>
                {shown.name} · {f2(shown.coverage)} m²/bundle
              </p>
              <p className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${pill}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
                {statusText}
              </p>

              {status === 'none' && (
                <p className="kalk-depth-2 mt-4 flex items-start gap-2 text-[13px] leading-snug text-indigo-100/90 print:hidden">
                  <IconCalc className="mt-px h-4 w-4 shrink-0 text-[#f9d52b]" />
                  <span>
                    Isi ukuran bidang atap, lalu klik <b className="text-white">Hitung kebutuhan</b>.
                  </span>
                </p>
              )}
              {status === 'stale' && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent/15 py-2 pl-3.5 pr-2 text-[13px] leading-snug text-[#FFD2A6] print:hidden">
                  <span>Isian berubah sejak dihitung.</span>
                  <button
                    type="button"
                    onClick={onHitung}
                    disabled={computing}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl bg-accent px-3 text-[13px] font-extrabold text-white transition hover:brightness-110 disabled:opacity-60"
                  >
                    <IconCalc className="h-4 w-4" />
                    {computing ? 'Menghitung…' : 'Hitung ulang'}
                  </button>
                </div>
              )}
            </div>
          </div>
          <span aria-hidden="true" className="kalk-ring-base" />
          <span aria-hidden="true" className="kalk-ring-cursor" />
          <span aria-hidden="true" className="kalk-ring" />
        </div>
      </div>

      <div className={`rounded-3xl border border-slate-200/80 bg-white px-5 py-2 shadow-sm print:border-0 print:px-0 ${dim}`}>
        <div className="divide-y divide-slate-100">
          <Row label="Luas permukaan aktual" value={ready ? m2(sum.area) : dash} />
          <Row label={ready ? `Waste (rata-rata ${fx(sum.avgWaste)}%)` : 'Waste semua bidang'} value={ready ? `+${m2(sum.extra)}` : dash} />
          <Row label="Luas perhitungan order" value={ready ? m2(sum.order) : dash} strong />
          <Row label={ready ? `Cakupan ${sum.bundles} × ${f2(shown.coverage)} m²` : 'Cakupan bundle dibeli'} value={ready ? m2(sum.covered) : dash} />
          <Row label="Sisa cakupan teoritis*" value={ready ? m2(sum.remainder) : dash} />
        </div>
      </div>

      {ready && (
        <div className={`rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm print:border-0 print:px-0 ${dim}`}>
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Rincian per bidang</p>
          <ul className="space-y-3">
            {view.planes.map((p, i) => {
              const r = view.results[i];
              return (
                <li key={p.id}>
                  <button type="button" onClick={() => onJump(p.id)} className="group w-full text-left">
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="min-w-0 truncate font-semibold text-slate-700 group-hover:text-navy">
                        {i + 1}. {nameOf(p) || `Bidang ${i + 1}`}
                      </span>
                      <span className="shrink-0 font-extrabold tabular-nums text-navy">{m2(r.order)}</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-navy-600 transition-all" style={{ width: `${(r.order / maxOrder) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {m2(r.area)} + waste {inputNum(r.waste)}%
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 print:hidden">
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-navy transition hover:border-navy disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!ready}
        >
          <IconCopy /> Salin ringkasan
        </button>
        <button
          type="button"
          onClick={onPrint}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3 text-sm font-bold text-white transition hover:bg-navy-600 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!ready}
        >
          <IconPrinter /> Cetak / PDF
        </button>
        <button type="button" onClick={onReset} className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-navy">
          <IconReset className="h-3.5 w-3.5" /> Mulai estimasi baru
        </button>
      </div>

      <div className="flex gap-2.5 rounded-2xl bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
        <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          <b>Estimasi awal, bukan BOQ final.</b> Belum termasuk starter, nok, jurai, underlayment, flashing, dek, fastener, dan item sistem atap lainnya. *Sisa teoritis adalah kelebihan akibat pembulatan, bukan stok utuh yang pasti bisa dipakai.
        </p>
      </div>
      <p className="px-1 text-[11px] leading-relaxed text-slate-500">
        Rumus: jumlah bundle = pembulatan ke atas [Σ (luas bidang × (1 + waste bidang ÷ 100)) ÷ cakupan per bundle].
      </p>
    </div>
  );
}
