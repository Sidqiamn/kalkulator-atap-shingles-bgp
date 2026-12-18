import { gsap } from 'gsap'

/**
 * Satu pintu untuk GSAP di modul peta.
 *
 * gsap.ticker adalah satu-satunya jam: PetaApp menggambar adegan Three.js dari detak yang sama, jadi dalam tiap frame
 * urutannya selalu animasi GSAP -> OrbitControls -> render. Tidak ada dua loop yang saling mendahului.
 */
export { gsap }

const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
/** pengguna meminta gerakan dikurangi: perpindahan kamera dan UI menjadi langsung */
export const reducedMotion = () => !!mq?.matches

// ---------------------------------------------------------------- halaman tempat peta ditanam sedang digulir?
const CRAWL = 2 // px per kejadian: sisa guliran halus yang nyaris berhenti tidak lagi menahan peta
let scrollUntil = 0
let scrollY = 0
const onScroll = () => {
  const y = window.scrollY
  if (Math.abs(y - scrollY) > CRAWL) scrollUntil = performance.now() + 140
  scrollY = y
}
/** pantau guliran halaman; mengembalikan fungsi untuk berhenti memantau */
export function watchScroll() {
  scrollY = window.scrollY
  window.addEventListener('scroll', onScroll, { passive: true })
  return () => window.removeEventListener('scroll', onScroll)
}
export const pageMoving = () => performance.now() < scrollUntil

// ---------------------------------------------------------------- kapan layar perlu digambar terus
let busyUntil = 0
/** ada yang bergerak: gambar tiap frame selama `sec` detik ke depan (selebihnya cukup laju santai untuk riak air) */
export const touch = (sec = 0.35) => {
  busyUntil = Math.max(busyUntil, gsap.ticker.time + sec)
}
export const isBusy = () => gsap.ticker.time < busyUntil

// ---------------------------------------------------------------- animasi adegan 3D, dengan jamnya sendiri
const running = new Set()
let usual = 1 / 60 // jarak antar-frame yang lazim di perangkat ini, detik

/**
 * Daftarkan animasi yang menggerakkan adegan 3D. Animasinya dijalankan advanceScene(), bukan jam GSAP umum, sehingga:
 * - ikut berhenti saat gambar dibekukan (halaman digulir, peta di luar layar) lalu meneruskan dari tempat yang sama;
 * - satu frame yang terlambat tidak membuat kamera meloncat mengejar waktu: ia melanjutkan selangkah dari posisi terakhir.
 * `delay` GSAP tidak berlaku di sini; pakai posisi di dalam timeline.
 */
export function scene(anim) {
  anim.pause()
  running.add(anim)
  return anim
}

export const isRunning = (anim) => running.has(anim)

/** hentikan dan lupakan satu animasi adegan */
export function stopScene(anim) {
  if (!anim) return
  running.delete(anim)
  anim.kill()
}

/** majukan semua animasi adegan satu frame; mengembalikan true bila ada yang bergerak */
export function advanceScene(dt) {
  const step = Math.min(dt, Math.max(1 / 30, usual * 1.5))
  usual += (Math.min(dt, 0.25) - usual) * 0.15
  if (!running.size) return false
  for (const a of [...running]) {
    if (!running.has(a)) continue // dihentikan oleh animasi lain di putaran ini
    a.totalTime(a.totalTime() + step)
    if (a.totalProgress() >= 1) stopScene(a)
  }
  touch(0.12)
  return true
}
