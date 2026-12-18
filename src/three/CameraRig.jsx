import { useEffect, useImperativeHandle, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const RAD = Math.PI / 180;

/**
 * Kamera mengelilingi bangunan. Seret untuk memutar, cubit atau tombol untuk memperbesar.
 * Roda mouse dan usapan vertikal sengaja dibiarkan menggulir halaman.
 */
export function CameraRig({ ref, bounds, view, limits = { zoom: [0.7, 2.6], tilt: [3, 80] }, label, fit = 1, shift = null }) {
  const { camera, gl, invalidate } = useThree();
  const state = useMemo(
    () => ({
      now: { yaw: view.yaw, tilt: view.tilt, zoom: 1, half: [...bounds.half], target: new THREE.Vector3(...bounds.center) },
      goal: { yaw: view.yaw, tilt: view.tilt, zoom: 1 },
    }),
    [],
  ); // eslint-disable-line react-hooks/exhaustive-deps

  const [minZoom, maxZoom] = limits.zoom;
  const [minTilt, maxTilt] = limits.tilt;

  const go = (next) => {
    Object.assign(state.goal, next);
    state.goal.tilt = clamp(state.goal.tilt, minTilt, maxTilt);
    state.goal.zoom = clamp(state.goal.zoom, minZoom, maxZoom);
    invalidate();
  };

  useImperativeHandle(ref, () => ({
    reset: () => go({ yaw: nearestTurn(state.goal.yaw, view.yaw), tilt: view.tilt, zoom: 1 }),
    zoomBy: (factor) => go({ zoom: state.goal.zoom * factor }),
  }));

  // pindah mulus saat sudut pandang dari luar berubah
  useEffect(() => {
    go({ yaw: nearestTurn(state.goal.yaw, view.yaw), tilt: view.tilt });
  }, [view.yaw, view.tilt]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(invalidate, [bounds, invalidate, fit]);

  useEffect(() => {
    const el = gl.domElement;
    el.style.touchAction = 'pan-y';
    el.style.cursor = 'grab';
    const pointers = new Map();
    let pinch = 0;
    const down = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      el.setPointerCapture(e.pointerId);
      el.style.cursor = 'grabbing';
    };
    const move = (e) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last[0];
      const dy = e.clientY - last[1];
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const gap = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) go({ zoom: state.goal.zoom * (gap / pinch) });
        pinch = gap;
        return;
      }
      go({ yaw: state.goal.yaw - dx * 0.38, tilt: e.pointerType === 'mouse' ? state.goal.tilt + dy * 0.26 : state.goal.tilt });
    };
    const up = (e) => {
      pointers.delete(e.pointerId);
      pinch = 0;
      if (!pointers.size) el.style.cursor = 'grab';
    };
    const wheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return; // Ctrl/Cmd + roda, atau cubit di trackpad
      e.preventDefault();
      go({ zoom: state.goal.zoom * Math.exp(-e.deltaY * 0.0045) });
    };
    const key = (e) => {
      const step = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key];
      if (step) go({ yaw: state.goal.yaw + step[0], tilt: state.goal.tilt + step[1] });
      else if (e.key === '+' || e.key === '=') go({ zoom: state.goal.zoom * 1.2 });
      else if (e.key === '-') go({ zoom: state.goal.zoom / 1.2 });
      else return;
      e.preventDefault();
    };
    el.tabIndex = 0;
    if (label) {
      el.setAttribute('role', 'img');
      el.setAttribute('aria-label', label);
    }
    const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, keydown: key };
    for (const [name, fn] of Object.entries(events)) el.addEventListener(name, fn);
    // Roda mouse baru didengarkan selama Ctrl atau Cmd ditekan, atau setelah panggungnya disentuh. Kalau terpasang terus,
    // peramban harus menunggu halaman setiap kali pengguna menggulir di atas rumahnya.
    const listen = () => el.addEventListener('wheel', wheel, { passive: false });
    const ignore = () => el.removeEventListener('wheel', wheel);
    const modifier = (e) => {
      if (e.key !== 'Control' && e.key !== 'Meta') return;
      if (e.type === 'keydown') listen();
      else ignore();
    };
    el.addEventListener('pointerdown', listen);
    el.addEventListener('pointerleave', ignore);
    window.addEventListener('keydown', modifier);
    window.addEventListener('keyup', modifier);
    window.addEventListener('blur', ignore);
    return () => {
      for (const [name, fn] of Object.entries(events)) el.removeEventListener(name, fn);
      el.removeEventListener('pointerdown', listen);
      el.removeEventListener('pointerleave', ignore);
      window.removeEventListener('keydown', modifier);
      window.removeEventListener('keyup', modifier);
      window.removeEventListener('blur', ignore);
      ignore();
    };
  }, [gl, label]); // eslint-disable-line react-hooks/exhaustive-deps

  useFrame(({ size }, delta) => {
    const { now, goal } = state;
    const k = 1 - Math.exp(-Math.min(delta, 0.05) * 7);
    let moving = false;
    const ease = (from, to, eps) => {
      if (Math.abs(to - from) < eps) return to;
      moving = true;
      return from + (to - from) * k;
    };
    now.yaw = ease(now.yaw, goal.yaw, 0.02);
    now.tilt = ease(now.tilt, goal.tilt, 0.02);
    now.zoom = ease(now.zoom, goal.zoom, 0.0005);
    now.half = now.half.map((v, i) => ease(v, bounds.half[i], 0.002));
    ['x', 'y', 'z'].forEach((axis, i) => {
      now.target[axis] = ease(now.target[axis], bounds.center[i], 0.001);
    });

    const yaw = now.yaw * RAD;
    const tilt = now.tilt * RAD;
    // jarak yang memuat seluruh bangunan dari arah mana pun, jadi besarnya tidak berubah-ubah saat diputar
    const tall = Math.tan((camera.fov * RAD) / 2);
    const wide = tall * (size.width / size.height);
    const reach = now.half[0];
    const across = reach / wide;
    const upright = (now.half[1] * Math.cos(tilt) + reach * Math.sin(tilt)) / tall;
    const distance = (Math.max(across, upright) * fit + reach * 0.5) / now.zoom;
    camera.position.set(
      now.target.x + Math.sin(yaw) * Math.cos(tilt) * distance,
      now.target.y + Math.sin(tilt) * distance,
      now.target.z + Math.cos(yaw) * Math.cos(tilt) * distance,
    );
    camera.position.y = Math.max(camera.position.y, 0.25);
    camera.near = distance * 0.05;
    camera.far = distance * 6;
    camera.lookAt(now.target);
    // geser gambar pada panggung lebar supaya panel di atasnya tidak menutupi rumah; [x, y] dalam pecahan layar
    if (shift && size.width > size.height) camera.setViewOffset(size.width, size.height, size.width * shift[0], size.height * shift[1], size.width, size.height);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(); // label HTML dihitung pada bingkai yang sama
    if (moving) invalidate();
  }, -1);

  return null;
}

/** Putaran terdekat supaya kamera tidak berputar jauh saat kembali. */
function nearestTurn(from, to) {
  return to + Math.round((from - to) / 360) * 360;
}
