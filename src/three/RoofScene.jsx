import { useEffect, useMemo, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import { buildRoof } from '../roof/geometry.js';
import { CameraRig } from './CameraRig.jsx';
import { useSceneReady } from './SceneCanvas.jsx';
import { ridgeCapGeometry, roofSurfaceGeometry, toGeometry } from './geometryUtils.js';
import { ROOF_LIFT, WALL_HEIGHT, buildHouse, sceneBounds } from './houseGeometry.js';
import { createCapMaterial, createGlassMaterial, createRoofMaterial } from './roofMaterials.js';
import { useRoofLook } from './useRoofLook.js';

const VIEW = { yaw: -34, tilt: 20 };

/** Geometri dibuat ulang saat ukuran berubah; yang lama langsung dibuang dari kartu grafis. */
function useGeometries(make, deps) {
  const value = useMemo(make, deps); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => Object.values(value).forEach((g) => g?.dispose?.()), [value]);
  return value;
}

/** Ukuran berjalan mulus ke nilai baru, jadi rumahnya tumbuh dan tidak meloncat. */
function useEasedDims(type, dims, reduced) {
  const [shown, setShown] = useState(dims);
  const tween = useRef(null);
  const typeRef = useRef(type);
  useEffect(() => {
    tween.current?.kill();
    if (reduced || typeRef.current !== type) {
      typeRef.current = type;
      setShown(dims);
      return undefined;
    }
    const from = { ...dims, ...shown };
    tween.current = gsap.to(from, { ...dims, duration: 0.45, ease: 'power2.out', onUpdate: () => setShown({ ...from }) });
    return () => tween.current?.kill();
  }, [type, dims, reduced]); // eslint-disable-line react-hooks/exhaustive-deps
  return typeRef.current === type ? shown : dims;
}

function House({ roof, productId, colorId, reduced }) {
  const { invalidate, gl } = useThree();
  const group = useRef(null);
  const { uniforms, ready } = useRoofLook(productId, colorId, { relayKey: roof.type, invalidate, reduced });
  useSceneReady(ready);

  const parts = useGeometries(() => {
    const house = buildHouse(roof);
    const surface = roofSurfaceGeometry(roof, { y: WALL_HEIGHT + ROOF_LIFT });
    const all = Object.fromEntries(Object.entries(house).map(([name, data]) => [name, toGeometry(data)]));
    return { ...all, roof: surface.geometry, rise: surface.rise, caps: ridgeCapGeometry(roof, { y: WALL_HEIGHT + ROOF_LIFT, half: 0.15, exposure: 0.16 }) };
  }, [roof]);

  const materials = useMemo(
    () => ({
      roof: createRoofMaterial(uniforms),
      caps: createCapMaterial(uniforms),
      walls: new THREE.MeshStandardMaterial({ color: '#f1f2f4', roughness: 0.9, side: THREE.DoubleSide }),
      trim: new THREE.MeshStandardMaterial({ color: '#1b2033', roughness: 0.55 }),
      wood: new THREE.MeshStandardMaterial({ color: '#9a673c', roughness: 0.7 }),
      eaves: new THREE.MeshStandardMaterial({ color: '#f5f6fa', roughness: 0.8 }),
      base: new THREE.MeshStandardMaterial({ color: '#8d96ae', roughness: 0.95 }),
      shade: new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }),
      glass: createGlassMaterial(),
    }),
    [uniforms],
  );
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);

  uniforms.uRise.value = parts.rise;

  // bentuk baru turun ke atas dinding
  const last = useRef(roof.type);
  useEffect(() => {
    if (reduced || !group.current || last.current === roof.type) return undefined;
    last.current = roof.type;
    const move = () => {
      gl.shadowMap.needsUpdate = true;
      invalidate();
    };
    const tween = gsap.fromTo(group.current.position, { y: 1.1 }, { y: 0, duration: 0.8, ease: 'power3.out', onUpdate: move });
    return () => {
      tween.kill();
      if (group.current) group.current.position.y = 0;
    };
  }, [roof.type, reduced, invalidate, gl]);

  return (
    <>
      {['walls', 'trim', 'wood', 'glass', 'base'].map((name) => (
        <mesh key={name} geometry={parts[name]} material={materials[name]} receiveShadow />
      ))}
      {/* badan rumah yang sedikit menyusut, khusus untuk bayangan di tanah */}
      <mesh geometry={parts.walls} material={materials.shade} scale={[0.975, 1, 0.975]} castShadow />
      <group ref={group}>
        <mesh geometry={parts.eaves} material={materials.eaves} castShadow receiveShadow />
        <mesh geometry={parts.roof} material={materials.roof} castShadow receiveShadow />
        {parts.caps && <mesh geometry={parts.caps} material={materials.caps} castShadow receiveShadow />}
      </group>
    </>
  );
}

const FLOOR = {
  vertex: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragment: `varying vec3 vW; uniform float uRadius, uGrid; uniform vec3 uCenter;
    float lines(vec2 p, float w){ vec2 g = abs(fract(p - .5) - .5) / fwidth(p); return 1. - min(min(g.x, g.y) / w, 1.); }
    void main(){
      float r = length(vW.xz - uCenter.xz) / uRadius;
      float pool = exp(-r * r * .95);
      float grid = (lines(vW.xz, 1.) * .22 + lines(vW.xz / 5., 1.4) * .4) * uGrid * smoothstep(2.6, .5, r);
      vec3 c = mix(vec3(.24, .36, .86), vec3(.72, .8, 1.), step(.001, grid) * .6);
      gl_FragColor = vec4(c, pool * .34 + grid * .75);
      #include <colorspace_fragment>
    }`,
};

function Floor({ bounds, grid, reduced }) {
  const invalidate = useThree((s) => s.invalidate);
  const uniforms = useMemo(() => ({ uRadius: { value: 1 }, uGrid: { value: grid ? 1 : 0 }, uCenter: { value: new THREE.Vector3() } }), []); // eslint-disable-line react-hooks/exhaustive-deps
  uniforms.uRadius.value = bounds.radius;
  uniforms.uCenter.value.set(...bounds.center);
  useEffect(() => {
    const tween = gsap.to(uniforms.uGrid, { value: grid ? 1 : 0, duration: reduced ? 0 : 0.5, onUpdate: invalidate, onComplete: invalidate });
    return () => tween.kill();
  }, [grid, uniforms, invalidate, reduced]);
  const size = bounds.radius * 7;
  return (
    <group rotation-x={-Math.PI / 2} position={[bounds.center[0], 0, bounds.center[2]]}>
      <mesh position-z={-0.012} renderOrder={-2}>
        <planeGeometry args={[size, size]} />
        <shaderMaterial uniforms={uniforms} vertexShader={FLOOR.vertex} fragmentShader={FLOOR.fragment} transparent depthWrite={false} />
      </mesh>
      <mesh position-z={-0.006} receiveShadow renderOrder={-1}>
        <planeGeometry args={[size, size]} />
        <shadowMaterial color="#050a2a" opacity={0.6} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

function Lights({ bounds }) {
  const light = useRef(null);
  const r = bounds.radius;
  const [x, , z] = bounds.center;
  useEffect(() => {
    const { shadow, target } = light.current;
    target.position.set(x, 0, z);
    target.updateMatrixWorld();
    Object.assign(shadow.camera, { left: -r * 1.25, right: r * 1.25, top: r * 1.25, bottom: -r * 1.25, near: r * 0.3, far: r * 6 });
    shadow.camera.updateProjectionMatrix();
    shadow.needsUpdate = true;
  }, [r, x, z]);
  return (
    <>
      <hemisphereLight args={['#dde3ff', '#8a94cf', 2.15]} />
      <directionalLight
        ref={light}
        position={[x - r * 1.7, r * 1.9, z + r * 1.8]}
        color="#fff0d8"
        intensity={3.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={r * 0.004}
        shadow-radius={4}
      />
      <directionalLight position={[x + r * 2, r * 1.1, z - r * 1.6]} color="#7f9dff" intensity={1.1} />
    </>
  );
}

/** Isi panggung: rumah, lantai, lampu, dan kamera. */
export function RoofScene({ rigRef, type, dims, productId, colorId, grid = true, reduced = false, label, fit = 1, shift = 0 }) {
  const shown = useEasedDims(type, dims, reduced);
  const roof = useMemo(() => buildRoof(type, shown), [type, shown]);
  const finalBounds = useMemo(() => sceneBounds(buildRoof(type, dims)), [type, dims]);
  const { invalidate, gl } = useThree();
  useEffect(() => {
    gl.shadowMap.autoUpdate = false; // bayangan tidak berubah saat kamera berputar
  }, [gl]);
  useEffect(() => {
    gl.shadowMap.needsUpdate = true;
    invalidate(); // satu bingkai setiap kali isinya berubah
  });

  return (
    <>
      <CameraRig ref={rigRef} bounds={finalBounds} view={VIEW} label={label} fit={fit} shift={shift} />
      <Lights bounds={finalBounds} />
      <Floor bounds={finalBounds} grid={grid} reduced={reduced} />
      <House roof={roof} productId={productId} colorId={colorId} reduced={reduced} />
    </>
  );
}
