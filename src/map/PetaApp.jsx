import { useEffect, useRef } from 'react'
import { Canvas } from '@react-three/fiber'
import { NeutralToneMapping, NoToneMapping } from 'three'
import { CONFIG, worldFile } from './config'
import { loadIslands } from './lib/islands'
import { setProjection } from './lib/geo'
import { loadExcel } from './lib/actions'
import { live, store, useStore } from './lib/store'
import { advanceScene, gsap, isBusy, pageMoving, reducedMotion, touch, watchScroll } from './lib/motion'
import { runChore } from './lib/chores'
import { calm, choosePace, notePace, settlePace } from './lib/pace'
import { playIntro, showStill } from './lib/intro'
import { buttonMotion } from './lib/buttons'
import { World } from './world/World'
import { pageScrolls } from './world/Director'
import { Masthead, BranchPanel, Controls, Loader, Notice, ZoomHint, Credit } from './ui/Overlay'
import { AtlasIndex } from './ui/AtlasIndex'
import './peta.css'

// kualitas dari CONFIG.quality (?quality=high|medium|low di alamat tetap bisa memaksa, untuk pengujian)
const asked = new URLSearchParams(window.location.search).get('quality')
const wanted = CONFIG.maxDpr[asked] ? asked : CONFIG.quality
const auto = wanted === 'auto'
store.set({ quality: !auto ? wanted : window.matchMedia('(pointer: coarse)').matches ? 'low' : 'medium' })
// post-processing punya tone mapping sendiri; tanpa itu renderer yang mengerjakannya, langsung ke layar
const renderer = {
  antialias: false, // tepi pantai dan pin sudah dihaluskan di shadernya; multisampling hanya menggandakan beban relief
  powerPreference: 'high-performance',
  stencil: false,
  toneMapping: wanted === 'high' ? NoToneMapping : NeutralToneMapping,
}

/**
 * Kamera tetap (CONFIG.fixedCamera): roda mouse tidak dipakai, jadi pendengar roda dibuat pasif supaya guliran halaman di atas
 * peta tidak tersendat.
 */
function rodaPasif(elemen) {
  for (let el = elemen; el && !el.classList.contains('stage'); el = el.parentElement) {
    const asli = el.addEventListener
    el.addEventListener = function (jenis, fn, opsi) {
      return asli.call(this, jenis, fn, jenis === 'wheel' ? { ...opsi, passive: true } : opsi)
    }
  }
}

/** Three.js butuh WebGL 2; tanpa itu tampilkan pesan, bukan layar pemuat yang tidak pernah selesai */
function webglReady() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

/** animasi pembuka milik situs masih menutupi layar (kelas di <html>), mis. saat dibuka langsung ke #lokasi */
const siteIntro = () => /(^|\s)(intro|tb-loading)(\s|$)/.test(document.documentElement.className)

let started = false
function loadWorld() {
  if (started) return
  if (!webglReady()) return store.set({ error: 'Peta 3D tidak bisa ditampilkan karena WebGL 2 tidak aktif di peramban ini.' })
  started = true
  fetch(`${CONFIG.worldUrl}world.json`, { cache: 'no-cache' }) // selalu cocok dengan kode yang sedang terpasang
    .then((r) => {
      if (!r.ok) throw new Error(r.status)
      return r.json()
    })
    .then((w) => {
      setProjection(w.projection)
      store.set({ world: w })
      loadIslands(w).then((g) => g && store.set({ islandsReady: true })).catch(() => {})
      // world.json boleh menunjuk file Excel lain (mis. di CDN); bawaan: public/peta/data/
      loadExcel(w.excel ? worldFile(w.excel) : CONFIG.excelUrl, 'cabang_lokasi_koordinat.xlsx')
    })
    .catch((e) => {
      started = false
      store.set({ error: `Peta tidak bisa dimuat (${e.message}).` })
    })
}

/**
 * Peta 3D cabang, ditanam di halaman. Mengisi wadahnya (position: relative + tinggi dari luar).
 * `active` = terlihat di layar; saat tidak terlihat render dihentikan agar halaman tetap ringan.
 */
export default function PetaApp({ active = true, onReady }) {
  const root = useRef(null)
  const three = useRef(null)
  const on = useRef(active)
  on.current = active
  const world = useStore((s) => s.world)
  const quality = useStore((s) => s.quality)
  const dprCap = useStore((s) => s.dprCap)
  const loaded = useStore((s) => s.baseReady && s.seaReady && (s.branches.length > 0 || !!s.error))
  const ready = useStore((s) => s.ready)

  useEffect(loadWorld, [])

  // ---------------------------------------------------------------- satu jam untuk GSAP, kamera, dan render
  useEffect(() => {
    let last = 0
    const tick = (time, deltaMs) => {
      const st = three.current
      const s = store.get()
      if (!st || !s.baseReady || !s.seaReady) return // belum ada yang bisa digambar
      const still = !pageMoving()
      if (still) runChore() // juga selagi peta masih di luar layar, jadi sudah selesai saat pengunjung tiba
      // selama halaman digulir gambarnya dibekukan, supaya guliran tetap mulus di laptop tanpa kartu grafis khusus
      if (!on.current || !still) {
        if (live.redraw) st.advance(time)
        live.redraw = false
        return
      }
      if (measuring.current) return
      if (s.ready && !s.entered && inView.current && !siteIntro()) intro.current = playIntro(root.current)
      const moving = advanceScene(deltaMs / 1000)
      const busy = isBusy()
      if (moving && s.entered) notePace(deltaMs)
      const idle = reducedMotion() ? 2 : CONFIG.idleFps[s.quality]
      if (!busy && !live.redraw && time - last < 1 / idle - 0.004) return
      live.redraw = false
      last = time
      st.advance(time)
      if (!busy && auto && s.entered) settlePace(st.get().viewport.dpr)
    }
    const unwatch = watchScroll()
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      unwatch()
    }
  }, [])

  // ---------------------------------------------------------------- siap -> diukur -> gambar diam -> pembukaan
  // Semua yang berat (shader, tekstur, ukuran kanvas) dibereskan di sini, selagi gambar latar halaman masih menutupi peta.
  const measuring = useRef(false)
  useEffect(() => {
    if (!loaded || ready) return
    let alive = true
    const draw = () => {
      live.reveal.relief = reducedMotion() ? 1 : 0
      live.director?.prepare()
      three.current?.advance(gsap.ticker.time)
    }
    const compile = async () => {
      const st = three.current.get()
      await st.gl.compileAsync?.(st.scene, st.camera)
      await calm()
      if (alive) draw() // pertama kali digambar: lintasan bayangan dan keadaan kartu grafis ikut disiapkan
    }
    const prepare = async () => {
      await compile()
      if (alive && auto) {
        await calm()
        if (!alive) return
        const pace = await choosePace(three.current)
        const simpler = pace.quality && pace.quality !== store.get().quality
        if (!alive) return
        store.set(pace)
        await calm(0)
        if (alive && simpler) await compile()
      }
      live.warmUp?.()
    }
    measuring.current = true
    prepare()
      .catch(() => {})
      .then(() => {
        if (!alive) return
        measuring.current = false
        draw() // gambar diam pertama, jadi sudah ada saat pengunjung sampai di peta
        store.set({ ready: true })
      })
    return () => {
      alive = false
      measuring.current = false
    }
  }, [loaded, ready])

  useEffect(() => {
    if (!ready) return
    const still = showStill(root.current)
    onReady?.()
    return () => still.kill()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  // peta di tengah halaman: pembukaan menunggu sampai cukup terlihat dan guliran berhenti (dimulai di tick), jadi tidak terlewat
  const inView = useRef(false)
  const intro = useRef(null)
  useEffect(() => {
    if (!('IntersectionObserver' in window)) {
      inView.current = true
      return
    }
    const io = new IntersectionObserver(([e]) => (inView.current = e.intersectionRatio >= 0.35 || e.intersectionRect.height > window.innerHeight * 0.55), {
      threshold: [0, 0.1, 0.2, 0.35, 0.5, 0.7],
    })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  // dilepas dari halaman (pindah rute): hentikan animasi dan kembali ke keadaan awal untuk kunjungan berikutnya
  useEffect(
    () => () => {
      intro.current?.kill()
      live.reveal.relief = 1
      three.current = live.three = null
      store.set({ dprCap: 3, baseReady: false, seaReady: false, ready: false, entered: false, away: false, flying: false, selectedId: null, hoveredId: null, focusIsland: null })
    },
    [],
  )

  useEffect(() => buttonMotion(root.current), [])

  // satu layar penuh: usapan satu jari bebas ke segala arah; di dalam halaman: usapan vertikal tetap menggulir (peta.css)
  useEffect(() => {
    const set = () => root.current?.classList.toggle('peta--penuh', !CONFIG.fixedCamera && !pageScrolls())
    set()
    window.addEventListener('resize', set)
    return () => window.removeEventListener('resize', set)
  }, [ready])

  return (
    <div className="peta" ref={root} data-siap={ready || undefined}>
      <div className="stage">
        {world && (
          <Canvas
            className="kanvas"
            flat
            frameloop="never"
            resize={{ scroll: false, offsetSize: true }} // ukuran asli wadah, tidak ikut membesar selama animasi pembukaan
            dpr={[0.5, Math.min(dprCap, CONFIG.maxDpr[quality])]}
            gl={renderer}
            onCreated={(state) => {
              three.current = live.three = state
              const c = state.gl.domElement
              c.tabIndex = 0
              c.setAttribute('role', 'application')
              c.setAttribute('aria-label', 'Peta 3D cabang Terbaix di Indonesia. Tombol panah untuk menggeser, plus dan minus untuk zoom.')
              if (CONFIG.fixedCamera) rodaPasif(c)
              state.gl.debug.checkShaderErrors = import.meta.env.DEV // di situs jadi: jangan menahan halaman untuk memeriksa shader
            }}
            camera={{ fov: CONFIG.camera.fov, near: 1, far: 30000, position: [0, 4000, 3000] }}
          >
            <World world={world} quality={quality} />
          </Canvas>
        )}
        <div className="vignette" />
        <Masthead />
        <BranchPanel />
        <Controls />
        <Credit />
        <ZoomHint />
        <Notice />
        <AtlasIndex />
        <Loader />
      </div>
    </div>
  )
}
