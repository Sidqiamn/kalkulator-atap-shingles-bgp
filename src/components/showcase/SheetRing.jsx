import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from '../../animations/gsap.js';
import { PRODUCTS, colorById } from '../../data/products.js';
import { useNearViewport } from '../../hooks/useNearViewport.js';

const COUNT = PRODUCTS.length;
const picture = (productId, colorId, small) => `${import.meta.env.BASE_URL}gambar/lembar-${productId}-${colorId}${small ? '-s' : ''}.webp`;
const SIZES = '(max-width: 820px) 100vw, 62vw';
const SLOPE = 26; // geser tepi sapuan dari atas ke bawah, persen lebar gambar: miring 60 derajat seperti atap di logo
const wipe = (x) => `polygon(-${SLOPE}% 0%, ${x + SLOPE}% 0%, ${x}% 100%, -${SLOPE}% 100%)`;

/** Siapkan gambar sampai selesai dibaca, supaya pergantiannya tidak berkedip. */
const prepare = (productId, colorId) => {
  const image = new Image();
  image.sizes = SIZES;
  image.srcset = `${picture(productId, colorId, true)} 880w, ${picture(productId, colorId)} 1760w`;
  return image.decode().catch(() => {});
};

/** Satu lembaran. Warna baru disapukan di atas warna lama dari kiri ke kanan. */
function Sheet({ product, colorId, active, reduced, load }) {
  const [shown, setShown] = useState(colorId);
  const [next, setNext] = useState(null);
  const top = useRef(null);
  const color = colorById(product, colorId);

  useEffect(() => {
    if (colorId === shown) return undefined;
    let alive = true;
    prepare(product.id, colorId).then(() => {
      if (!alive) return;
      if (reduced || !active) setShown(colorId);
      else setNext(colorId);
    });
    return () => {
      alive = false;
      setNext(null);
    };
  }, [colorId, shown, product.id, reduced, active]);

  useLayoutEffect(() => {
    if (!next) return undefined;
    const run = top.current.animate([{ clipPath: wipe(-SLOPE) }, { clipPath: wipe(100) }], { duration: 850, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', fill: 'forwards' });
    run.onfinish = () => {
      setShown(next);
      setNext(null);
    };
    return () => run.cancel();
  }, [next]);

  const image = (id, extra) => (
    <img
      key={id}
      src={load ? picture(product.id, id) : undefined}
      srcSet={load ? `${picture(product.id, id, true)} 880w, ${picture(product.id, id)} 1760w` : undefined}
      sizes={SIZES}
      width="1760"
      height="800"
      decoding="async"
      draggable="false"
      {...extra}
    />
  );
  return (
    <>
      {image(shown, { alt: active ? `Selembar ${product.name} warna ${color.name}` : '' })}
      {next && image(next, { ref: top, alt: '', style: { clipPath: wipe(-SLOPE) } })}
    </>
  );
}

/**
 * Empat lembaran hasil render Blender, berdiri sejajar di lantai studio yang sama. Yang dipilih di depan, tetangganya di
 * kiri dan kanan belakang. Berputar berarti menggeser dan mengecilkan gambarnya saja, jadi tetap mulus di laptop biasa.
 */
export function SheetRing({ index, colors, onSelect, reduced }) {
  const stage = useRef(null);
  const items = useRef([]);
  const state = useRef({ rot: index });
  const drag = useRef(null);
  const tween = useRef(null);
  const load = useNearViewport(stage, '1400px');

  const place = useCallback(() => {
    items.current.forEach((item, i) => {
      if (!item) return;
      const angle = ((i - state.current.rot) * Math.PI * 2) / COUNT;
      const front = (Math.cos(angle) + 1) / 2; // 1 di depan, 0 di belakang
      const near = front ** 2.2;
      item.style.transform = `translate3d(${(Math.sin(angle) * 37).toFixed(3)}cqw, ${((near - 1) * 13.5).toFixed(3)}cqh, 0) scale(${(0.4 + 0.6 * near).toFixed(4)})`;
      item.style.opacity = Math.min(1, Math.max(0, (front - 0.08) / 0.3)).toFixed(3);
      item.style.zIndex = Math.round(front * 20);
    });
  }, []);

  const turnTo = useCallback(
    (target, duration = 0.95) => {
      tween.current?.kill();
      const to = target + Math.round((state.current.rot - target) / COUNT) * COUNT; // lewat jalan terdekat
      tween.current = gsap.to(state.current, { rot: to, duration: reduced ? 0 : duration, ease: 'power3.inOut', onUpdate: place, onComplete: place });
    },
    [place, reduced],
  );

  useLayoutEffect(place, [place]);
  useEffect(() => turnTo(index), [index, turnTo]);
  useEffect(() => () => tween.current?.kill(), []);

  // warna lain dari produk di depan disiapkan lebih dulu, jadi menggantinya terasa langsung
  const product = PRODUCTS[index];
  useEffect(() => {
    if (!load) return undefined;
    const timer = setTimeout(() => product.colors.forEach((c) => prepare(product.id, c.id)), 1200);
    return () => clearTimeout(timer);
  }, [load, product]);

  const tilt = (x, y) => {
    const front = items.current[index]?.firstElementChild;
    if (front) front.style.transform = `rotateY(${(x * 5).toFixed(2)}deg) rotateX(${(y * -3.5).toFixed(2)}deg)`;
  };

  const pointer = {
    onPointerDown: (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      tween.current?.kill();
      drag.current = { x: e.clientX, from: state.current.rot, width: e.currentTarget.clientWidth, moved: false };
      e.currentTarget.setPointerCapture(e.pointerId);
      tilt(0, 0);
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (d) {
        const dx = e.clientX - d.x;
        if (Math.abs(dx) > 4) d.moved = true;
        state.current.rot = d.from - (dx / d.width) * 2.1;
        place();
      } else if (e.pointerType === 'mouse' && !reduced) {
        const box = e.currentTarget.getBoundingClientRect();
        tilt(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1);
      }
    },
    onPointerUp: (e) => {
      const d = drag.current;
      drag.current = null;
      if (!d) return;
      let target = Math.round(state.current.rot);
      if (d.moved) target = Math.round(state.current.rot + Math.sign(state.current.rot - d.from) * 0.22);
      else {
        // ketukan pada lembaran di samping memilih lembaran itu
        const hit = items.current.findIndex((item) => item?.contains(document.elementFromPoint(e.clientX, e.clientY)));
        if (hit >= 0) target = hit;
      }
      const wrapped = ((target % COUNT) + COUNT) % COUNT;
      if (wrapped === index) turnTo(index, 0.5);
      else onSelect(wrapped);
    },
    onPointerCancel: () => {
      drag.current = null;
      turnTo(index, 0.5);
    },
    onPointerLeave: () => !drag.current && tilt(0, 0),
  };

  return (
    <div ref={stage} className="etalase cursor-grab touch-pan-y select-none active:cursor-grabbing" {...pointer}>
      {PRODUCTS.map((p, i) => (
        <div key={p.id} ref={(node) => (items.current[i] = node)} className="etalase-lembar">
          <div className="etalase-miring">
            <Sheet product={p} colorId={colors[p.id] ?? p.colors[0].id} active={i === index} reduced={reduced} load={load} />
          </div>
        </div>
      ))}
    </div>
  );
}
