// Koreografi animasi pembuka. Satu gerakan kamera yang menerus: atap emas besar disusun lembar demi lembar, kamera
// mundur, dan atap itu ternyata bubungan huruf A pada logo; "GNET" dan "tap Shingles" keluar dari balik kedua kakinya. Semua garis, tepi topeng, dan sapuan cahaya bersudut 60°,
// sama dengan sudut atap di logonya.
import { CustomEase } from 'gsap/CustomEase';
import { gsap } from '../animations/gsap.js';
import { DOT_CENTRE, ROOF, VIEW } from './logoParts.js';

gsap.registerPlugin(CustomEase);
CustomEase.create('kamera', '0.72,0,0.14,1'); // berangkat pelan, berhenti sangat halus
CustomEase.create('garis', '0.6,0,0.1,1');

const DIR = { left: [-25.4 / 50.805, 44 / 50.805], right: [25.4 / 50.805, 44 / 50.805] }; // arah turun dari puncak
const SLOPE = 25.4 / 44; // geser mendatar tiap satu satuan turun, untuk garis 60°
const LEG_EDGE = 116; // tepi luar kaki kanan huruf A di garis dasar
const FULL = 960; // tepi topeng setelah seluruh nama terlihat
const FULL_FRONT = -420; // tepi topeng setelah seluruh "GNET" terlihat

/** Topeng nama: jajaran genjang dari kaki kanan huruf A sampai x, kedua sisinya sejajar dengan kaki itu. */
const band = (x) => {
  const [top, bottom] = [-130, 50];
  return `${LEG_EDGE + top * SLOPE},${top} ${x + top * SLOPE},${top} ${x + bottom * SLOPE},${bottom} ${LEG_EDGE + bottom * SLOPE},${bottom}`;
};

/** Topeng "GNET": dari kaki kiri huruf A (tepi luarnya melewati titik 0 di garis dasar) ke kiri sampai x, sejajar kaki itu. */
const bandFront = (x) => {
  const [top, bottom] = [-130, 50];
  return `${x - top * SLOPE},${top} ${-top * SLOPE},${top} ${-bottom * SLOPE},${bottom} ${x - bottom * SLOPE},${bottom}`;
};

/** Ukuran dan letak semua unsur untuk satu ukuran layar, dalam piksel. */
export function measure(width, height) {
  const logo = Math.min(Math.max(width * 0.5, 320), 860, width - 40); // lebar logo lengkap "GNET Atap Shingles"
  const roof = Math.min(height * 0.46, width * 0.6);
  return {
    width,
    height,
    logo,
    big: roof / ROOF.height, // kamera dekat: bubungan mengisi layar
    mid: (logo / VIEW.w) * 2.3, // huruf A sendirian
    small: logo / VIEW.w, // logo lengkap
    cx: width / 2,
    cy: height * 0.465,
    reach: Math.hypot(width, height), // garis rangka dimulai dari luar layar
  };
}

/**
 * @param el     simpul SVG dan HTML dari Intro.jsx
 * @param light  latar dari roofLight.js, atau null bila memakai latar cadangan
 * @param size   hasil measure()
 * @param target letak logo di navigasi (DOMRect), tujuan akhir logonya
 * @param on     { load, open, done }
 */
export function buildTimeline({ el, light, size, target, on }) {
  const cam = { x: ROOF.cx, y: ROOF.apex[1] + ROOF.height * 0.56, s: size.big, cx: size.cx, cy: size.cy };
  const mask = { x: LEG_EDGE };
  const front = { x: 0 };
  const hex = { y: -46, r: -120, s: 0.3 };
  const far = size.reach / size.big; // panjang garis rangka dalam satuan logo
  const tall = size.height > size.width;
  const bg = light?.state ?? { x: 0, y: 0, wake: 0, reach: 0, pulse: 0, beam: 0, calm: 0, zoom: 1, lift: 0, time: 0 };

  const place = () => {
    el.camera.setAttribute('transform', `translate(${(cam.cx - cam.x * cam.s).toFixed(3)} ${(cam.cy - cam.y * cam.s).toFixed(3)}) scale(${cam.s.toFixed(5)})`);
  };
  const openMask = () => el.mask.setAttribute('points', band(mask.x));
  const openFront = () => el.maskFront.setAttribute('points', bandFront(front.x));
  const placeDot = () => {
    const [x, y] = DOT_CENTRE;
    el.dot.setAttribute('transform', `translate(${x} ${y + hex.y}) rotate(${hex.r}) scale(${hex.s}) translate(${-x} ${-y})`);
  };
  // huruf menyala saat cahaya lewat: gradasi putih ke biru pucat yang digeser dari kiri ke kanan
  const glow = { x: -820 };
  const placeGlow = () => el.glow.setAttribute('gradientTransform', `translate(${glow.x.toFixed(1)} 0) skewX(30)`);

  // rata-rata jeda antargambar; kalau perangkatnya keberatan, latar digambar lebih kasar
  let before = 0;
  let pace = 16;
  let drawn = 0;
  const frame = () => {
    const now = performance.now();
    if (before && now - before < 250) pace += (now - before - pace) * 0.12;
    before = now;
    const heavy = ++drawn % 14 === 0 && pace > 24;
    if (heavy) light?.coarser(); // sebelum digambar, karena mengubah ukuran mengosongkan kanvas
    // cahayanya bergerak pelan, jadi latar cukup digambar pada setiap bingkai kedua; saat atap terangkat, setiap bingkai
    if (!heavy && drawn % 2 && bg.lift <= 0 && !tl.paused()) return;
    bg.time = tl.time();
    light?.draw();
  };
  const ray = (side, d) => {
    const [dx, dy] = DIR[side];
    return [ROOF.apex[0] + dx * d, ROOF.apex[1] + dy * d];
  };
  // ujung garis kemiringan: from dan to = jarak dari puncak, ke bawah sepanjang atap
  const slopes = { from: far, to: far };
  const drawSlopes = () => {
    for (const side of ['left', 'right']) {
      const [x1, y1] = ray(side, slopes.from);
      const [x2, y2] = ray(side, slopes.to);
      const line = el[side];
      line.setAttribute('x1', x1);
      line.setAttribute('y1', y1);
      line.setAttribute('x2', x2);
      line.setAttribute('y2', y2);
    }
  };

  bg.reach = tall ? 15 : 5; // di layar tegak cahayanya lebih sempit, supaya atas dan bawahnya tetap gelap
  gsap.set(el.stage, { autoAlpha: 1 });
  gsap.set([el.legsClip], { attr: { height: 0 } });
  gsap.set([el.ridge, el.dot, el.sheen, el.axis], { opacity: 0 });
  gsap.set(el.tiles, { opacity: 0 });
  gsap.set(el.letters, { opacity: 0 });
  gsap.set(el.rule, { scaleX: 0 });
  gsap.set(el.glint, { xPercent: -120, opacity: 0 });
  place();
  placeDot();
  placeGlow();
  openMask();
  openFront();
  drawSlopes();

  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' }, onUpdate: frame });

  // 1. Cahaya pertama menyapu permukaan atap yang gelap
  tl.addLabel('cahaya', 0)
    .fromTo(bg, { x: -0.05, y: 1.12 }, { x: 0.5, y: 0.5, duration: 2.1, ease: 'sine.inOut' }, 0)
    .fromTo(bg, { wake: 0 }, { wake: 1, duration: 1.1, ease: 'sine.out' }, 0)
    .fromTo(bg, { zoom: 1.16 }, { zoom: 1, duration: 3.1, ease: 'power2.out' }, 0);

  // 2. Rangka: dua garis putih naik dari kedua sisi layar dan bertemu di puncak, lalu garis talang emas
  tl.addLabel('rangka', 0.12)
    .to(slopes, { to: 0, duration: 0.95, ease: 'garis', onUpdate: drawSlopes }, 'rangka')
    .to(slopes, { from: 58, duration: 0.95, ease: 'garis', onUpdate: drawSlopes }, 'rangka+=0.42')
    .fromTo([el.left, el.right], { opacity: 0 }, { opacity: 1, duration: 0.25 }, 'rangka')
    .fromTo(el.axis, { opacity: 0, attr: { y2: ROOF.apex[1] } }, { opacity: 0.5, attr: { y2: ROOF.left[1] + 7 }, duration: 0.5, ease: 'garis' }, 'rangka+=0.72')
    .fromTo(
      el.eave,
      { opacity: 0, attr: { x1: ROOF.cx, x2: ROOF.cx } },
      { opacity: 1, attr: { x1: ROOF.left[0] - 7, x2: ROOF.right[0] + 7 }, duration: 0.55, ease: 'garis' },
      'rangka+=0.5',
    );

  // 3. Bubungan dipasang baris demi baris, dari talang ke puncak
  tl.addLabel('pasang', 0.8);
  el.tiles.forEach((node) => {
    const { row, order, hx, hy } = node.dataset;
    const at = `pasang+=${(row * 0.088 + order * 0.016).toFixed(3)}`;
    const svgOrigin = `${hx} ${hy}`;
    tl.set(node, { opacity: 1 }, at).fromTo(node, { scaleX: 0.5, scaleY: 0, svgOrigin }, { scaleX: 1, scaleY: 1, svgOrigin, duration: 0.36, ease: 'power3.out' }, at);
  });
  tl.addLabel('kunci', 1.4)
    .to(bg, { pulse: 0.8, duration: 0.2, ease: 'power2.out' }, 'kunci')
    .to(bg, { pulse: 0.1, duration: 1.15, ease: 'power2.out' }, 'kunci+=0.2')
    .to(el.ridge, { opacity: 1, duration: 0.22, ease: 'none' }, 'kunci+=0.05')
    .set(el.tiles, { opacity: 0 }, 'kunci+=0.3')
    .to([el.axis, el.eave], { opacity: 0, duration: 0.3 }, 'kunci+=0.06');

  // 4. Kamera mundur: atap besar itu menjadi huruf A, kakinya turun menyusuri garis rangka
  tl.addLabel('mundur', 1.44)
    .to(cam, { s: size.mid, y: -50, duration: 0.98, ease: 'kamera', onUpdate: place }, 'mundur')
    .to(el.legsClip, { attr: { height: 54 }, duration: 0.52, ease: 'power3.inOut' }, 'mundur+=0.34')
    .to(slopes, { to: 58, duration: 0.5, ease: 'power3.inOut', onUpdate: drawSlopes }, 'mundur+=0.3')
    .to(slopes, { from: 115.4, duration: 0.5, ease: 'power3.inOut', onUpdate: drawSlopes }, 'mundur+=0.3')
    .to([el.left, el.right], { opacity: 0, duration: 0.2 }, 'mundur+=0.72');

  // 5. Nama keluar dari balik kaki huruf A
  tl.addLabel('nama', 2.04)
    .to(cam, { x: VIEW.cx, y: VIEW.cy, s: size.small, duration: 0.95, ease: 'kamera', onUpdate: place }, 'nama')
    .to(bg, { calm: 1, duration: 0.9, ease: 'sine.inOut' }, 'nama')
    .to(mask, { x: FULL, duration: 0.98, ease: 'power2.inOut', onUpdate: openMask }, 'nama+=0.1')
    .fromTo(el.name, { x: -34 }, { x: 0, duration: 1.05, ease: 'power3.out' }, 'nama+=0.1')
    .to(front, { x: FULL_FRONT, duration: 0.98, ease: 'power2.inOut', onUpdate: openFront }, 'nama+=0.1')
    .fromTo(el.prefix, { x: 34 }, { x: 0, duration: 1.05, ease: 'power3.out' }, 'nama+=0.1')
    .set(el.dot, { opacity: 1 }, 'nama+=0.6')
    .to(hex, { y: 0, r: 0, s: 1, duration: 0.58, ease: 'back.out(1.6)', onUpdate: placeDot }, 'nama+=0.6');

  // 6. Sapuan cahaya, slogan, dan garis tipis
  tl.addLabel('slogan', 2.68)
    .fromTo(bg, { beam: -0.9 }, { beam: 2.6, duration: 1.15, ease: 'sine.inOut' }, 'slogan-=0.06')
    .to(glow, { x: 1000, duration: 1.1, ease: 'sine.inOut', onUpdate: placeGlow }, 'slogan-=0.06')
    .fromTo(el.sheen, { x: -320, opacity: 1 }, { x: 1080, opacity: 1, duration: 0.9, ease: 'sine.inOut' }, 'slogan+=0.12')
    .fromTo(
      el.letters,
      { opacity: 0, x: (i, _, all) => (i - (all.length - 1) / 2) * size.logo * 0.0062 },
      { opacity: 1, x: 0, duration: 0.72, ease: 'power3.out', stagger: { each: 0.006, from: 'center' } },
      'slogan',
    )
    .to(el.rule, { scaleX: 1, duration: 0.75, ease: 'expo.out' }, 'slogan+=0.14')
    .fromTo(el.glint, { xPercent: -120, opacity: 1 }, { xPercent: 420, opacity: 1, duration: 0.95, ease: 'power1.inOut' }, 'slogan+=0.3');

  // jeda singkat; di sinilah animasi menunggu bila gambar halaman belum siap
  tl.addLabel('tahan', 3.78)
    .to(cam, { s: size.small * 0.965, duration: 0.5, ease: 'sine.inOut', onUpdate: place }, 'tahan-=0.28')
    .call(on.load, null, 'tahan-=0.1');

  // 7. Atap terangkat baris demi baris, logo terbang ke tempatnya di navigasi
  tl.addLabel('buka', 4)
    .call(on.open, null, 'buka+=0.02')
    .to([el.tagline, el.ruler], { opacity: 0, y: -10, duration: 0.26, ease: 'power1.in' }, 'buka-=0.1')
    .fromTo(bg, { lift: 0 }, { lift: 1, duration: 1.02, ease: 'none' }, 'buka-=0.04')
    .to(bg, { pulse: 0, calm: 0, duration: 0.45 }, 'buka');
  if (!light) tl.to(el.plain, { yPercent: -122, duration: 1, ease: 'kamera' }, 'buka');
  if (target?.width) {
    tl.to(cam, { cx: target.x + target.width / 2, cy: target.y + target.height / 2, s: target.width / VIEW.w, duration: 0.86, ease: 'kamera', onUpdate: place }, 'buka+=0.04');
  } else tl.to(el.stage, { autoAlpha: 0, duration: 0.4 }, 'buka');
  tl.call(on.done, null, 'buka+=1');

  return tl;
}

/** Untuk pengguna yang meminta gerakan dikurangi: logo muncul dan hilang tanpa bergerak. */
export function buildQuiet({ el, size, on }) {
  el.camera.setAttribute('transform', `translate(${size.cx - VIEW.cx * size.small} ${size.cy - VIEW.cy * size.small}) scale(${size.small})`);
  el.mask.setAttribute('points', band(FULL));
  el.maskFront.setAttribute('points', bandFront(FULL_FRONT));
  gsap.set(el.legsClip, { attr: { height: 54 } });
  el.glow.setAttribute('gradientTransform', 'translate(1000 0) skewX(30)');
  gsap.set([el.ridge, el.dot, ...el.letters], { opacity: 1 });
  gsap.set(el.rule, { scaleX: 1 });
  gsap.set([el.left, el.right, el.eave, el.axis, el.sheen, ...el.tiles], { opacity: 0 });
  return gsap
    .timeline({ paused: true })
    .fromTo(el.stage, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 }, 0)
    .call(on.load, null, 0.6)
    .call(on.open, null, 1.1)
    .to(el.root, { autoAlpha: 0, duration: 0.4 }, 1.1)
    .call(on.done, null, 1.55);
}
