import { CONFIG } from '../config'
import { gsap, pageMoving } from './motion'
import { store } from './store'

/**
 * Menyesuaikan beban gambar dengan kemampuan perangkat.
 * 1. Sebelum peta dibuka (masih di balik gambar latar) waktu menggambar satu frame diukur langsung di kartu grafisnya, lalu
 *    ketajaman dan mutunya dipilih sekali.
 * 2. Sesudah itu hanya ketajaman yang boleh turun, dan hanya saat peta diam: tidak pernah di tengah gerakan kamera, karena
 *    mengganti ukuran kanvas atau shader di situ justru yang membuatnya tersendat.
 */
const nextFrame = () => new Promise((ok) => setTimeout(ok, document.hidden ? 100 : 0)).then(() => (document.hidden ? null : new Promise(requestAnimationFrame)))

/** animasi pembuka situs sedang membuka tirainya (mis. halaman dibuka langsung ke #lokasi) */
const curtain = () => {
  const c = document.documentElement.classList
  return c.contains('tb-loading') && c.contains('tb-ready')
}

/** tunggu halaman tenang (paling lama `maxMs`): tidak sedang digulir atau dibuka, supaya persiapan peta tidak mengganggunya */
export async function calm(maxMs = 1200) {
  const until = performance.now() + maxMs
  do await nextFrame()
  while (curtain() || (pageMoving() && performance.now() < until))
}

/** selesai begitu kartu grafis membereskan semua perintah yang sudah dikirim, tanpa menahan thread utama */
function gpuIdle(gl) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
  const until = performance.now() + 2000
  return new Promise((ok) => {
    const look = () => {
      if (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED && performance.now() < until) return setTimeout(look, 1)
      gl.deleteSync(fence)
      ok()
    }
    setTimeout(look, 1)
  })
}

/** rata-rata waktu kartu grafis menggambar satu frame (ms) */
async function timeFrames(st, n) {
  const gl = st.gl.getContext()
  await gpuIdle(gl) // sisa kiriman tekstur jangan ikut terukur
  const t0 = performance.now()
  for (let i = 0; i < n; i++) st.advance(gsap.ticker.time)
  await gpuIdle(gl)
  return (performance.now() - t0) / n
}

/** ukur lalu tentukan { dprCap, quality } untuk perangkat ini */
export async function choosePace(st) {
  const { budgetMs, minDpr } = CONFIG.pace
  // pemanasan: frame pertama dan kartu grafis yang sedang hemat daya selalu lebih lambat dari biasanya
  let ms = Math.min(await timeFrames(st, 1), await timeFrames(st, 1))
  if (ms < 60) {
    await timeFrames(st, 3)
    ms = await timeFrames(st, 4)
  }
  const dpr = st.get().viewport.dpr
  const fit = dpr * Math.sqrt(budgetMs / ms) // beban sebanding dengan jumlah piksel
  const floor = Math.min(dpr, 1)
  if (fit >= dpr) return { dprCap: dpr }
  if (fit >= floor * 0.8) return { dprCap: round(Math.max(floor, fit)) }
  return { quality: 'low', dprCap: round(Math.max(minDpr, Math.min(floor, fit * 1.15))) }
}
const round = (v) => Math.round(v * 20) / 20

let n = 0
let sum = 0
/** catat satu frame selama kamera bergerak */
export function notePace(deltaMs) {
  if (deltaMs > 250) return // tab baru dibuka lagi, bukan lambat
  n++
  sum += deltaMs
}
/** dipanggil saat peta diam: bila gerakan barusan berat, turunkan ketajaman untuk gerakan berikutnya */
export function settlePace(dpr) {
  if (n < 24) return
  const mean = sum / n
  n = sum = 0
  const { slowMs, minDpr } = CONFIG.pace
  if (mean <= slowMs || dpr <= minDpr + 0.01) return
  store.set({ dprCap: round(Math.max(minDpr, dpr * Math.max(0.75, Math.sqrt(17 / mean)))) })
}
