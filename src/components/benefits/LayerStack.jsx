import { LAYERS } from '../../data/benefits.js';

const picture = (id, small) => `${import.meta.env.BASE_URL}gambar/lapis-${id}${small ? '-s' : ''}.webp`;

/**
 * Satu lembar shingles sebagai lima gambar hasil render Blender dalam bingkai yang sama. Kameranya tanpa perspektif,
 * jadi membuka lapisan cukup dengan menggeser gambarnya: tidak ada yang digambar ulang selama digulir.
 * Seberapa jauh terbuka diatur lewat properti CSS --buka (0 tertutup, 1 terbuka) pada `ref`.
 */
export function LayerStack({ ref, active }) {
  return (
    <div className="lapisan" role="img" aria-label="Lembaran shingles terbuka menjadi lima lapisan, dari pasir berwarna di atas sampai pasir silika di bawah">
      <div ref={ref} className="lapisan-bingkai">
        {LAYERS.map((layer, i) => (
          <div
            key={layer.id}
            className="lapis"
            data-aktif={active === layer.id || (active === 'seal' && layer.id === 'granule') || undefined}
            style={{ '--urut': i - 2, zIndex: LAYERS.length - i }}
          >
            <img
              src={picture(layer.id)}
              srcSet={`${picture(layer.id, true)} 780w, ${picture(layer.id)} 1560w`}
              sizes="(max-width: 820px) 110vw, 56vw"
              width="1560"
              height="720"
              alt=""
              decoding="async"
              fetchPriority="low"
              draggable="false"
            />
            <span className={`lapis-titik ${active === 'seal' ? 'di-perekat' : ''}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
