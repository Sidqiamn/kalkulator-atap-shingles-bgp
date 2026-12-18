import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { createRoofUniforms, stageRoofSet } from './roofShader.js';
import { loadRoofSet } from './textures.js';

/**
 * Tampilan atap untuk satu panggung: memuat tekstur, lalu memasang shingles baris demi baris setiap kali
 * produk, warna, atau bentuk atap (`relayKey`) berganti. Saat pertama tampil atapnya langsung utuh, sama dengan gambar
 * yang digantikannya.
 */
export function useRoofLook(productId, colorId, { relayKey, invalidate, reduced = false, duration = 1.5 } = {}) {
  const uniforms = useMemo(createRoofUniforms, []);
  const [ready, setReady] = useState(false);
  const last = useRef({});

  useEffect(() => {
    let alive = true;
    let tween;
    loadRoofSet(productId, colorId)
      .then((set) => {
        if (!alive) return;
        const first = last.current.key === undefined;
        const bare = last.current.relayKey !== relayKey;
        if (!bare && last.current.key === set.key) return;
        last.current = { key: set.key, relayKey };
        stageRoofSet(uniforms, set, { bare });
        setReady(true);
        if (reduced || first) {
          uniforms.uWipe.value = 1;
          invalidate?.();
          return;
        }
        tween = gsap.to(uniforms.uWipe, { value: 1, duration, ease: 'sine.inOut', onStart: invalidate, onUpdate: invalidate });
      })
      .catch(() => {}); // tanpa tekstur, atap tetap tampil sebagai membran
    return () => {
      alive = false;
      tween?.kill();
      if (uniforms.uMapB.value) uniforms.uWipe.value = 1;
    };
  }, [productId, colorId, relayKey, uniforms, invalidate, reduced, duration]);

  return { uniforms, ready };
}
