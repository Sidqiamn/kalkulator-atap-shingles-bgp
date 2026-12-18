import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { gulir } from '../utils/gulir.js';
import { useSceneReady } from './SceneCanvas.jsx';
import { buildHeroScene } from './heroScene.js';
import { useRoofLook } from './useRoofLook.js';

/**
 * Letak gambar asli (16:9) di layar, dalam piksel. Layar lebar: menutup penuh, rata kanan bawah.
 * Layar tegak: rumah menjadi pita selebar layar, langit di atas dan halaman gelap di bawahnya.
 * Aturan yang sama dipakai gambar awal di Hero.jsx (kelas hero-poster).
 */
export function heroFrame(width, height) {
  if (width / height >= 1.05) {
    const R = Math.max(width, (height * 16) / 9) * 1.07;
    return { R, band: false, x: width - R * 0.975, y: height - ((R * 9) / 16) * 0.98 };
  }
  const R = width / 0.6;
  return { R, band: true, x: -0.365 * R, y: height * 0.72 - (R * 9) / 16 };
}

const PIVOT = new THREE.Vector3(0.6, 2.6, 2.5); // titik rumah yang tetap diam saat kamera bergeser

/** Kamera ikut penunjuk sedikit. Mendekat saat digulir dikerjakan CSS di Hero.jsx, jadi menggulir tidak menggambar ulang adegan ini. */
function Camera({ reference, shared, frame: fixed }) {
  const { camera, size, gl, invalidate } = useThree();
  const state = useMemo(() => ({ x: 0, y: 0, gx: 0, gy: 0, crop: new THREE.Matrix4(), turn: new THREE.Matrix4(), spin: new THREE.Matrix4(), right: new THREE.Vector3() }), []);
  const { spin, right } = state;

  useEffect(() => {
    camera.manual = true;
    camera.matrixAutoUpdate = false;
    const host = gl.domElement.closest('section') ?? gl.domElement;
    const move = (e) => {
      if (e.pointerType !== 'mouse' || gulir.bergerak()) return;
      state.gx = (e.clientX / window.innerWidth) * 2 - 1;
      state.gy = (e.clientY / window.innerHeight) * 2 - 1;
      invalidate();
    };
    const leave = () => {
      state.gx = state.gy = 0;
      invalidate();
    };
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerleave', leave);
    return () => {
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
    };
  }, [camera, gl, invalidate, state]);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 3.2);
    state.x += (state.gx - state.x) * k;
    state.y += (state.gy - state.y) * k;
    if (Math.abs(state.gx - state.x) + Math.abs(state.gy - state.y) > 0.002) invalidate();

    const { R, x, y, band } = fixed ?? heroFrame(size.width, size.height);
    shared.uFadeEnd.value = band ? 0 : -0.2;
    const h = (R * 9) / 16;
    state.crop.set(R / size.width, 0, 0, (2 * x + R) / size.width - 1, 0, h / size.height, 0, 1 - (2 * y + h) / size.height, 0, 0, 1, 0, 0, 0, 0, 1);
    camera.projectionMatrix.multiplyMatrices(state.crop, reference.projection);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    // berputar sedikit mengelilingi rumah
    right.setFromMatrixColumn(reference.matrix, 0);
    state.turn
      .makeTranslation(PIVOT.x, PIVOT.y, PIVOT.z)
      .multiply(spin.makeRotationY(state.x * 0.042))
      .multiply(spin.makeRotationAxis(right, state.y * -0.014))
      .multiply(spin.makeTranslation(-PIVOT.x, -PIVOT.y, -PIVOT.z));
    camera.matrix.multiplyMatrices(state.turn, reference.matrix);
    camera.matrixWorldNeedsUpdate = true;
    camera.updateMatrixWorld();
  }, -1);
  return null;
}

const CALM_AFTER = 16; // detik tanpa gerakan penunjuk sebelum angin mereda

/**
 * Angin: hanya menggambar sekitar 24 kali per detik, berhenti selama halaman digulir, dan mereda sendiri bila tidak ada
 * yang menggerakkan penunjuk. Setelah reda tidak ada lagi yang digambar sampai pengguna kembali.
 */
function Breeze({ shared, active }) {
  const { gl, invalidate } = useThree();
  const load = useRef({ slow: 0, off: false });
  useEffect(() => {
    if (!active) return undefined;
    const host = gl.domElement.closest('section') ?? gl.domElement;
    let last = performance.now();
    let fade;
    let calm = false;
    const blow = (to, duration) => {
      fade?.kill();
      fade = gsap.to(shared.uWind, { value: to, duration, ease: 'sine.inOut', onUpdate: invalidate });
    };
    const wake = () => {
      last = performance.now();
      if (!calm || load.current.off) return;
      calm = false;
      blow(1, 2);
    };
    const timer = setInterval(() => {
      if (load.current.off || calm || document.hidden || gulir.bergerak()) return;
      if (performance.now() - last > CALM_AFTER * 1000) {
        calm = true;
        blow(0, 3);
      } else invalidate();
    }, 42);
    blow(1, 2.5);
    host.addEventListener('pointermove', wake, { passive: true });
    return () => {
      clearInterval(timer);
      fade?.kill();
      host.removeEventListener('pointermove', wake);
    };
  }, [active, gl, invalidate, shared]);
  useFrame((_, delta) => {
    if (!active || load.current.off) return;
    shared.uTime.value += Math.min(delta, 0.1);
    load.current.slow = delta > 0.085 && delta < 0.25 ? load.current.slow + 1 : Math.max(0, load.current.slow - 0.4);
    if (load.current.slow > 24) load.current.off = true; // perangkat keberatan
  });
  return null;
}

export function HeroStage({ productId, colorId, small, reduced, frame }) {
  const invalidate = useThree((s) => s.invalidate);
  const [scene, setScene] = useState(null);
  const { uniforms, ready } = useRoofLook(productId, colorId, { relayKey: 'hero', invalidate, reduced, duration: 1.9 });

  useEffect(() => {
    let alive = true;
    let made;
    buildHeroScene(uniforms, { small }).then(
      (s) => {
        made = s;
        if (alive) setScene(s);
        else s.dispose();
      },
      () => {},
    );
    return () => {
      alive = false;
      made?.dispose();
    };
  }, [uniforms, small]);

  useSceneReady(Boolean(scene && ready));

  if (!scene) return null;
  return (
    <>
      <Camera reference={scene.reference} shared={scene.shared} frame={frame} />
      <Breeze shared={scene.shared} active={!reduced} />
      <primitive object={scene.group} />
    </>
  );
}
