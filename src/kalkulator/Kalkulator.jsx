// Kalkulator Anda: isinya App.jsx dari gnet-kalkulator-atap. Rumusnya (lib/calc.js) tidak diubah.
// Yang disesuaikan supaya bisa hidup di dalam halaman situs ditandai SITUS:
//  1. motif, bentuk, dan sudut yang dipilih di bagian lain halaman bisa diterima di sini, dengan tombol Batalkan
//  2. asisten dan bar ringkas di ponsel hanya tampil selama kalkulatornya ada di layar
//  3. Cetak / PDF hanya mencetak kalkulator, bukan seluruh halaman
//  4. Hasil tidak lagi dihitung otomatis: tombol "Hitung kebutuhan" (lalu Tokopedia, Shopee, WhatsApp, Find Us), dengan
//     status "perlu dihitung ulang" bila isian berubah sesudahnya. Alurnya sama dengan kalkulator Cat Terbaix.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PRODUCTS, DEFAULT_PRODUCT } from './config';
import { TEMPLATES } from './lib/constants';
import { makePlane, normalizePlane, bumpIdSeed, withRec, evalPlane, summarize, hasData, carryFrom } from './lib/calc';
import { buildSummary, orderText } from './lib/summary';
import { m2 } from './lib/format';
import ProjectInfo from './components/ProjectInfo';
import PlaneCard from './components/PlaneCard';
import ResultPanel from './components/ResultPanel';
import ActionFan from './components/ActionFan';
import Mascot from './components/Mascot';
import { Section } from './components/ui';
import { IconPlus, IconUndo, IconCalc } from './components/icons';
import { useRoofStore } from '../store/useRoofStore.js';
import { cetakEstimasi } from './cetak.js';
import { terimaTitipan } from './titipan.js';

const STORAGE_KEY = 'gnet-kalkulator-atap:v2';
const today = () => new Date().toLocaleDateString('sv-SE');

function freshState() {
  return { project: '', date: today(), product: DEFAULT_PRODUCT, tpl: 'satu', planes: [makePlane()] };
}

function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.planes) || !s.planes.length) return null;
    const planes = s.planes.map(normalizePlane);
    bumpIdSeed(planes);
    const product = PRODUCTS.some((p) => p.id === s.product) ? s.product : DEFAULT_PRODUCT;
    const tpl = s.tpl in TEMPLATES || s.tpl === 'custom' ? s.tpl : 'custom';
    return { project: s.project || '', date: s.date || today(), product, tpl, planes };
  } catch {
    return null;
  }
}

function saveState(s) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}

/** Isian yang memengaruhi hasil (nama bidang dan data proyek tidak): berubah = hasil perlu dihitung ulang */
const calcKey = (s) => JSON.stringify([s.product, s.planes.map(({ name, ...rest }) => rest)]);
const calmMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}

export default function Kalkulator() {
  const [state, setState] = useState(() => loadState() ?? freshState());
  const [tplUndo, setTplUndo] = useState(null);
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [toast, setToast] = useState(null);
  const [saved, setSaved] = useState(false);

  const product = PRODUCTS.find((p) => p.id === state.product) ?? PRODUCTS[0];
  const results = useMemo(() => state.planes.map(evalPlane), [state.planes]);
  const sum = useMemo(() => summarize(results, product.coverage), [results, product.coverage]);

  useEffect(() => {
    setSaved(saveState(state));
  }, [state]);

  // SITUS 4: hasil hanya dihitung saat tombol "Hitung kebutuhan" diklik
  const [calc, setCalc] = useState(null); // { key, state, product, results, sum }
  const [calcRev, setCalcRev] = useState(0);
  const [computing, setComputing] = useState(false);
  const cardRef = useRef(null);
  const timer = useRef(0);
  const latest = useRef(null);
  latest.current = { state, product, results, sum };
  useEffect(() => () => clearTimeout(timer.current), []);
  const stale = Boolean(calc) && calc.key !== calcKey(state);
  const fresh = Boolean(calc) && !stale;
  // yang ditampilkan: hasil terakhir; selagi masih sesuai, dengan nama bidang terbaru
  const view = fresh ? { product, planes: state.planes, results, sum } : calc ? { product: calc.product, planes: calc.state.planes, results: calc.results, sum: calc.sum } : null;
  const nameOf = (p) => state.planes.find((x) => x.id === p.id)?.name ?? p.name;

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), toast.action ? 6000 : 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // SITUS 1: pilihan yang dititipkan bagian lain halaman, diambil satu kali
  const titipan = useRoofStore((s) => s.titipan);
  useEffect(() => {
    if (!titipan) return;
    useRoofStore.setState({ titipan: null });
    const hasil = terimaTitipan(state, titipan);
    if (!hasil) return;
    const prev = { state, tplUndo };
    setState(hasil.state);
    if (hasil.diganti !== undefined) setTplUndo(hasil.diganti);
    setToast({
      msg: hasil.pesan,
      action: {
        label: 'Batalkan',
        fn: () => {
          setState(prev.state);
          setTplUndo(prev.tplUndo);
        },
      },
    });
  }, [titipan]); // eslint-disable-line react-hooks/exhaustive-deps

  // SITUS 2: tahu kapan kalkulator memenuhi tengah layar
  const root = useRef(null);
  const [tampil, setTampil] = useState(false);
  const [pernahTampil, setPernahTampil] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([e]) => {
        setTampil(e.isIntersecting);
        if (e.isIntersecting) setPernahTampil(true);
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);

  const setField = (k, v) => setState((s) => ({ ...s, [k]: v }));

  const updatePlane = useCallback((id, patch) => {
    setState((s) => ({
      ...s,
      planes: s.planes.map((p) => {
        if (p.id !== id) return p;
        const np = { ...p, ...patch };
        return 'mode' in patch || 'shape' in patch ? withRec(np) : np;
      }),
    }));
  }, []);

  const scrollToPlane = (id) => {
    setCollapsed((c) => {
      if (!c.has(id)) return c;
      const n = new Set(c);
      n.delete(id);
      return n;
    });
    setTimeout(() => document.getElementById(`plane-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const applyTemplate = (k) => {
    if (k === state.tpl) return;
    const snapshot = state.planes.some(hasData) ? { tpl: state.tpl, planes: state.planes } : null;
    const carry = carryFrom(state.planes.find((p) => p.mode !== 'area'));
    const planes = TEMPLATES[k].planes.map(([name, shape]) => makePlane({ ...carry, name, shape }));
    setState((s) => ({ ...s, tpl: k, planes }));
    setTplUndo(snapshot);
    setCollapsed(new Set());
  };

  const undoTemplate = () => {
    if (!tplUndo) return;
    setState((s) => ({ ...s, tpl: tplUndo.tpl, planes: tplUndo.planes }));
    setTplUndo(null);
  };

  const addPlane = () => {
    const np = makePlane(carryFrom(state.planes[state.planes.length - 1]));
    setState((s) => ({ ...s, tpl: 'custom', planes: [...s.planes, np] }));
    setTplUndo(null);
    scrollToPlane(np.id);
  };

  const duplicatePlane = (id) => {
    const idx = state.planes.findIndex((p) => p.id === id);
    const src = state.planes[idx];
    const copy = makePlane({ ...src, name: src.name ? `${src.name} (salinan)` : '' });
    setState((s) => {
      const planes = [...s.planes];
      planes.splice(idx + 1, 0, copy);
      return { ...s, tpl: 'custom', planes };
    });
    setTplUndo(null);
    scrollToPlane(copy.id);
  };

  const removePlane = (id) => {
    const idx = state.planes.findIndex((p) => p.id === id);
    const removed = state.planes[idx];
    const prevTpl = state.tpl;
    setState((s) => ({ ...s, tpl: 'custom', planes: s.planes.filter((p) => p.id !== id) }));
    setTplUndo(null);
    setToast({
      msg: `${removed.name || `Bidang ${idx + 1}`} dihapus`,
      action: {
        label: 'Batalkan',
        fn: () =>
          setState((s) => {
            const planes = [...s.planes];
            planes.splice(idx, 0, removed);
            return { ...s, tpl: prevTpl, planes };
          }),
      },
    });
  };

  /** tombol "Hitung kebutuhan": periksa isian, hitung, lalu kartu hasil berdenyut */
  const hitung = () => {
    const now = latest.current;
    if (!now.sum.count) {
      setToast({ msg: 'Tambahkan minimal satu bidang atap dulu.' });
      return;
    }
    if (!now.sum.complete) {
      const i = now.results.findIndex((r) => r.status !== 'ok');
      const p = now.state.planes[i];
      const r = now.results[i];
      const name = p.name || `Bidang ${i + 1}`;
      setToast({ msg: r.status === 'error' ? `Periksa isian ${name}.` : r.need === 'waste' ? `Isi waste ${name} dulu.` : `Lengkapi ukuran ${name} dulu.` });
      scrollToPlane(p.id);
      setTimeout(() => {
        const card = document.getElementById(`plane-${p.id}`);
        const field = card?.querySelector('input[aria-invalid="true"]') ?? [...(card?.querySelectorAll('input[inputmode="decimal"]') ?? [])].find((x) => !x.value.trim());
        field?.focus({ preventScroll: true });
      }, 500);
      return;
    }
    const commit = () => {
      const s = latest.current;
      setComputing(false);
      if (!s.sum.complete) return;
      setCalc({ key: calcKey(s.state), state: s.state, product: s.product, results: s.results, sum: s.sum });
      setCalcRev((n) => n + 1);
      // kartu berdenyut; memakai properti `scale` supaya tidak bentrok dengan transform efek miring
      const card = cardRef.current;
      if (card?.animate && !calmMotion()) card.animate([{ scale: '1' }, { scale: '1.035', offset: 0.3 }, { scale: '1' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
    clearTimeout(timer.current);
    if (calmMotion()) {
      commit();
      return;
    }
    // jeda singkat "Menghitung..." supaya perubahan hasil terasa
    setComputing(true);
    timer.current = setTimeout(commit, 480);
  };

  /** Salin dan cetak memakai hasil yang sudah dihitung dan masih sesuai isian */
  const ensureFresh = () => {
    if (!calc) {
      setToast({ msg: 'Klik "Hitung kebutuhan" terlebih dulu.', action: { label: 'Hitung sekarang', fn: hitung } });
      return false;
    }
    if (stale) {
      setToast({ msg: 'Isian berubah. Hitung ulang supaya hasilnya sesuai.', action: { label: 'Hitung ulang', fn: hitung } });
      return false;
    }
    return true;
  };

  const toggleCollapse = (id) =>
    setCollapsed((c) => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const resetAll = () => {
    const prev = state;
    const prevCalc = calc;
    clearTimeout(timer.current);
    setComputing(false);
    setState(freshState());
    setCalc(null);
    setTplUndo(null);
    setCollapsed(new Set());
    setToast({
      msg: 'Estimasi baru dimulai',
      action: {
        label: 'Batalkan',
        fn: () => {
          setState(prev);
          setCalc(prevCalc);
        },
      },
    });
  };

  const copySummary = async () => {
    if (!ensureFresh() || !sum.complete) return;
    const ok = await copyText(buildSummary({ state, product, planes: state.planes, results, sum }));
    setToast({ msg: ok ? 'Ringkasan disalin ke clipboard' : 'Browser membatasi fitur salin. Gunakan Cetak / PDF.' });
  };

  return (
    <div ref={root} data-lengkap={fresh && sum.complete} className="pb-28 lg:pb-12 print:pb-0">
      <header className="relative overflow-hidden bg-gradient-to-br from-navy via-navy-700 to-navy-600 text-white print:bg-none print:text-navy">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[.06] print:hidden"
          style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '40px 40px' }}
        />
        <div className="xl:pr-44 2xl:pr-0 print:pr-0">
        <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10 print:pb-4 print:pt-0">
          <div className="flex items-start justify-between gap-4">
            <p className="text-[11px] font-extrabold uppercase tracking-[.2em] text-indigo-200 print:text-slate-500">GNET • Sales &amp; Project Tool</p>
            <p className="text-3xl font-black tracking-tighter">
              gnet<span className="text-accent">.</span>
            </p>
          </div>
          <h2 className="mt-4 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">Kalkulator Kebutuhan Atap Shingles</h2>
          <p className="mt-3 max-w-2xl text-sm text-indigo-100 sm:text-base print:text-slate-600">
            Estimasi luas bidang atap dan jumlah bundle untuk presentasi klien, kontraktor, dan developer.
          </p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold print:hidden">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
              <IconCalc className="h-3.5 w-3.5" /> Hitung dengan satu klik
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 ring-1 ring-white/15">
              <span className={`h-1.5 w-1.5 rounded-full ${saved ? 'bg-emerald-300' : 'bg-slate-300'}`} />
              {saved ? 'Draft tersimpan di perangkat ini' : 'Draft tidak tersimpan'}
            </span>
          </div>
        </div>
        </div>
      </header>

      {/* ≥1280px: konten digeser 176px ke kiri supaya pojok kanan bawah bebas untuk karakter asisten */}
      <div className="xl:pr-44 2xl:pr-0 print:pr-0">
      <div className="relative mx-auto -mt-16 grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_370px] print:mt-0 print:block">
        <div className="min-w-0 space-y-6">
          <ProjectInfo
            state={state}
            setField={setField}
            onTemplate={applyTemplate}
            canUndo={!!tplUndo}
            onUndoTemplate={undoTemplate}
            planeCount={state.planes.length}
          />

          <Section id="bidang" step="02" title="Bidang Atap" subtitle="Isi ukuran setiap bidang. Waste dihitung per bidang sesuai bentuknya, lalu semua bidang dijumlahkan.">
            <div className="space-y-4">
              {state.planes.map((p, i) => (
                <PlaneCard
                  key={p.id}
                  plane={p}
                  index={i}
                  result={results[i]}
                  collapsed={collapsed.has(p.id)}
                  onToggle={() => toggleCollapse(p.id)}
                  onChange={(patch) => updatePlane(p.id, patch)}
                  onRemove={() => removePlane(p.id)}
                  onDuplicate={() => duplicatePlane(p.id)}
                />
              ))}
              {!state.planes.length && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">Belum ada bidang. Tambahkan bidang atau pilih bentuk atap di atas.</p>
              )}
            </div>
            <button
              type="button"
              onClick={addPlane}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/50 px-4 py-4 text-sm font-extrabold text-navy transition hover:border-brand-500 hover:bg-brand-50 print:hidden"
            >
              <IconPlus /> Tambah bidang atap
            </button>

            <details className="group rounded-2xl bg-slate-50 p-4 text-[13px] leading-relaxed text-slate-600 ring-1 ring-slate-100 print:hidden">
              <summary className="cursor-pointer list-none font-bold text-navy">
                <span className="mr-1 inline-block transition group-open:rotate-90">›</span> Panduan cara mengukur
              </summary>
              <ul className="mt-3 space-y-1.5 pl-1">
                <li><b>Dari Denah</b>: ukuran dari gambar tampak atas (horizontal). Luas dikoreksi dengan sudut (÷ cos sudut). Jika sudut belum diketahui, isi alas &amp; tinggi dari gambar tampak samping.</li>
                <li><b>Di Atas Atap</b>: ukuran diambil langsung di permukaan miring, jadi tidak perlu sudut.</li>
                <li><b>Luas Aktual</b>: luas permukaan atap yang sudah dihitung QS/kontraktor.</li>
                <li>Rumus bentuk: persegi = a × t • trapesium = (a + b) ÷ 2 × t • segitiga = a × t ÷ 2.</li>
                <li>Ukuran harus sudah termasuk overstek bila overstek ditutup shingles.</li>
              </ul>
            </details>

            <ActionFan
              open={Boolean(calc)}
              calcRev={calcRev}
              stale={stale}
              computing={computing}
              waText={view ? orderText({ state, product: view.product, planes: view.planes.map((p) => ({ ...p, name: nameOf(p) })), results: view.results, sum: view.sum }) : ''}
              onHitung={hitung}
              onReset={resetAll}
              onNote={(msg) => setToast({ msg })}
            />
          </Section>
        </div>

        <aside id="hasil" className="lg:sticky lg:top-6 lg:self-start print:mt-6">
          <ResultPanel
            view={view}
            live={sum}
            product={product}
            status={fresh ? 'fresh' : stale ? 'stale' : 'none'}
            calcRev={calcRev}
            computing={computing}
            cardRef={cardRef}
            nameOf={nameOf}
            onHitung={hitung}
            onCopy={copySummary}
            onPrint={() => ensureFresh() && cetakEstimasi({ state, product, results, sum })}
            onReset={resetAll}
            onJump={scrollToPlane}
          />
        </aside>
      </div>

      <footer className="mx-auto mt-10 max-w-6xl px-4 text-xs text-slate-500 sm:px-6 print:mt-4">
        GNET Atap Shingles | Kalkulator estimasi • Seluruh perhitungan dilakukan di browser perangkat Anda. Tidak mengirim data proyek ke server.
      </footer>
      </div>

      <div className={`kalkulator-apung ${tampil ? '' : 'jauh'}`}>
      {/* Bar ringkas di HP */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-navy/95 px-4 py-3 text-white backdrop-blur lg:hidden print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">Jumlah bundle</p>
            <p className={`text-2xl font-extrabold leading-tight tabular-nums ${stale ? 'opacity-55' : ''}`}>
              {view ? `${view.sum.bundles} bundle` : '—'}
              {view && <span className="ml-2 text-xs font-semibold text-indigo-200">{m2(view.sum.order)}</span>}
            </p>
          </div>
          {!fresh ? (
            <button
              type="button"
              onClick={hitung}
              disabled={computing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f9d52b] px-4 py-2.5 text-sm font-extrabold text-navy disabled:opacity-70"
            >
              <IconCalc className="h-4 w-4" />
              {computing ? 'Menghitung…' : stale ? 'Hitung ulang' : 'Hitung'}
            </button>
          ) : (
          <a
            href="#hasil"
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('hasil').scrollIntoView({ behavior: 'smooth' });
            }}
            className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-[#FFD2A6] ring-1 ring-white/15"
          >
            Rincian ↓
          </a>
          )}
        </div>
      </div>

      {pernahTampil && <Mascot sum={fresh ? sum : { ...sum, complete: false }} wait={stale ? 'stale' : !fresh && sum.complete ? 'ready' : null} product={product} />}
      </div>

      {toast && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-30 flex justify-center px-4 lg:bottom-6 print:hidden">
          <div className="flex animate-slide-up items-center gap-4 rounded-2xl bg-ink px-4 py-3 text-sm text-white shadow-2xl">
            <span>{toast.msg}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action.fn();
                  setToast(null);
                }}
                className="inline-flex items-center gap-1 font-bold text-[#FFD2A6]"
              >
                {toast.action.label === 'Batalkan' ? <IconUndo className="h-3.5 w-3.5" /> : <IconCalc className="h-3.5 w-3.5" />} {toast.action.label}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
