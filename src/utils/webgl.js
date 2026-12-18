let result;

/** WebGL 2 tersedia dan tidak sengaja dimatikan (?webgl=off memudahkan pengujian tampilan cadangan). */
export function hasWebGL() {
  if (result !== undefined) return result;
  try {
    const off = new URLSearchParams(window.location.search).get('webgl') === 'off';
    const canvas = document.createElement('canvas');
    const gl = off ? null : canvas.getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    result = Boolean(gl);
  } catch {
    result = false;
  }
  return result;
}
