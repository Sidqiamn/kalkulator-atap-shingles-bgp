import { tenang } from '../utils/antrean.js';

/** Semua tekstur yang dipakai satu adegan, dari material biasa maupun uniform shader. */
function texturesOf(scene) {
  const found = new Set();
  const add = (value) => value?.isTexture && value.image && found.add(value);
  scene.traverse((node) => {
    for (const material of [node.material].flat()) {
      if (!material) continue;
      Object.values(material).forEach(add);
      if (material.uniforms) Object.values(material.uniforms).forEach((u) => add(u?.value));
      if (material.userData.uniforms) Object.values(material.userData.uniforms).forEach((u) => add(u?.value));
    }
  });
  return found;
}

/**
 * Siapkan satu adegan sebelum pertama kali terlihat: shader disusun di belakang layar, tekstur dikirim ke kartu grafis
 * satu per satu di sela waktu luang, lalu satu bingkai digambar selagi belum ada yang melihat. Tanpa langkah ini
 * semuanya terjadi sekaligus tepat saat pengguna menggulir ke sana.
 * @param three keadaan kanvas dari useThree()
 */
export async function siapkan(three) {
  const { gl, scene, camera } = three;
  await tenang();
  const shaders = gl.compileAsync(scene, camera).catch(() => {});
  for (const texture of texturesOf(scene)) {
    await tenang();
    gl.initTexture(texture);
  }
  // paling lama empat detik: sebagian peramban tidak memberi tahu kapan shadernya selesai
  await Promise.race([shaders, new Promise((lanjut) => setTimeout(lanjut, 4000))]);
  await tenang();
  three.advance(performance.now());
}
