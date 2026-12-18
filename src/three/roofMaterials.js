import * as THREE from 'three';
import { ROOF_PARS } from './roofShader.js';

/** Penutup atap untuk panggung dengan lampu sungguhan. `uniforms` dari createRoofUniforms(). */
export function createRoofMaterial(uniforms) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, envMapIntensity: 0.55 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSide;\nvarying vec3 vRoof;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoof = vec3(uv, aSide);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vRoof;\n${ROOF_PARS}`)
      .replace('#include <map_fragment>', 'vec3 roofBump;\ndiffuseColor.rgb = roofAlbedo(vRoof.xy, vRoof.z, roofBump);')
      .replace(
        '#include <normal_fragment_maps>',
        `{
          vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
          vec2 s0 = dFdx(vRoof.xy), s1 = dFdy(vRoof.xy);
          vec3 q1p = cross(q1, normal), q0p = cross(normal, q0);
          vec3 T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
          float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
          normal = normalize(T * k * roofBump.x * 1.3 + B * k * roofBump.y * 1.3 + normal * roofBump.z);
        }`,
      );
  };
  return material;
}

/** Penutup bubungan: butiran polos warna yang sama, berganti bersama penutup atapnya. */
export function createCapMaterial(uniforms) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.94, metalness: 0, envMapIntensity: 0.55 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCap;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCap = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vCap;\nuniform sampler2D uPlainA, uPlainB;\nuniform float uPlainGainA, uPlainGainB, uWipe, uBareA;')
      .replace(
        '#include <map_fragment>',
        `vec2 capUv = vCap / vec2(.128, .088);
        float capMix = smoothstep(.86, 1., uWipe);
        if (uBareA > .5 && capMix < .02) discard; // bubungan ditutup paling akhir
        diffuseColor.rgb = mix(texture2D(uPlainA, capUv).rgb * uPlainGainA, texture2D(uPlainB, capUv).rgb * uPlainGainB, capMix);`,
      );
  };
  return material;
}

let room;
/** Ruangan bercahaya hangat di balik jendela, digambar sekali di kanvas kecil: tirai, lampu, dan lantai. */
function roomTexture() {
  if (room) return room;
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 192 });
  const g = canvas.getContext('2d');
  const fill = (stops, x, y, w, h, dir = [0, 0, 0, 192]) => {
    const gradient = g.createLinearGradient(...dir);
    stops.forEach(([at, color]) => gradient.addColorStop(at, color));
    g.fillStyle = gradient;
    g.fillRect(x, y, w, h);
  };
  fill(
    [
      [0, '#f2cd8c'],
      [0.35, '#f7dba6'],
      [0.8, '#c98f4c'],
      [0.81, '#8a5a2e'],
      [1, '#6b4322'],
    ],
    0,
    0,
    256,
    192,
  );
  const glow = g.createRadialGradient(150, 46, 4, 150, 46, 96);
  glow.addColorStop(0, 'rgba(255,250,228,1)');
  glow.addColorStop(0.12, 'rgba(255,240,200,.75)');
  glow.addColorStop(1, 'rgba(255,225,160,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 256, 192);
  g.fillStyle = 'rgba(58,38,28,.5)'; // sofa dan rak di kejauhan
  g.fillRect(84, 128, 92, 26);
  g.fillRect(84, 116, 14, 20);
  g.fillRect(196, 84, 22, 70);
  for (const [x, w] of [
    [0, 40],
    [222, 34],
  ]) {
    for (let i = 0; i < w; i += 8) {
      g.fillStyle = i % 16 ? 'rgba(255,246,226,.92)' : 'rgba(226,205,170,.92)';
      g.fillRect(x + i, 0, 8, 172);
    }
  }
  room = new THREE.CanvasTexture(canvas);
  room.colorSpace = THREE.SRGBColorSpace;
  room.anisotropy = 4;
  return room;
}

/** Kaca: ruangan di dalamnya terlihat dari depan, pantulan langit senja menguat saat dilihat miring. */
export function createGlassMaterial() {
  const material = new THREE.MeshStandardMaterial({ color: '#0d142e', roughness: 0.16, metalness: 0, emissive: '#ffffff', emissiveMap: roomTexture(), emissiveIntensity: 0.72 });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      {
        vec3 seen = normalize(vViewPosition);
        float edge = pow(1. - abs(dot(normalize(normal), seen)), 3.);
        totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.13, .19, .46), .1 + .75 * edge);
      }`,
    );
  };
  return material;
}
