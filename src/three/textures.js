import * as THREE from 'three';
import { ROOF_GAIN, ROOF_TILE, SHEET_GAIN } from '../data/textures.js';

export const assetUrl = (path) => `${import.meta.env.BASE_URL}${path}`;

// Gambar dibaca di luar utas utama (ImageBitmap), jadi mengirimnya ke kartu grafis tidak menahan halaman.
// Pembalikan sumbu y harus dilakukan di sini karena WebGL mengabaikannya untuk ImageBitmap.
const bitmaps = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });

export async function loadBitmapTexture(url) {
  const texture = new THREE.Texture(await bitmaps.loadAsync(url));
  texture.flipY = false;
  texture.needsUpdate = true;
  return texture;
}

const cache = new Map();

/** Gambar dimuat sekali saja dan dipakai bersama oleh semua panggung 3D. */
export function loadTexture(path, { color = false, nearest = false, anisotropy = 8 } = {}) {
  if (!cache.has(path)) {
    const job = loadBitmapTexture(assetUrl(`textures/${path}`)).then((texture) => {
      texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      if (nearest) {
        texture.magFilter = texture.minFilter = THREE.NearestFilter;
        texture.generateMipmaps = false;
      } else texture.anisotropy = anisotropy;
      return texture;
    });
    job.catch(() => cache.delete(path)); // boleh dicoba lagi bila jaringan sempat putus
    cache.set(path, job);
  }
  return cache.get(path);
}

/** Semua yang dibutuhkan untuk menutup atap dengan satu produk dan warna. */
export async function loadRoofSet(productId, colorId) {
  const key = `${productId}-${colorId}`;
  const [map, normal, id, plain] = await Promise.all([
    loadTexture(`roof/${key}.webp`, { color: true }),
    loadTexture(`roof/${productId}-normal.webp`),
    loadTexture(`roof/${productId}-id.webp`, { nearest: true }),
    loadTexture(`plain/${key}.webp`, { color: true, anisotropy: 4 }),
  ]);
  const { width, height, tabs, courses } = ROOF_TILE[productId];
  return { key, map, normal, id, plain, tile: new THREE.Vector4(1 / width, 1 / height, tabs, courses), gain: ROOF_GAIN[key], plainGain: SHEET_GAIN[key] };
}
