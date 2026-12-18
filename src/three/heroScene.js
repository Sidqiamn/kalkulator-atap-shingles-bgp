// Rumah di halaman pembuka.
//
// Cahaya, bayangan, taman, dan langitnya sudah dirender di Blender dari satu sudut pandang, lalu gambarnya
// diproyeksikan kembali ke bentuk 3D yang sama. Hasilnya tetap ringan di ponsel, tetapi kamera masih bisa bergerak
// dan atapnya asli: shingles digambar langsung dengan motif dan warna pilihan, lalu dikalikan cahaya dari Blender.
import * as THREE from 'three';
import { buildRoof } from '../roof/geometry.js';
import { HERO_HOUSE } from '../data/site.js';
import { ridgeCapGeometry, roofSurfaceGeometry } from './geometryUtils.js';
import { ROOF_PARS } from './roofShader.js';
import { assetUrl, loadBitmapTexture } from './textures.js';

const BACKDROP = 180; // jarak bidang langit dari kamera

const PROJECT_VERTEX = /* glsl */ `
  uniform mat4 uProject;
  varying vec4 vShot;
  varying vec3 vPos;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.);
    vPos = world.xyz;
    vShot = uProject * world;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const PROJECT_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec4 uBox;
  uniform float uAlpha, uSway, uTime, uWind;
  uniform vec3 uFade;      // warna penutup di bawah gambar
  uniform float uFadeEnd;  // tinggi pada gambar tempat penutup itu sudah penuh
  varying vec4 vShot;
  varying vec3 vPos;
  void main() {
    vec2 uv = vShot.xy / vShot.w * .5 + .5;
    vec2 p = (uv - uBox.xy) / (uBox.zw - uBox.xy);
    if (uSway > 0.) { // dahan bergoyang pelan, makin ke atas makin jauh
      float lift = clamp(p.y, 0., 1.);
      p.x += (sin(uTime * .9 + vPos.y * .7) * .6 + sin(uTime * 2.1 + vPos.y * 2.3 + p.x * 9.) * .4) * uSway * uWind * lift * lift;
      p.y += sin(uTime * 1.7 + p.x * 14.) * uSway * uWind * .35 * lift;
      if (p.x < 0. || p.x > 1. || p.y < 0. || p.y > 1.) discard;
    }
    vec4 c = texture2D(uMap, clamp(p, .001, .999));
    if (uAlpha < .5) c.a = 1.;
    c.rgb = mix(c.rgb, uFade, 1. - smoothstep(uFadeEnd, uFadeEnd + .17, uv.y));
    gl_FragColor = c;
  }`;

const TONE = /* glsl */ `
  vec3 neutral(vec3 c) {
    float x = min(c.r, min(c.g, c.b));
    float o = x < .08 ? x - 6.25 * x * x : .04;
    c -= o;
    float p = max(c.r, max(c.g, c.b));
    if (p < .76) return c;
    float d = 1. - .76;
    float q = 1. - d * d / (p + d - .76);
    c *= q / p;
    float g = 1. - 1. / (.15 * (p - q) + 1.);
    return mix(c, vec3(q), g);
  }
  vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); }`;

const decode = (text, Type) => {
  const raw = atob(text);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return new Type(bytes.buffer);
};

async function loadLayers(small) {
  const meta = await (await fetch(assetUrl('hero/hero.json'))).json();
  const names = Object.keys(meta.layers);
  const textures = await Promise.all(names.map((n) => loadBitmapTexture(assetUrl(`hero/${n}${small ? '-s' : ''}.webp`))));
  return { meta, maps: Object.fromEntries(names.map((n, i) => [n, textures[i]])) };
}

/**
 * Rakit seluruh adegan.
 * @param uniforms uniform atap dari useRoofLook()
 * @returns { group, shared, meta, dispose }
 */
export async function buildHeroScene(uniforms, { small = false } = {}) {
  const { meta, maps } = await loadLayers(small);
  const P = new THREE.Matrix4().fromArray(meta.projection);
  const { right, up, back, position } = meta.camera;
  const M = new THREE.Matrix4().makeBasis(new THREE.Vector3(...right), new THREE.Vector3(...up), new THREE.Vector3(...back)).setPosition(...position);
  const shot = P.clone().multiply(M.clone().invert());
  const origin = new THREE.Vector3(...position);
  const unproject = shot.clone().invert();
  const shared = { uTime: { value: 0 }, uWind: { value: 0 }, uFadeEnd: { value: -0.2 }, uFade: { value: new THREE.Color(0x0a1138) } };
  shared.uFade.value.convertLinearToSRGB(); // warna ditulis langsung ke layar

  const group = new THREE.Group();
  const trash = [];
  const projected = (name, geometry, { alpha = false, sway = 0, order = 0, depthWrite = true } = {}) => {
    const map = maps[name];
    map.colorSpace = THREE.NoColorSpace;
    map.generateMipmaps = true;
    map.anisotropy = 4;
    const material = new THREE.ShaderMaterial({
      uniforms: {
        ...shared,
        uMap: { value: map },
        uBox: { value: new THREE.Vector4(...meta.layers[name]) },
        uProject: { value: shot },
        uAlpha: { value: alpha ? 1 : 0 },
        uSway: { value: sway },
      },
      vertexShader: PROJECT_VERTEX,
      fragmentShader: PROJECT_FRAGMENT,
      transparent: true, // semua lapisan masuk satu antrean supaya urutannya persis renderOrder
      depthWrite,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    group.add(mesh);
    trash.push(geometry, material, map);
    return mesh;
  };

  // titik di ruang 3D untuk satu titik gambar pada jarak tertentu dari kamera
  const at = (u, v, distance) => {
    const far = new THREE.Vector3(u * 2 - 1, v * 2 - 1, 0.5).applyMatrix4(unproject).sub(origin);
    return far.multiplyScalar(distance / -far.dot(new THREE.Vector3(...back))).add(origin);
  };
  const card = ([u0, v0, u1, v1], distance, margin = 0) => {
    const [a, b, c, d] = [
      [u0 - margin, v0],
      [u1 + margin, v0],
      [u1 + margin, v1 + margin],
      [u0 - margin, v1 + margin],
    ].map(([u, v]) => at(u, v, distance));
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [a, b, c, d].flatMap((p) => p.toArray()),
        3,
      ),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return g;
  };

  // langit dan pohon, dari yang terjauh
  projected('sky', card([-0.6, 0.2, 1.6, 1.9], BACKDROP), { order: -10, depthWrite: false });
  const axis = new THREE.Vector3(...back).negate();
  const distanceTo = ([x, y, z]) => new THREE.Vector3(x, y, z).sub(origin).dot(axis);
  Object.entries(meta.trees)
    .map(([name, spot]) => ({ name: `tree-${name}`, distance: distanceTo(spot) }))
    .sort((a, b) => b.distance - a.distance)
    .forEach(({ name, distance }, i) =>
      projected(name, card(meta.layers[name], distance, 0.01), { alpha: true, sway: name.includes('palem') ? 0.0075 : 0.0038, order: -8 + i * 0.1, depthWrite: false }),
    );

  // taman: halaman sebagai tanah datar, pagar tanaman dan padang di belakangnya sebagai bidang tegak yang mengikuti
  // garis pagar itu (titik-titiknya dibaca dari gambar: u, v)
  const onGround = ([u, v]) => {
    const ray = at(u, v, 10).sub(origin);
    return ray.multiplyScalar((meta.ground - origin.y) / ray.y).add(origin);
  };
  const [p0, p1, p2] = [
    [0, 0.262],
    [0.8, 0.334],
    [1, 0.287],
  ].map(onGround);
  const edge = [p0.clone().lerp(p1, -0.45), p0, p1, p2, p2.clone().lerp(p1, -1.2)];
  const tall = 26;
  const fence = new THREE.BufferGeometry();
  fence.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      edge.flatMap((p) => [p.x, meta.ground - 0.02, p.z, p.x, meta.ground + tall, p.z]),
      3,
    ),
  );
  fence.setIndex(edge.slice(1).flatMap((_, i) => [i * 2, i * 2 + 2, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 1]));
  projected('garden', fence, { alpha: true, order: -7, depthWrite: false });
  const side = new THREE.Vector3(...right);
  const near = (s) => origin.clone().addScaledVector(axis, 0.6).addScaledVector(side, s).setY(meta.ground);
  const rim = [near(0), near(-60), ...edge, near(60)];
  const yard = new THREE.BufferGeometry();
  yard.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      rim.flatMap((p) => [p.x, meta.ground, p.z]),
      3,
    ),
  );
  yard.setIndex(rim.slice(2).flatMap((_, i) => [0, i + 1, i + 2]));
  projected('garden', yard, { alpha: true, order: -6, depthWrite: false });

  // badan rumah
  const { min, max, positions, indices } = meta.house;
  const packed = decode(positions, Uint16Array);
  const xyz = new Float32Array(packed.length);
  for (let i = 0; i < packed.length; i++) xyz[i] = min[i % 3] + (packed[i] / 65535) * (max[i % 3] - min[i % 3]);
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
  body.setIndex(new THREE.BufferAttribute(decode(indices, Uint16Array), 1));
  projected('house', body, { alpha: true, order: 1 }); // tembus di kaca: langit dan pohon di belakangnya ikut terlihat

  // ruangan di balik kaca digambar rata di bidang kacanya, jadi kusennya tidak berbayang saat kamera bergeser
  const panes = [];
  const pane = (...points) => {
    const base = panes.length;
    panes.push(...points);
    return points.slice(2).flatMap((_, i) => [base, base + i + 1, base + i + 2]);
  };
  const paneIndex = [];
  const proud = 0.1;
  for (const [kind, at0, from, to, y0, y1] of meta.glass) {
    const shift = at0 + Math.sign(at0) * proud;
    if (kind === 'x') paneIndex.push(...pane([from, y0, shift], [to, y0, shift], [to, y1, shift], [from, y1, shift]));
    if (kind === 'z') paneIndex.push(...pane([shift, y0, from], [shift, y0, to], [shift, y1, to], [shift, y1, from]));
  }
  const { x0, x1, peak, z, tops } = meta.gable;
  paneIndex.push(...pane([x0, 0, z + proud], [x1, 0, z + proud], [x1, tops[2], z + proud], [peak, tops[1], z + proud], [x0, tops[0], z + proud]));
  const glass = new THREE.BufferGeometry();
  glass.setAttribute('position', new THREE.Float32BufferAttribute(panes.flat(), 3));
  glass.setIndex(paneIndex);
  const front = projected('house', glass, { alpha: true, order: 0.5 });
  front.material.uniforms.uAlpha.value = 1;

  // atap sungguhan
  const roof = buildRoof(HERO_HOUSE.type, HERO_HOUSE.dims);
  const top = { y: HERO_HOUSE.wallHeight };
  const { geometry, rise } = roofSurfaceGeometry(roof, { lift: 0.117, ...top });
  const caps = ridgeCapGeometry(roof, { lift: 0.129, ...top });
  uniforms.uRise.value = rise;
  const light = maps.light;
  light.colorSpace = THREE.NoColorSpace;
  const lit = {
    ...uniforms,
    uProject: { value: shot },
    uLight: { value: light },
    uLightBox: { value: new THREE.Vector4(...meta.layers.light) },
    uLightMax: { value: meta.lightMax },
  };
  const roofMaterial = (cap) =>
    new THREE.ShaderMaterial({
      uniforms: lit,
      vertexShader: /* glsl */ `
        uniform mat4 uProject;
        ${cap ? '' : 'attribute float aSide;'}
        varying vec4 vShot; varying vec3 vRoof; varying vec3 vN;
        void main() {
          vShot = uProject * vec4(position, 1.);
          vRoof = vec3(uv, ${cap ? '0.' : 'aSide'});
          vN = normal;
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.);
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D uLight, uPlainA, uPlainB; uniform vec4 uLightBox; uniform float uLightMax, uPlainGainA, uPlainGainB;
        varying vec4 vShot; varying vec3 vRoof; varying vec3 vN;
        ${ROOF_PARS}
        ${TONE}
        void main() {
          vec2 p = (vShot.xy / vShot.w * .5 + .5 - uLightBox.xy) / (uLightBox.zw - uLightBox.xy);
          vec3 l = texture2D(uLight, clamp(p, .002, .998)).rgb;
          l *= l * uLightMax;
          vec3 bump, c;
          ${
            cap
              ? `vec2 q = vRoof.xy / vec2(.128, .088);
                 float k = smoothstep(.86, 1., uWipe);
                 if (uBareA > .5 && k < .02) discard;
                 c = mix(texture2D(uPlainA, q).rgb * uPlainGainA, texture2D(uPlainB, q).rgb * uPlainGainB, k);
                 l *= .86 + .3 * max(dot(normalize(vN), vec3(-.57, .62, .54)), 0.);`
              : `c = roofAlbedo(vRoof.xy, vRoof.z, bump);
                 l *= 1. + bump.y * -.10 + bump.x * -.12;`
          }
          c = neutral((c * .97 + .012) * l * 1.2483);
          gl_FragColor = vec4(toScreen(c), 1.);
        }`,
      transparent: true,
      side: THREE.DoubleSide,
    });
  for (const [g, cap] of [[geometry, false], ...(caps ? [[caps, true]] : [])]) {
    const mesh = new THREE.Mesh(g, roofMaterial(cap));
    mesh.renderOrder = 2;
    mesh.frustumCulled = false;
    group.add(mesh);
    trash.push(g, mesh.material);
  }
  trash.push(light);

  return { group, shared, reference: { projection: P, matrix: M, origin }, meta, roof, dispose: () => trash.forEach((t) => t.dispose()) };
}
