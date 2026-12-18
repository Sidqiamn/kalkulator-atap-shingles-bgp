import { Component, Suspense, createContext, useContext, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { siapkan } from './siapkan.js';

const Lapor = createContext(() => {});

/** Dipanggil isi panggung: `ready` menjadi true saat semua geometri dan teksturnya sudah terpasang di adegan. */
export function useSceneReady(ready) {
  const lapor = useContext(Lapor);
  useEffect(() => {
    if (ready) lapor();
  }, [ready, lapor]);
}

/** Turunkan ketajaman bila perangkat tidak sanggup mengejar gerakan yang sedang berlangsung. */
function AdaptiveResolution({ min = 0.8 }) {
  const { setDpr, viewport } = useThree();
  const slow = useRef(0);
  useFrame((_, delta) => {
    if (delta > 0.25) return; // jeda karena memang tidak ada yang digambar
    slow.current = delta > 1 / 20 ? slow.current + 1 : Math.max(0, slow.current - 0.5);
    if (slow.current > 14 && viewport.dpr > min) {
      slow.current = 0;
      setDpr(Math.max(min, viewport.dpr * 0.78));
    }
  });
  return null;
}

/** Isi panggung dirakit tanpa digambar; shader dan teksturnya disiapkan dulu, baru kanvasnya dinyatakan siap. */
function Isi({ children, onPrepared }) {
  const three = useThree();
  const latest = useRef(three);
  latest.current = three;
  const started = useRef(false);
  const done = useRef(onPrepared);
  done.current = onPrepared;
  const [lapor] = useState(() => () => {
    if (started.current) return;
    started.current = true;
    // satu bingkai kemudian, setelah semua anak selesai memasang benda-bendanya
    requestAnimationFrame(() => siapkan(latest.current).then(() => done.current()));
  });
  return (
    <Lapor.Provider value={lapor}>
      <Suspense fallback={null}>{children}</Suspense>
    </Lapor.Provider>
  );
}

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail?.();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Kanvas three.js di dalam SceneFrame: digambar hanya bila ada perubahan, dan hanya selama terlihat.
 * @param loop { visible, apply } dari SceneFrame; `apply` dipanggil setiap kali panggungnya masuk atau keluar layar
 */
export default function SceneCanvas({ children, loop, onReady, onFail, onLost, dpr = [1, 1.5], shadows = true, camera, className = '' }) {
  const prepared = useRef(false);
  const created = ({ gl, setFrameloop }) => {
    gl.debug.checkShaderErrors = false; // memeriksa hasil shader memaksa peramban menunggu kartu grafis
    loop.apply = () => setFrameloop(prepared.current && loop.visible ? 'demand' : 'never');
    gl.domElement.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      // R3F juga melepas konteks saat kanvas dibongkar; itu bukan kegagalan
      if (gl.domElement.isConnected) onLost?.();
    });
  };
  useEffect(
    () => () => {
      loop.apply = null;
    },
    [loop],
  );
  return (
    <Boundary onFail={onFail}>
      <Canvas
        className={`!absolute inset-0 ${className}`}
        frameloop="never"
        dpr={dpr}
        shadows={shadows ? { type: THREE.PCFShadowMap } : false}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: THREE.NeutralToneMapping }}
        camera={camera}
        resize={{ scroll: false }}
        onCreated={created}
      >
        <AdaptiveResolution />
        <Isi
          onPrepared={() => {
            prepared.current = true;
            loop.apply?.();
            onReady?.();
          }}
        >
          {children}
        </Isi>
      </Canvas>
    </Boundary>
  );
}
