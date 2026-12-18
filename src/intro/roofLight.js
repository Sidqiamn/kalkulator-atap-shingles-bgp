// Latar animasi pembuka: permukaan atap shingles segi enam di malam hari, digambar langsung dengan WebGL yang ringan.
// Segi enamnya sebangun dengan titik huruf i pada logo. Cahaya yang lewat memperlihatkan susunannya, lalu di akhir
// baris-barisnya terangkat dari bawah ke atas dan halaman di baliknya terlihat.

const ROWS = 18; // baris terbanyak yang disediakan; di layar biasa terpakai 8 sampai 15

// Tiap baris shingles adalah satu pita dengan letaknya sendiri, jadi tidak ada pencarian baris di setiap titik layar.
// Baris atas digambar lebih dulu dan berada paling depan; kartu grafis melewati bagian baris bawah yang tertutup olehnya.
const VERTEX = /* glsl */ `
precision highp float;
attribute vec3 a;            // kiri..kanan, atas..bawah, nomor baris
uniform vec2 uRes;
uniform float uRow, uZoom, uLift, uRows;
varying vec2 vW;             // letak di permukaan atap, piksel
varying float vLift, vAbove; // geser baris ini dan baris di atasnya

float liftOf(float row) {
  const float SPREAD = .42;
  float delay = SPREAD * (1. - row / max(uRows - 1., 1.)); // baris terbawah berangkat lebih dulu
  float t = clamp((uLift - delay) / (1. - SPREAD), 0., 1.);
  t = t < .5 ? 4. * t * t * t : 1. - pow(2. - 2. * t, 3.) * .5;
  return -t * (row + 2.6) * uRow;
}
void main() {
  vec2 c = .5 * uRes;
  if (a.z < -.5) { // bidang penuh di paling belakang, untuk bayangan tepi atap di atas halaman
    vW = (a.xy * uRes - c) / uZoom + c;
    gl_Position = vec4(a.x * 2. - 1., 1. - a.y * 2., .9, 1.);
    return;
  }
  vLift = liftOf(a.z);
  vAbove = a.z > .5 ? liftOf(a.z - 1.) : 0.;
  float top = a.z > .5 ? a.z - 1. : -3.;
  vec2 p = vec2(a.x * uRes.x, mix(top, a.z + 1., a.y) * uRow + vLift); // layar penuh mendatar, dua baris tegak
  p.y = (p.y - c.y) * uZoom + c.y;
  vW = (p - c) / uZoom + c;
  gl_Position = vec4(p.x / uRes.x * 2. - 1., 1. - p.y / uRes.y * 2., a.z / 20. - .5, 1.);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec2 uRes, uLight;   // piksel
uniform float uRow, uPx;     // tinggi satu baris, piksel layar per piksel CSS
uniform float uWake, uReach, uPulse, uBeam, uCalm, uZoom, uLift, uTime, uIndex;
uniform vec2 uLowest;        // baris yang tepinya paling bawah saat ini dan gesernya
varying vec2 vW;
varying float vLift, vAbove;

const vec3 DEEP = vec3(.055, .110, .286);
const vec3 NAVY = vec3(.090, .176, .439);   // #172D70
const vec3 ROYAL = vec3(.149, .247, .569);  // #263F91
const vec3 GLOW = vec3(.36, .49, .86);
const vec3 GOLD = vec3(.961, .788, .157);   // #F5C928

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// tepi bawah satu baris: gigi berbentuk setengah segi enam beraturan. x = jarak dari tengah gigi, y = nomor gigi
vec2 tooth(float x, float row) {
  float s = x / (3.4641 * uRow) + .5 * mod(row, 2.);
  float u = (fract(s) - .5) * 3.4641;
  return vec2(clamp((1.1547 - abs(u)) / .57735, 0., 1.), floor(s));
}

void main() {
  vec2 w = vW;
  if (uIndex < -.5) {
    float line = (uLowest.x + tooth(w.x - .05 * uRow, uLowest.x).x) * uRow + uLowest.y;
    gl_FragColor = vec4(.02, .04, .12, 1.) * .5 * exp(-max(w.y - line, 0.) / uRow * 3.4) * smoothstep(1., .82, uLift);
    return;
  }
  float row = floor(uIndex + .5);
  vec2 tip = tooth(w.x, row);
  float edge = (row + tip.x) * uRow + vLift - w.y;
  if (edge < 0.) discard;
  // bayangan baris di atasnya jatuh sedikit ke kanan bawah
  float over = row > .5 ? (row - 1. + tooth(w.x - .05 * uRow, row - 1.).x) * uRow + vAbove : -1e5;

  vec2 p = (w - .5 * uRes) * uZoom + .5 * uRes;
  vec2 q = vec2(w.x, w.y - vLift);
  vec2 id = vec2(tip.y, row);
  float a = hash(id + 7.), b = hash(id + 31.);

  // kemiringan tiap lembar: menebal ke arah tepi bawah, dan tidak ada dua lembar yang persis sama
  vec3 n = normalize(vec3((a - .5) * .22, -.16 + (b - .5) * .16, 1.));
  float grain = hash(floor(q / (1.25 * uPx)));
  n.xy += (vec2(hash(floor(q / (1.6 * uPx)) + 3.), grain) - .5) * .3;

  // cahaya utama berada dekat di atas permukaan, jadi butiran dan tepi lembar tertangkap miring
  vec3 v = vec3(uLight - q, uRes.y * .34);
  float far = length(v.xy) / uRes.y;
  float lit = max(dot(normalize(n), normalize(v)), 0.) / (1. + far * far * uReach);
  lit = lit * uWake * 1.12;

  // denyut di belakang simbol atap, dan berkas 60 derajat yang menyapu bersama logo
  vec2 m = (p - .5 * uRes) / uRes.y;
  vec2 stage = m * vec2(uRes.y / min(uRes.x, uRes.y * 1.9), 1.) * vec2(1.7, 3.6);
  float calm = uCalm * exp(-dot(stage, stage)); // permukaan di belakang logo dibuat tenang supaya tulisannya bersih
  lit += uPulse * exp(-dot(m, m) * 7.) * (.7 + .3 * a);
  float along = (p.x * .866 + p.y * .5) / uRes.y - uBeam;
  lit += exp(-along * along * 26.) * .34 * step(-9., uBeam);

  float contact = exp(-max(w.y - over, 0.) / (.16 * uRow)) * (1. - .72 * calm);  // bayangan dari baris di atasnya
  float rim = smoothstep(1.9 * uPx, .3 * uPx, edge) * (1. - .8 * calm);
  lit *= 1. - .3 * calm;
  a = mix(a, .5, calm);
  b = mix(b, .5, calm);

  vec3 col = NAVY;
  col *= 1. + uWake * ((a - .5) * .10 + (grain - .5) * .07 - contact * .34);
  col = mix(col, ROYAL * (1. - contact * .5), min(lit, 1.) * (.82 + .36 * b));
  col += GLOW * lit * lit * .12 * (1. - contact);
  col += (GLOW * .5 + .02) * rim * lit * .75;
  col *= 1. - .24 * uWake * step(edge, 3.2 * uPx) * step(1.9 * uPx, edge) * .6 * (1. - calm);

  // butiran mineral yang berkilau sesaat ketika cahaya lewat di atasnya
  vec2 at = q / (3.2 * uPx);
  vec2 cell = floor(at);
  float seed = hash(cell + 11.);
  if (seed > .982) {
    float facet = pow(max(0., sin(seed * 431. + far * 9. - uTime * 1.3)), 26.);
    col += mix(vec3(.75, .84, 1.), GOLD, step(.55, hash(cell + 2.))) * smoothstep(.5, .18, length(at - cell - .5)) * facet * smoothstep(.05, .75, lit) * .9;
  }

  float r = length(m * vec2(.8, 1.));
  col = mix(col, mix(DEEP, col, .35), uWake * smoothstep(.45, 1.25, r) * .8);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 255.;
  gl_FragColor = vec4(col, 1.);
}`;

/** Hitungan yang sama dengan liftOf() di shader, dalam satuan tinggi baris. */
function liftOf(row, rows, lift) {
  const delay = 0.42 * (1 - row / Math.max(rows - 1, 1));
  let t = Math.min(1, Math.max(0, (lift - delay) / 0.58));
  t = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  return -t * (row + 2.6);
}

function compile(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

/**
 * @param canvas elemen kanvas penuh layar
 * @param forced true = tetap jalan walau tanpa kartu grafis (untuk pengujian)
 * @returns null bila WebGL tidak tersedia atau hanya ditiru prosesor; selain itu { state, draw, resize, coarser, dispose }
 */
export function createRoofLight(canvas, { forced = false } = {}) {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: !forced,
  });
  if (!gl) return null;
  const program = compile(gl);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (import.meta.env.DEV) for (const s of gl.getAttachedShaders(program)) console.error(gl.getShaderInfoLog(s));
    return null;
  }
  gl.useProgram(program);
  const strips = [];
  for (let row = -1; row < ROWS; row++) for (const [x, y] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) strips.push(x, y, row); // prettier-ignore
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(strips), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 0, 0);
  gl.enable(gl.DEPTH_TEST);
  const where = Object.fromEntries(
    ['uRes', 'uLight', 'uRow', 'uRows', 'uPx', 'uWake', 'uReach', 'uPulse', 'uBeam', 'uCalm', 'uZoom', 'uLift', 'uTime', 'uIndex', 'uLowest'].map((n) => [
      n,
      gl.getUniformLocation(program, n),
    ]),
  );

  // x dan y cahaya dalam pecahan layar
  const state = { x: 0.1, y: 1.1, wake: 0, reach: 5, pulse: 0, beam: -10, calm: 0, zoom: 1, lift: 0, time: 0 };
  let px = 1;
  let detail = 1;
  let last = [1, 1];

  const resize = (width, height) => {
    last = [width, height];
    // cukup tajam untuk butirannya, tetapi tidak lebih dari ±2 juta piksel supaya tetap mulus di layar besar
    px = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(2e6 / (width * height))) * detail;
    canvas.width = Math.round(width * px);
    canvas.height = Math.round(height * px);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const rowHeight = () => Math.max(Math.min(canvas.width / 8.5, canvas.height / 7), canvas.height / 14.5);

  const draw = () => {
    const { width, height } = canvas;
    gl.uniform2f(where.uRes, width, height);
    gl.uniform2f(where.uLight, state.x * width, state.y * height);
    gl.uniform1f(where.uRow, rowHeight());
    gl.uniform1f(where.uPx, px);
    for (const [name, value] of [
      ['uWake', state.wake],
      ['uReach', state.reach],
      ['uPulse', state.pulse],
      ['uBeam', state.beam],
      ['uCalm', state.calm],
      ['uZoom', state.zoom],
      ['uLift', state.lift],
      ['uTime', state.time],
    ])
      gl.uniform1f(where[name], value);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const tall = rowHeight();
    const rows = Math.min(ROWS, Math.floor(height / tall) + 1);
    gl.uniform1f(where.uRows, rows);
    for (let row = 0; row < rows; row++) {
      gl.uniform1f(where.uIndex, row);
      gl.drawArrays(gl.TRIANGLES, (row + 1) * 6, 6);
    }
    if (state.lift <= 0) return;
    let lowest = [0, -Infinity];
    for (let row = 0; row < rows; row++) {
      const moved = liftOf(row, rows, state.lift) * tall;
      if ((row + 1) * tall + moved > (lowest[0] + 1) * tall + lowest[1]) lowest = [row, moved];
    }
    gl.uniform2f(where.uLowest, ...lowest);
    gl.uniform1f(where.uIndex, -1);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  };

  /** Perangkat keberatan: gambar latarnya lebih kasar, gerakannya tetap mulus. */
  const coarser = () => {
    if (detail < 0.5) return;
    detail *= 0.7;
    resize(...last);
  };

  return { state, draw, resize, coarser, dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext() };
}
