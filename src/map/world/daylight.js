import { Color, DataTexture, EquirectangularReflectionMapping, FloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat, Vector3 } from 'three'
import { CONFIG } from '../config'

/** vektor satuan ke arah matahari dalam sumbu three.js (x timur, y atas, z selatan); azimut searah jarum jam dari utara */
function sunDirection(azDeg, elDeg) {
  const az = (azDeg * Math.PI) / 180
  const el = (elDeg * Math.PI) / 180
  return new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
}

// langit siang cerah: dipantulkan laut dan menerangi sisi yang membelakangi matahari
const SKY = { horizon: '#d6e7f3', haze: '#a6cbe8', zenith: '#3d7fc1', glow: '#fff0d2', below: '#12395c' }

const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

/** langit equirectangular (256 x 128, dihitung sekali); `flat` = cahaya yang diterima tanah datar darinya */
function makeSky(sunDir) {
  const W = 256
  const H = 128
  const data = new Float32Array(W * H * 4)
  const [cH, cM, cZ, cG, cB] = [SKY.horizon, SKY.haze, SKY.zenith, SKY.glow, SKY.below].map((h) => new Color(h))
  const c = new Color()
  const flat = [0, 0, 0]
  for (let y = 0; y < H; y++) {
    // three.js: v = 0 di bawah (-y), 1 di atas (+y)
    const lat = ((y + 0.5) / H - 0.5) * Math.PI
    const dy = Math.sin(lat)
    const r = Math.cos(lat)
    const t = smooth(-0.02, 0.7, dy)
    const solid = dy > 0 ? dy * r * (Math.PI / H) * ((2 * Math.PI) / W) : 0 // cos(theta) d(omega)
    for (let x = 0; x < W; x++) {
      const lon = ((x + 0.5) / W) * 2 * Math.PI
      const d = Math.max(0, Math.cos(lon - Math.PI) * r * sunDir.x + dy * sunDir.y + Math.sin(lon - Math.PI) * r * sunDir.z)
      if (dy < 0) c.copy(cH).lerp(cB, smooth(0, 0.12, -dy))
      else if (t < 0.25) c.copy(cH).lerp(cM, t / 0.25)
      else c.copy(cM).lerp(cZ, (t - 0.25) / 0.75)
      const g = dy > 0 ? Math.min(1, d ** 12) * 0.9 : 0
      const i = (y * W + x) * 4
      data[i] = c.r + cG.r * g
      data[i + 1] = c.g + cG.g * g
      data[i + 2] = c.b + cG.b * g
      data[i + 3] = 1
      for (let k = 0; k < 3; k++) flat[k] += data[i + k] * solid
    }
  }
  const tex = new DataTexture(data, W, H, RGBAFormat, FloatType)
  tex.mapping = EquirectangularReflectionMapping
  tex.colorSpace = LinearSRGBColorSpace
  tex.magFilter = tex.minFilter = LinearFilter
  tex.needsUpdate = true
  return { tex, flat, data, W, H }
}

/**
 * Cahaya langit untuk lereng ke segala arah, diringkas menjadi E(n) = a + b * n.x + c * n.y + d * n.z per warna (kuadrat terkecil pada
 * lereng 0..55 derajat). Hasilnya nyaris sama dengan membaca peta langit, tetapi tanpa satu pun pembacaan tekstur per piksel.
 */
function fitSky({ data, W, H }, env) {
  const rays = []
  for (let y = 1; y < H; y += 4) {
    const lat = ((y + 0.5) / H - 0.5) * Math.PI
    for (let x = 1; x < W; x += 4) {
      const lon = ((x + 0.5) / W) * 2 * Math.PI - Math.PI
      const i = (y * W + x) * 4
      rays.push([Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat), Math.cos(lat), data[i], data[i + 1], data[i + 2]])
    }
  }
  const dOmega = ((Math.PI * 4) / H) * ((2 * Math.PI * 4) / W)
  // persamaan normal 4 x 4 (+ 3 kolom hasil), diselesaikan dengan eliminasi Gauss
  const M = Array.from({ length: 4 }, () => new Array(7).fill(0))
  for (const tilt of [0, 10, 20, 30, 42, 55]) {
    const s = Math.sin((tilt * Math.PI) / 180)
    const cy = Math.cos((tilt * Math.PI) / 180)
    for (let a = 0; a < 8; a++) {
      const n = [1, s * Math.cos((a * Math.PI) / 4), cy, s * Math.sin((a * Math.PI) / 4)]
      const e = [0, 0, 0]
      for (const q of rays) {
        const w = n[1] * q[0] + n[2] * q[1] + n[3] * q[2]
        if (w > 0) for (let k = 0; k < 3; k++) e[k] += w * q[3] * q[4 + k]
      }
      const weight = 1 / (1 + tilt * 0.1) // dataran dan lereng landai paling sering terlihat
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) M[i][j] += weight * n[i] * n[j]
        for (let k = 0; k < 3; k++) M[i][4 + k] += weight * n[i] * e[k] * dOmega * env
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      if (j === i) continue
      const f = M[j][i] / M[i][i]
      for (let k = i; k < 7; k++) M[j][k] -= f * M[i][k]
    }
  }
  return M.map((row, i) => new Vector3(row[4] / row[i], row[5] / row[i], row[6] / row[i]))
}

let cache = null
/**
 * Cahaya siang dari barat laut, dihitung sekali. Disetel supaya tanah datar menerima cahaya tepat 1 (putih netral): warna citra satelit
 * dan palet laut tampil apa adanya, sedangkan lereng menjadi lebih terang atau gelap. Langit menyumbang (1 - sunShare), matahari
 * sisanya, termasuk imbangan warnanya (langit kebiruan -> matahari kekuningan).
 *
 * { dir: arah matahari, sun: warna x kekuatan matahari, sky: tekstur langit untuk pantulan laut, env: kekuatannya, land: lihat fitSky }
 */
export function daylight() {
  if (cache) return cache
  const cfg = CONFIG.light
  const dir = sunDirection(cfg.azimuthDeg, cfg.elevationDeg)
  const sky = makeSky(dir)
  const { flat } = sky
  const lum = flat[0] * 0.2126 + flat[1] * 0.7152 + flat[2] * 0.0722
  const env = ((1 - cfg.sunShare) * Math.PI) / lum
  const sun = flat.map((v) => Math.max(0, Math.PI - v * env) / dir.y)
  cache = { dir, sun, sky: sky.tex, env, land: fitSky(sky, env) }
  return cache
}
