import { PMREMGenerator } from 'three'
import { calm } from './pace'

/**
 * Siapkan langit sebagai environment map untuk pantulan laut. Shader penyaringnya berat disusun, jadi putaran pertama hanya
 * mendaftarkannya lewat compileAsync (tanpa menggambar); sesudah siap barulah dipanggang. Halaman tidak ikut tertahan.
 */
export async function bakeSky(gl, sky) {
  const compiling = []
  let rehearsal = true
  const stand = new Proxy(gl, {
    get(r, key) {
      if (key === 'render' && rehearsal) return (what, camera) => void compiling.push(r.compileAsync(what, camera))
      const v = r[key]
      return typeof v === 'function' ? v.bind(r) : v
    },
    set(r, key, v) {
      r[key] = v
      return true
    },
  })
  const pmrem = new PMREMGenerator(stand)
  pmrem.fromEquirectangular(sky).dispose()
  await Promise.all(compiling)
  await calm()
  rehearsal = false
  const { texture } = pmrem.fromEquirectangular(sky)
  pmrem.dispose()
  return texture
}
