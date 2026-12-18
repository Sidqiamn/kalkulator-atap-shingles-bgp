import { CONFIG } from '../config'
import { gsap, reducedMotion, scene as track } from './motion'
import { live, store } from './store'

const STILL = { opacity: 0.55, scale: 1.05 }

/**
 * Peta siap tetapi belum tentu sedang dilihat: layar pemuat memudar dan di baliknya sudah ada gambar diam seluruh negeri dari jauh,
 * masih redup dan tanpa pin. Pembukaannya (playIntro) menyusul saat pengunjung berhenti di peta.
 */
export function showStill(root) {
  const $ = gsap.utils.selector(root)
  const calm = reducedMotion()
  const t = { duration: calm ? 0.2 : 0.7, ease: 'power1.inOut' }
  return gsap
    .timeline()
    .fromTo($('.kanvas'), { opacity: 0, scale: calm ? 1 : STILL.scale }, { opacity: calm ? 1 : STILL.opacity, ...t }, 0)
    .to($('.loader'), { autoAlpha: 0, ...t }, 0)
}

/**
 * Pembukaan peta: satu timeline untuk semuanya. Peta menjadi terang sambil kamera turun (Director), relief terangkat dari permukaan,
 * pin menyebar dari kantor pusat (Markers), lalu judul dan tombol masuk bergantian.
 */
export function playIntro(root) {
  const calm = reducedMotion()
  const $ = gsap.utils.selector(root)
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
  root.dataset.masuk = '' // peta.css menyembunyikan judul dan tombol sampai di sini
  live.reveal.relief = calm ? 1 : 0
  store.set({ entered: true }) // Markers mulai memunculkan pin, Terrain mulai mengalirkan citra rinci
  live.director?.intro()
  if (calm) return track(tl)

  const d = CONFIG.intro.duration
  tl.to($('.kanvas'), { opacity: 1, scale: 1, duration: d * 0.6, overwrite: 'auto', clearProps: 'transform,opacity' }, 0)
    .to(live.reveal, { relief: 1, duration: d * 0.8, ease: 'power2.inOut' }, d * 0.16)
    .from($('.mast > *'), { autoAlpha: 0, y: 22, duration: 0.9, stagger: 0.08, clearProps: 'all' }, d * 0.28)
    .from($('.mast .rule'), { scaleX: 0, transformOrigin: '0 50%', duration: 1.1, ease: 'power2.inOut' }, d * 0.3)
    .from($('.controls > *, .tools > *'), { autoAlpha: 0, y: 18, duration: 0.7, stagger: 0.07, clearProps: 'all' }, d * 0.52)
    .from($('.credit'), { autoAlpha: 0, duration: 0.8, clearProps: 'all' }, d * 0.8)
  return track(tl)
}
