import {
  Camera, ClampToEdgeWrapping, DefaultLoadingManager, GLSL3, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, NoColorSpace, PlaneGeometry,
  RawShaderMaterial, RedFormat, Scene, SRGBColorSpace, Texture, Vector2, WebGLRenderTarget,
} from 'three'

/**
 * Muat gambar sebagai tekstur GPU. Dekode berjalan di luar thread utama (ImageBitmap) supaya halaman tidak tersendat,
 * data satu kanal disimpan sebagai R8 (seperempat memori RGBA), dan ukuran dibatasi kemampuan perangkat.
 */
export async function loadImageTexture(url, { data = false, mipmaps = true, maxSize = 8192, anisotropy = 1, manager = DefaultLoadingManager, signal } = {}) {
  manager?.itemStart(url)
  try {
    const res = await fetch(url, { signal })
    if (!res.ok) throw new Error(`${res.status} ${url}`)
    const image = await decode(await res.blob(), maxSize)
    const t = new Texture(image)
    t.flipY = false // baris pertama gambar = sisi utara
    t.wrapS = t.wrapT = ClampToEdgeWrapping
    t.magFilter = LinearFilter
    t.minFilter = mipmaps ? LinearMipmapLinearFilter : LinearFilter
    t.generateMipmaps = mipmaps
    t.anisotropy = anisotropy
    t.colorSpace = data ? LinearSRGBColorSpace : SRGBColorSpace
    if (data) {
      t.format = RedFormat
      t.unpackAlignment = 1
    }
    t.needsUpdate = true
    return t
  } catch (e) {
    if (e.name !== 'AbortError') manager?.itemError(url)
    throw e
  } finally {
    manager?.itemEnd(url)
  }
}

async function decode(blob, maxSize) {
  const opt = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }
  try {
    const full = await createImageBitmap(blob, opt)
    const k = Math.max(full.width, full.height) / maxSize
    if (k <= 1) return full
    const f = 2 ** Math.ceil(Math.log2(k)) // kelipatan dua: baris pengaman antar bidang tetap utuh
    const small = await createImageBitmap(full, {
      ...opt, resizeWidth: Math.round(full.width / f), resizeHeight: Math.round(full.height / f), resizeQuality: 'high',
    })
    full.close()
    return small
  } catch {
    // peramban lama tanpa opsi ImageBitmap
    const img = new Image()
    img.src = URL.createObjectURL(blob)
    await img.decode()
    URL.revokeObjectURL(img.src)
    return img
  }
}

/**
 * Gambar berisi tiga bidang abu-abu yang ditumpuk -> satu tekstur berkanal RGB, dibuat sekali di kartu grafis. Nilainya sama persis,
 * tetapi shader cukup membaca satu kali, bukan tiga kali, untuk setiap piksel di setiap frame.
 */
export function packPlanes(gl, src, [rows, guard], anisotropy) {
  const stride = Math.round(src.image.height / 3)
  const g = Math.round((stride * guard) / (rows + 2 * guard))
  const target = new WebGLRenderTarget(src.image.width, stride - 2 * g, {
    depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, anisotropy, colorSpace: NoColorSpace,
  })
  const material = new RawShaderMaterial({
    glslVersion: GLSL3,
    depthTest: false,
    depthWrite: false,
    uniforms: { t: { value: src }, g: { value: new Vector2(g, stride) } },
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `precision highp float; precision highp int;
uniform sampler2D t; uniform vec2 g; out vec4 o;
float at(ivec2 p, int i) { return texelFetch(t, ivec2(p.x, p.y + int(g.x) + i * int(g.y)), 0).r; }
void main() { ivec2 p = ivec2(gl_FragCoord.xy); o = vec4(at(p, 0), at(p, 1), at(p, 2), 1.0); }`,
  })
  const scene = new Scene()
  const quad = new Mesh(new PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  scene.add(quad)
  const before = gl.getRenderTarget()
  gl.setRenderTarget(target)
  gl.render(scene, new Camera())
  gl.setRenderTarget(before)
  quad.geometry.dispose()
  material.dispose()
  disposeTexture(src)
  target.texture.userData.target = target
  return target.texture
}

export function disposeTexture(t) {
  if (!t) return
  t.image?.close?.()
  if (t.userData.target) t.userData.target.dispose()
  else t.dispose()
}
