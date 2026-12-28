// The keyboard of the first screen. It was photographed once: with all keys up, and every key lit and pressed.
// Here those photographs are put together, and the ball, its shadow and its jumps are worked out for every picture.
import data from './keys.json';
import tallBall from '../assets/keys/tall-ball.webp?url';
import tallHigh from '../assets/keys/tall-high.webp?url';
import tallKeys from '../assets/keys/tall-keys.webp?url';
import wideBall from '../assets/keys/wide-ball.webp?url';
import wideHigh from '../assets/keys/wide-high.webp?url';
import wideKeys from '../assets/keys/wide-keys.webp?url';

type V3 = [number, number, number];
type Part = [number, number, number, number, number, number] | 0; // x, y, width, height on the sheet, then x, y in the picture
type View = { cam: { pos: V3; right: V3; up: V3; fwd: V3; tan: number; w: number; h: number }; crop: number[]; sheet: number[]; lit: Part[]; down: Part[] };
export type Kind = 'wide' | 'tall';
export const KEYS = (data.keys as [string, number, number, number, string, string][]).map(([id, x, z, w, en, ar]) => ({ id, x, z, w, en, ar }));
export const keyAt = (id: string) => KEYS.findIndex((k) => k.id === id);
const VIEWS = { wide: data.wide, tall: data.tall } as unknown as Record<Kind, View>;
const FILES: Record<Kind, [string, string, string]> = { wide: [wideKeys, wideHigh, wideBall], tall: [tallKeys, tallHigh, tallBall] };

export const RATE = 60; // steps a second
const N = KEYS.length, R = 0.4, TOP = 1.02, DIP = 0.2;
const DOWN = 10, LIT = 10 + N;
export const ROW = 10 + N * 2; // the ball: place, turn, last place. Then how far every key is down, and how bright it is

/** The ball goes from key to key and presses each one. A hand that types fast gets quick, flat jumps. */
export class Ball {
  row = new Float32Array(ROW);
  steps = 0;
  /** The ball has come down on a key. */
  onHit: (key: number) => void = () => {};
  private p: V3;
  private q = [-0.275, -0.084, -0.024, 0.957];
  private queue: { key: number; t?: number }[] = [];
  private fly: { from: V3; key: number; at: number; n: number; g: number } | null = null;
  private on = keyAt('G');
  private hop = 0; // how often it has bounced on this key
  private hold = new Float32Array(N); // steps for which a key stays down
  private held = new Set<number>();
  constructor() { this.p = [KEYS[this.on].x, TOP, KEYS[this.on].z]; }
  /** A finger is on the key. */
  press(key: number) { this.held.add(key); this.hold[key] = 5; this.row[LIT + key] = 1; this.to(key); }
  release(key: number) { this.held.delete(key); }
  releaseAll() { this.held.clear(); }
  /** It comes down from outside, on the key where it was. */
  land() { const k = this.on; this.hold[k] = 4; this.row[LIT + k] = 1; this.jump(k, 0.27, (8 * 0.42) / (0.27 * 0.27)); this.hop = 1; }
  get still() { return !this.fly && !this.queue.length && this.row[DOWN + this.on] === 0; }
  /** Sends the ball. t is the length of the jump in seconds. */
  to(key: number, t?: number) { this.queue.push({ key, t }); if (this.queue.length > 3) this.queue.shift(); }
  private next() {
    const q = this.queue.shift()!, k = KEYS[q.key], far = Math.hypot(k.x - this.p[0], k.z - this.p[2]);
    this.hop = 0; const t = q.t ?? Math.max(0.12, Math.min(0.62, 0.25 + far * 0.036) / (1 + this.queue.length * 0.8)); this.jump(q.key, t, Math.min(52, 30 / (t * t)));
  }
  private jump(key: number, t: number, g: number) { this.fly = { from: [...this.p], key, at: 0, n: Math.max(6, Math.round(t * RATE)), g }; }
  step() {
    const r = this.row, p = this.p; this.steps++;
    r[7] = p[0]; r[8] = p[1]; r[9] = p[2];
    if (this.queue.length && (!this.fly || this.hop > 0 || (this.queue.length > 1 && this.fly.n - this.fly.at > 9))) this.next();
    const f = this.fly;
    if (f) {
      const k = KEYS[f.key], u = ++f.at / f.n, t = f.n / RATE, land = TOP - DIP * r[DOWN + f.key];
      p[0] = f.from[0] + (k.x - f.from[0]) * u; p[2] = f.from[2] + (k.z - f.from[2]) * u;
      p[1] = f.from[1] + (land - f.from[1]) * u + 0.5 * f.g * t * t * u * (1 - u);
      if (f.at >= f.n) {
        const again = this.hop > 0; this.fly = null; this.on = f.key;
        this.hold[f.key] = Math.max(this.hold[f.key], again ? 1 : 4); r[LIT + f.key] = Math.max(r[LIT + f.key], again ? 0.4 : 1);
        if (!again) this.onHit(f.key);
        const b = [[0.27, 0.42], [0.19, 0.17], [0.12, 0.05]][this.hop++]; if (b && !this.queue.length) this.jump(f.key, b[0], (8 * b[1]) / (b[0] * b[0]));
      }
    } else p[1] = TOP - DIP * r[DOWN + this.on];
    for (let i = 0; i < N; i++) {
      const down = this.held.has(i) || this.hold[i] > 0, d = DOWN + i, l = LIT + i; if (this.hold[i] > 0) this.hold[i]--;
      r[d] = down ? r[d] + (1 - r[d]) * 0.55 : r[d] < 0.01 ? 0 : r[d] * 0.78;
      if (this.held.has(i)) r[l] = 1; else if (!down) r[l] = r[l] < 0.01 ? 0 : r[l] * 0.968;
    }
    this.roll(p[0] - r[7], p[2] - r[9]);
    r[0] = p[0]; r[1] = p[1]; r[2] = p[2]; for (let i = 0; i < 4; i++) r[3 + i] = this.q[i];
  }
  private roll(dx: number, dz: number) {
    const q = this.q, d = Math.hypot(dx, dz);
    if (d > 0.002) { // it rolls the way it goes
      const a = (d / R) * 0.42, s = Math.sin(a / 2), x = (dz / d) * s, z = (-dx / d) * s, w = Math.cos(a / 2), [X, Y, Z, W] = q;
      q[0] = w * X + x * W - z * Y; q[1] = w * Y + z * X - x * Z; q[2] = w * Z + z * W + x * Y; q[3] = w * W - x * X - z * Z;
    } else { // at rest it turns the two slashes to the visitor
      const g = [-0.275, -0.084, -0.024, 0.957], s = q[0] * g[0] + q[1] * g[1] + q[2] * g[2] + q[3] * g[3] < 0 ? -1 : 1;
      for (let i = 0; i < 4; i++) q[i] += (g[i] * s - q[i]) * 0.09;
    }
    const n = Math.hypot(...q) || 1; for (let i = 0; i < 4; i++) q[i] /= n;
  }
}

// ---------- drawing
const corner = `#version 300 es
uniform vec4 to, from; uniform vec2 size; out vec2 uv, px;
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = from.xy + c * from.zw; px = to.xy + c * to.zw; gl_Position = vec4(px / size * vec2(2, -2) + vec2(-1, 1), 0, 1); }`;
const picture = `#version 300 es
precision highp float; uniform sampler2D tex; uniform float power; in vec2 uv, px; out vec4 o;
void main() { o = texture(tex, uv, -0.4) * power; }`;
// a sight line through every point of the picture, in the room where the keyboard was photographed
const room = `#version 300 es
precision highp float; uniform vec3 eye, right, up, fwd, now, then; uniform vec3 lens, place; uniform vec2 view; in vec2 uv, px; out vec4 o; const float R = 0.4;
vec3 ray(vec2 p) { vec2 q = (p - place.xy) / place.z + lens.xy; return normalize(fwd + right * (q.x - view.x * 0.5) * lens.z + up * (view.y * 0.5 - q.y) * lens.z); }`;
const shadow = `${room}
uniform sampler2D high; uniform vec2 crop;
void main() {
  vec3 d = ray(px); vec2 h = (px - place.xy) / place.z / crop, e = smoothstep(vec2(0), vec2(0.03), h) * smoothstep(vec2(0), vec2(0.03), 1. - h);
  if (d.y > -0.05) discard;
  float y = mix(-1.08, texture(high, clamp(h, 0., 1.)).r * 2. - 1.1, min(e.x, e.y));
  vec3 p = eye + d * ((y - eye.y) / d.y), c = now - p, l = normalize(vec3(-0.55, 1, 0.8));
  float a = dot(c, l), q = length(c - l * a), w = max(0.04, 0.3 * a); // the lamp is large, so the shadow softens with the distance
  float lamp = a < 0. ? 0. : min(1., 0.785 * R * R / (w * w)) * (1. - smoothstep(max(0., R - w) * 0.7, R + w, q));
  float n = length(c), sky = clamp(c.y / n, 0., 1.) * min(1., R * R / (n * n));
  o = vec4(0, 0, 0, 1. - pow(max(0., 1. - 0.72 * lamp - 0.25 * sky), 1. / 2.2));
}`;
const ball = `${room}
uniform sampler2D tex; uniform vec4 turn; uniform float top;
vec3 back(vec3 v) { vec3 t = 2. * cross(-turn.xyz, v); return v + turn.w * t + cross(-turn.xyz, t); }
void main() {
  vec3 d = ray(px); float grain = lens.z / place.z; vec4 sum = vec4(0);
  for (int i = 0; i < 7; i++) { // it moves a little within one picture, like in front of a real camera
    vec3 q = mix(then, now, 0.4 + 0.6 * (float(i) + 0.5) / 7.), c = q - eye; float b = dot(c, d), m = length(c - d * b), f = grain * b, on = clamp((R - m) / f + 0.5, 0., 1.);
    if (on <= 0.) continue;
    vec3 n = normalize(d * (b - sqrt(max(0., R * R - m * m))) - c), s = normalize(cross(d, vec3(0, 1, 0))), t = cross(s, d);
    vec3 col = texture(tex, vec2(0.5) + vec2(dot(n, s), -dot(n, t)) * 0.482).rgb, v = back(n);
    float g = v.z < 0. ? -1. : 1., k = 100. / 0.754, w = f / R * k; vec2 a = vec2(atan(v.x * g, abs(v.z)), asin(clamp(v.y, -1., 1.))) * k; // the two slashes, by the measures of the brand
    float x = a.x + 108.156 - (a.y + 50.) * 0.61803; x -= x > 77.26 ? 92.705 : 0.;
    float mark = smoothstep(-w, w, x) * smoothstep(-w, w, 61.803 - x) * smoothstep(-w, w, 50. - abs(a.y));
    col = mix(col, col * vec3(1.03, 0.36, 0.17), mark);
    col *= 1. - 0.5 * exp(-max(0., q.y - top) * 2.2) * smoothstep(0.1, -1., n.y); // the black keys take light away from below
    sum += vec4(col, 1) * on;
  }
  o = sum / 7.;
}`;

type Run = { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null };
const DONE = 0x91b1; // COMPLETION_STATUS_KHR
export class Picture {
  private g: WebGL2RenderingContext;
  private run: Record<'part' | 'shadow' | 'ball', Run>;
  private made: Promise<void>;
  private sets = new Map<Kind, Promise<WebGLTexture[]>>();
  private tex: WebGLTexture[] = [];
  private view = VIEWS.wide;
  /** Where the photograph lies: x, y, and how large one of its points is. */
  private place = [0, 0, 1];
  constructor(private canvas: HTMLCanvasElement) {
    const g = canvas.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true }); if (!g) throw new Error('no WebGL'); this.g = g;
    const make = (f: string): Run => {
      const p = g.createProgram()!, seen = new Map<string, WebGLUniformLocation | null>();
      for (const [k, s] of [[g.VERTEX_SHADER, corner], [g.FRAGMENT_SHADER, f]] as const) { const h = g.createShader(k)!; g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); }
      g.linkProgram(p);
      return { p, u: (n) => { if (!seen.has(n)) seen.set(n, g.getUniformLocation(p, n)); return seen.get(n)!; } };
    };
    this.run = { part: make(picture), shadow: make(shadow), ball: make(ball) }; this.made = this.wait();
    g.bindVertexArray(g.createVertexArray()); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  }
  /** The graphics card gets time to prepare the programs. Whoever asks for the result at once stops the whole page. */
  private async wait() {
    const g = this.g, all = Object.values(this.run).map((r) => r.p), later = g.getExtension('KHR_parallel_shader_compile');
    while (later && !g.isContextLost() && !all.every((p) => g.getProgramParameter(p, DONE))) await new Promise((r) => setTimeout(r, 12));
    for (const p of all) if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) ?? 'shader');
  }
  private async read(src: string, small = true) {
    const g = this.g, im = new Image(); im.src = src; await im.decode();
    const t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); if (small) g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, small ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return t;
  }
  /** Gets the photographs of a view. The first of them is on the page already. */
  async load(kind: Kind, still: string) {
    if (!this.sets.has(kind)) { const s = Promise.all([still, ...FILES[kind]].map((f, i) => this.read(f, i !== 2))); s.catch(() => this.sets.delete(kind)); this.sets.set(kind, s); }
    const tex = await this.sets.get(kind)!; await this.made; this.tex = tex; this.view = VIEWS[kind];
  }
  /** Fits the photograph into a box, standing on its lower edge. k is the number of points for each pixel of the page. */
  size(w: number, h: number, k: number, box: { x: number; y: number; w: number; h: number }) {
    const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k)); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    const c = this.view.crop, a = c[2] - c[0], b = c[3] - c[1], z = Math.min(box.w / a, box.h / b); this.place = [box.x + (box.w - a * z) / 2, box.y + box.h - b * z, z, k];
  }
  /** The key at a point of the stage, or -1. */
  hit(x: number, y: number) {
    const { cam: c, crop } = this.view, [X, Y, z] = this.place, k = (2 * c.tan) / c.h, a = ((x - X) / z + crop[0] - c.w / 2) * k, b = (c.h / 2 - (y - Y) / z - crop[1]) * k;
    const d = [0, 1, 2].map((i) => c.fwd[i] + c.right[i] * a + c.up[i] * b); if (d[1] > -0.05) return -1;
    const t = (0.6 - c.pos[1]) / d[1], px = c.pos[0] + d[0] * t, pz = c.pos[2] + d[2] * t; let best = -1, near = 0.16;
    KEYS.forEach((q, i) => { const e = Math.max(Math.abs(px - q.x) - q.w / 2, Math.abs(pz - q.z) - 0.5); if (e < near) { near = e; best = i; } });
    return best;
  }
  /** Where the ball is on the stage, and how large. */
  spot(rows: Float32Array): V3 {
    const { cam: c, crop } = this.view, [X, Y, z] = this.place, lens = (2 * c.tan) / c.h, d = [0, 1, 2].map((i) => rows[i] - c.pos[i]), dot = (a: V3) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], q = dot(c.fwd) * lens;
    return [X + (dot(c.right) / q + c.w / 2 - crop[0]) * z, Y + (c.h / 2 - dot(c.up) / q - crop[1]) * z, (R / q) * z];
  }
  draw(rows: Float32Array, at = 0) {
    const g = this.g, v = this.view, W = this.canvas.width, H = this.canvas.height, k = this.place[3] ?? 1, X = this.place[0] * k, Y = this.place[1] * k, z = this.place[2] * k, [x0, y0, x1, y1] = v.crop, c = v.cam;
    if (!this.tex.length) return;
    const r = (i: number) => rows[at + i], [base, keys, high, orb] = this.tex, part = this.run.part;
    const fill = (u: Run['u'], n: string, a: number, b: number, w: number, h: number) => g.uniform4f(u(n), a, b, w, h), put = () => g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(part.p); g.uniform2f(part.u('size'), W, H); g.uniform1f(part.u('power'), 1); g.bindTexture(g.TEXTURE_2D, base);
    fill(part.u, 'to', X, Y, (x1 - x0) * z, (y1 - y0) * z); fill(part.u, 'from', 0, 0, 1, 1); put();
    g.bindTexture(g.TEXTURE_2D, keys);
    const one = (q: Part, power: number) => {
      if (!q || power < 0.01) return;
      g.uniform1f(part.u('power'), power); fill(part.u, 'to', X + q[4] * z, Y + q[5] * z, q[2] * z, q[3] * z); fill(part.u, 'from', q[0] / v.sheet[0], q[1] / v.sheet[1], q[2] / v.sheet[0], q[3] / v.sheet[1]); put();
    };
    for (let i = 0; i < N; i++) one(v.lit[i], r(LIT + i) * (1 - r(DOWN + i)));
    for (let i = 0; i < N; i++) one(v.down[i], r(DOWN + i));
    // the ball and its shadow
    const now: V3 = [r(0), r(1), r(2)], then: V3 = [r(7), r(8), r(9)], lens = (2 * c.tan) / c.h;
    const see = (p: V3) => {
      const d = p.map((q, i) => q - c.pos[i]), dot = (a: V3) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], q = dot(c.fwd) * lens;
      return [X + (dot(c.right) / q + c.w / 2 - x0) * z, Y + (c.h / 2 - dot(c.up) / q - y0) * z, (R / q) * z * 1.05 + 2];
    };
    const use = ({ p, u }: Run) => {
      g.useProgram(p); g.uniform2f(u('size'), W, H); g.uniform3fv(u('eye'), c.pos); g.uniform3fv(u('right'), c.right); g.uniform3fv(u('up'), c.up); g.uniform3fv(u('fwd'), c.fwd); g.uniform3fv(u('now'), now); g.uniform3fv(u('then'), then);
      g.uniform3f(u('lens'), x0, y0, lens); g.uniform3f(u('place'), X, Y, z); g.uniform2f(u('view'), c.w, c.h); fill(u, 'from', 0, 0, 1, 1);
    };
    const s = this.run.shadow, b = this.run.ball, m = see(now), n = see(then), e = Math.max(m[2], n[2]), left = Math.min(m[0], n[0]) - e, top = Math.min(m[1], n[1]) - e;
    use(s); g.uniform2f(s.u('crop'), x1 - x0, y1 - y0); fill(s.u, 'to', 0, 0, W, H); g.bindTexture(g.TEXTURE_2D, high); put();
    use(b); fill(b.u, 'to', left, top, Math.max(m[0], n[0]) + e - left, Math.max(m[1], n[1]) + e - top); fill(b.u, 'turn', r(3), r(4), r(5), r(6)); g.uniform1f(b.u('top'), TOP); g.bindTexture(g.TEXTURE_2D, orb); put();
  }
}
