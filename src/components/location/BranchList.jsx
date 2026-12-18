import { useEffect, useState } from 'react';
import { loadBranchesFromExcel } from '../../map/lib/branches.js';
import { fileUrl } from '../../utils/host.js';

/** Pengganti peta bila peramban tidak punya WebGL: daftar cabang dari Excel yang sama, per area. */
export function BranchList() {
  const [areas, setAreas] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    loadBranchesFromExcel(fileUrl('peta/data/cabang_lokasi_koordinat.xlsx')).then(
      ({ branches }) => {
        const groups = new Map();
        for (const b of branches) groups.set(b.area, [...(groups.get(b.area) ?? []), b]);
        setAreas([...groups]);
      },
      () => setError(true),
    );
  }, []);
  return (
    <div className="h-full overflow-y-auto bg-mist p-6 sm:p-10">
      {error && <p className="text-steel">Daftar cabang belum bisa dimuat. Muat ulang halaman untuk mencoba lagi.</p>}
      {areas?.map(([area, branches]) => (
        <section key={area} className="mb-7">
          <h3 className="font-bold text-navy">{area}</h3>
          <ul className="mt-2 grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {branches.map((b) => (
              <li key={b.id}>
                <a
                  className="inline-flex min-h-11 items-center underline decoration-line underline-offset-4 hover:decoration-navy"
                  href={`https://www.google.com/maps/search/?api=1&query=${b.lat},${b.lon}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {b.name}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
