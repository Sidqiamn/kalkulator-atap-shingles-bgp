import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, FogExp2, Object3D, PCFShadowMap, Vector3 } from 'three'
import { CONFIG } from '../config'
import { isBusy } from '../lib/motion'
import { live } from '../lib/store'
import { displayColor } from '../lib/tone'
import { daylight } from './daylight'

const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Matahari dari barat laut dengan bayangan gunung, dan kabut tipis. Kekuatan dan warnanya dihitung di daylight.js. */
export function Sky({ quality }) {
  const { scene, gl } = useThree()
  const light = useRef()
  const cfg = CONFIG.light
  const shadows = cfg.shadows && quality !== 'low'

  const { dir, sun } = daylight()
  const target = useMemo(() => new Object3D(), [])
  const axes = useMemo(() => {
    // sumbu layar cahaya, untuk mengunci peta bayangan ke kisi teksel (bayangan tidak bergetar saat kamera bergeser)
    const right = new Vector3(0, 1, 0).cross(dir).normalize()
    return { right, up: new Vector3().crossVectors(dir, right), c: new Vector3() }
  }, [dir])

  useEffect(() => {
    const haze = displayColor(CONFIG.haze.color)
    scene.background = haze // ujung kabut menyatu dengan latar, jadi tepi dunia tidak pernah terlihat
    scene.fog = new FogExp2(haze, 0.0002)
    return () => {
      scene.background = scene.fog = null
    }
  }, [scene])

  useEffect(() => {
    gl.shadowMap.enabled = shadows
    gl.shadowMap.type = PCFShadowMap
    gl.shadowMap.autoUpdate = false // hanya digambar ulang saat kamera atau relief berubah
    gl.shadowMap.needsUpdate = shadows
  }, [gl, shadows])

  const last = useRef({ key: '', c: new Vector3(1e9, 0, 0), half: 1, k: 0 })
  useFrame(() => {
    // kabut tipis kebiruan: selalu sebanding dengan jarak pandang, jadi pusat peta tetap jernih di semua zoom
    if (scene.fog) scene.fog.density = CONFIG.haze.amount / live.camDistance
    const l = light.current
    if (!l || !shadows) return
    const d = live.camDistance
    // dari ketinggian seluruh negeri bayangan gunung lebih kecil dari satu piksel: pudarkan
    l.shadow.intensity = 0.62 * (1 - smooth(1500, 3000, d))
    const half = Math.min(1900, Math.max(150, d * 0.95))
    const texel = (2 * half) / l.shadow.mapSize.x
    const { right, up, c } = axes
    c.copy(live.target)
    const u = Math.round(c.dot(right) / texel) * texel - c.dot(right)
    const v = Math.round(c.dot(up) / texel) * texel - c.dot(up)
    c.addScaledVector(right, u).addScaledVector(up, v)
    const p = last.current
    const key = `${c.x.toFixed(2)}|${c.z.toFixed(2)}|${half.toFixed(1)}|${live.k.toFixed(3)}|${live.heightsVersion}`
    if (key === p.key) return
    // selama kamera bergerak peta bayangan cukup diperbarui sesekali: ia terpasang di bumi, bukan di layar, jadi tetap pas
    const small = c.distanceTo(p.c) < half * 0.12 && Math.abs(half / p.half - 1) < 0.12 && Math.abs(live.k / p.k - 1) < 0.05
    if (small && isBusy() && l.shadow.intensity > 0.01) return
    p.key = key
    p.c.copy(c)
    p.half = half
    p.k = live.k
    target.position.copy(c)
    target.updateMatrixWorld()
    l.position.copy(c).addScaledVector(dir, half * 2)
    const s = l.shadow.camera
    s.left = s.bottom = -half
    s.right = s.top = half
    s.near = half * 0.2
    s.far = half * 4
    s.updateProjectionMatrix()
    if (l.shadow.intensity > 0.01) gl.shadowMap.needsUpdate = true
  }, -1)

  return (
    <>
      <primitive object={target} />
      <directionalLight
        ref={light}
        key={shadows ? 'bayangan' : 'polos'}
        target={target}
        position={dir.clone().multiplyScalar(1000)}
        intensity={1}
        color={new Color(...sun)}
        castShadow={shadows}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0009}
        shadow-radius={2.2}
      />
    </>
  )
}
