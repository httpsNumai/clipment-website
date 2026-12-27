// Neon Valley, the made-up game of the first screen: the drawing (one shader) and the driving (60 steps a second).
// Every step is written down as a row of numbers. Drawing a row again gives the same picture again, and that is how the page replays a clip.

export const RATE = 60;
export const ROW = 18; // distance, time, x, tilt, shake, spark, spark x, speed, then three cars: x, z, colour
const NEAR = 0.457; // how far away the player's car is, on the road
const EDGE = 1.3;

const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 R;uniform float T,D,X,TILT,SHAKE,OFF;uniform vec2 SPARK;uniform vec3 CAR[3];
float sat(float x){return clamp(x,0.,1.);}
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=vec2(1.6*p.x+1.2*p.y,-1.2*p.x+1.6*p.y);a*=.5;}return s;}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float px(float d){return sat(.5-d*R.y*.5);}
vec3 rival(vec3 c,vec2 p,vec3 k,float sway){float z=k.y;vec2 o=vec2(k.x/z-sway*.05*z-sway*.128/z,.08-.32/z),q=(p-o)*z*1.05;
 c*=1.-.55*exp(-pow(length((q+vec2(0.,-.02))*vec2(1.,4.))*4.,2.));
 float w=box(vec2(abs(q.x)-.14,q.y-.045),vec2(.035,.03),.012);c=mix(c,vec3(.02,.02,.03),px(w/z));
 float b=box(q-vec2(0.,.12),vec2(.2,.08),.04),r=box(q-vec2(0.,.21),vec2(.13,.06),.04);vec3 col=k.z<.5?vec3(.12,.5,.7):k.z<1.5?vec3(.75,.45,.1):vec3(.62,.62,.68);
 c=mix(c,col*(.6+1.6*sat(q.y)),px(min(b,r)/z));c=mix(c,vec3(.06,.05,.14),px(box(q-vec2(0.,.215),vec2(.10,.032),.02)/z));
 float l=box(vec2(abs(q.x)-.14,q.y-.13),vec2(.045,.014),.01);c=mix(c,vec3(1.,.15,.2),px(l/z));c+=vec3(1.,.1,.2)*exp(-max(l,0.)*16.)*.35;return c;}
void main(){vec2 p=(gl_FragCoord.xy*2.-R)/R.y;p.x-=OFF;p+=SHAKE*.03*vec2(sin(T*91.),cos(T*77.));float hz=.08,sway=.12*sin(T*.5);
 vec3 c=mix(vec3(.98,.35,.45),vec3(.09,.03,.22),sat((p.y-hz)*1.15));c=mix(c,vec3(.03,.02,.10),sat((p.y-.7)*1.2));
 if(p.y>=hz){c+=step(.9975,h1(floor(p*170.)))*sat(p.y-.35)*1.4;
  vec2 s=p-vec2(-sway*.6,.42);float sd=length(s)-.36,cut=smoothstep(-.012,.012,sin(s.y*62.)+.35+s.y*3.6);c+=vec3(.9,.25,.4)*exp(-max(sd,0.)*3.5)*.55;c=mix(c,mix(vec3(1.,.22,.5),vec3(1.,.86,.35),sat(s.y*1.4+.5)),px(sd)*cut);
  if(p.y<hz+.42){float m=hz+.05+.30*fbm(vec2(p.x*2.1+9.+T*.02,1.))*smoothstep(.1,1.2,abs(p.x));c=mix(c,mix(vec3(.13,.04,.30),vec3(.35,.09,.45),sat((p.y-hz)*4.)),px((p.y-m)*.8));
  float m2=hz+.22*fbm(vec2(p.x*4.+3.+T*.05,7.))*smoothstep(.25,1.5,abs(p.x));c=mix(c,vec3(.055,.02,.15),px((p.y-m2)*.8));}
 }else{float y=hz-p.y,z=.32/y,x=(p.x+sway*y*.4)*z+sway*z*z*.05,zz=z+D,aa=z*.011;
  float gx=1.-smoothstep(0.,.03+aa*2.,abs(fract(x*1.2)-.5)/1.2),gz=1.-smoothstep(0.,.05+aa*z*2.2,abs(fract(zz*.8)-.5)/.8);c=vec3(.045,.012,.12)+vec3(.95,.15,.75)*max(gx,gz)*exp(-z*.09)*.85;
  float rd=abs(x)-.95,road=sat(.5-rd/aa*.5);vec3 rc=vec3(.05,.04,.09)+.02*step(.5,fract(zz*.4));rc+=vec3(1.,.9,.6)*(1.-smoothstep(0.,aa,abs(abs(x)-.32)-.018))*step(.5,fract(zz*.35))*exp(-z*.06);rc=mix(rc,vec3(.2,.95,1.),1.-smoothstep(0.,aa*1.4,abs(rd+.05)-.03));c=mix(c,rc,road);
  c+=vec3(.9,.25,.45)*exp(-y*7.)*.7+vec3(1.,.5,.4)*exp(-abs(p.x)*2.6)*.10;}
 for(int i=0;i<3;i++)if(CAR[i].y>=.46&&CAR[i].y<17.)c=rival(c,p,CAR[i],sway);
 {vec2 q=p-vec2(X,-.62+.004*sin(T*23.));float ca=cos(TILT),sa=sin(TILT);q=vec2(q.x*ca-q.y*sa,q.x*sa+q.y*ca);c*=1.-.6*exp(-pow(length((q+vec2(0.,.17))*vec2(1.,4.))*2.2,2.));
  float b=box(q+vec2(0.,.03),vec2(.30-.10*q.y,.085),.05),r=box(q-vec2(0.,.09),vec2(.23-.45*q.y,.075),.045),wng=box(q-vec2(0.,.075),vec2(.33,.012),.01),wh=box(vec2(abs(q.x)-.225,q.y+.125),vec2(.05,.045),.02);
  c=mix(c,vec3(.02,.02,.03),px(wh));c=mix(c,vec3(.95,.33,.12)*(.62+2.4*sat(q.y+.12)),px(r));c=mix(c,vec3(.10,.07,.22)+vec3(.7,.3,.5)*sat(q.y*3.-.1),px(box(q-vec2(0.,.10),vec2(.185-.4*q.y,.043),.03)));c=mix(c,vec3(.95,.33,.12)*(.55+3.*sat(q.y+.09)),px(b));c=mix(c,vec3(.12,.05,.06),px(box(q+vec2(0.,.075),vec2(.23,.026),.015)));c=mix(c,vec3(.98,.42,.2),px(wng));
  float l=box(vec2(abs(q.x)-.205,q.y+.005),vec2(.075,.012),.01);c=mix(c,vec3(1.,.75,.7),px(l));c+=vec3(1.,.12,.2)*exp(-max(l,0.)*24.)*.7;vec2 j=vec2(abs(q.x)-.1,q.y+.1);c+=vec3(.3,.75,1.)*exp(-dot(j,j)*2500.)*(1.2+.6*sin(T*40.));}
 for(int i=0;i<3;i++)if(CAR[i].y<.46)c=rival(c,p,CAR[i],sway);
 if(SPARK.x>.01){vec2 q=p-vec2(SPARK.y,-.6);float a=atan(q.y,q.x),d=length(q);c+=vec3(1.,.62,.25)*SPARK.x*(exp(-d*7.)*1.3+step(.72,ns(vec2(a*9.,T*3.)))*exp(-abs(d-(1.-SPARK.x)*.9)*9.)*1.1);}
 c*=1.-.065*dot(p,p);gl_FragColor=vec4(clamp(c,0.,1.),1.);}`;

export class Picture {
  private gl: WebGLRenderingContext;
  private at: Record<string, WebGLUniformLocation | null> = {};
  constructor(private canvas: HTMLCanvasElement, private offset: number) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) throw new Error('no WebGL');
    this.gl = gl;
    const prog = gl.createProgram()!;
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, code);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link');
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['R', 'T', 'D', 'X', 'TILT', 'SHAKE', 'OFF', 'SPARK', 'CAR']) this.at[n] = gl.getUniformLocation(prog, n);
  }
  lean(offset: number) { this.offset = offset; }
  get aspect() { return this.canvas.width / this.canvas.height; }
  size(w: number, h: number) {
    // Sharp enough, and never more work than a small graphics chip can do.
    const k = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_100_000 / Math.max(1, w * h)));
    const W = Math.max(2, Math.round(w * k)), H = Math.max(2, Math.round(h * k));
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; this.gl.viewport(0, 0, W, H); }
  }
  draw(s: Float32Array, o = 0) {
    const g = this.gl, u = this.at;
    g.uniform2f(u.R, this.canvas.width, this.canvas.height);
    g.uniform1f(u.OFF, this.offset * this.aspect);
    g.uniform1f(u.D, s[o] % 200);
    g.uniform1f(u.T, s[o + 1]);
    g.uniform1f(u.X, s[o + 2]);
    g.uniform1f(u.TILT, s[o + 3]);
    g.uniform1f(u.SHAKE, s[o + 4]);
    g.uniform2f(u.SPARK, s[o + 5], s[o + 6]);
    // far cars first, so that near ones cover them
    const cars = [0, 1, 2].map((i) => s.subarray(o + 8 + i * 3, o + 11 + i * 3)).sort((a, b) => b[1] - a[1]);
    g.uniform3fv(u.CAR, cars.flatMap((c) => [c[0], c[1], c[2]]));
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  /** What is on the canvas now, as a small picture. */
  still(s: Float32Array, o: number, w = 384, h = 216) {
    this.draw(s, o);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const W = this.canvas.width, H = this.canvas.height, k = Math.max(w / W, h / H) * (1 + Math.abs(this.offset));
    c.getContext('2d')!.drawImage(this.canvas, (w - W * k) / 2 + this.offset * W * k * -0.5, (h - H * k) / 2, W * k, H * k);
    return c.toDataURL('image/jpeg', 0.82);
  }
}

export type Moment = { at: number; kind: 'close' | 'crash' };
type Car = { x: number; z: number; v: number; vx: number; col: number; passed: boolean };

export class Drive {
  row = new Float32Array(ROW);
  steps = 0;
  aim: number | null = null; // where the visitor wants the car, or nobody
  limit = EDGE;
  onMoment: (m: Moment) => void = () => {};
  private seed = 7;
  private x = 0; private vx = 0; private dist = 0; private speed = 1; private shake = 0; private spark = 0; private sparkX = 0;
  private cars: Car[] = [];
  constructor() { for (let i = 0; i < 3; i++) this.cars.push(this.fresh(i, 5 + i * 4.6)); }
  private rnd() { this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff; return this.seed / 0x7fffffff; }
  private fresh(i: number, z: number): Car {
    const lane = [-0.6, 0, 0.6][Math.floor(this.rnd() * 3)], me = this.x * NEAR;
    // half of them come right at the player, that is what makes it a game
    return { x: this.rnd() < 0.5 ? Math.max(-0.62, Math.min(0.62, me + (this.rnd() - 0.5) * 0.3)) : lane, z, v: 2.3 + this.rnd() * 0.9, vx: 0, col: i, passed: false };
  }
  /** Where the car goes when nobody drives: past the next one, close by. */
  private self() {
    let next: Car | null = null;
    for (const c of this.cars) if (c.z > 0.5 && c.z < 7 && (!next || c.z < next.z)) next = c;
    if (!next) return Math.sin(this.steps / 140) * 0.4;
    const side = next.x > 0 ? -1 : 1;
    return (next.x + side * 0.43) / NEAR;
  }
  step() {
    const dt = 1 / RATE, goal = Math.max(-this.limit, Math.min(this.limit, this.aim ?? this.self()));
    const pull = this.aim === null ? 14 : 60;
    this.vx += ((goal - this.x) * pull - this.vx * (this.aim === null ? 7 : 13)) * dt;
    this.x += this.vx * dt;
    this.speed += (1 - this.speed) * dt * 1.1;
    this.shake *= 0.9; this.spark *= 0.955;
    this.dist += this.speed * 5 * dt;
    this.steps++;
    for (let i = 0; i < 3; i++) {
      const c = this.cars[i];
      c.z -= c.v * this.speed * dt; c.x += c.vx * dt; c.vx *= 0.96; if (c.v < 2.3) c.v += dt * 2.2;
      let d = c.x - this.x * NEAR;
      // while nobody drives, the others make room: near misses, but no crash
      if (this.aim === null && !c.passed && c.z < 2.4 && Math.abs(d) < 0.4) { c.x += (d < 0 ? -1 : 1) * dt * 1.1; d = c.x - this.x * NEAR; }
      if (!c.passed && c.z < 0.62) {
        c.passed = true;
        if (Math.abs(d) < 0.3) {
          const s = Math.sign(d) || 1;
          c.vx = s * 1.5; c.v = -1.6; this.vx -= s * 2.4; this.speed = 0.35; this.shake = 1; this.spark = 1; this.sparkX = this.x + s * 0.3;
          this.onMoment({ at: this.steps, kind: 'crash' });
        } else if (Math.abs(d) < 0.52) this.onMoment({ at: this.steps, kind: 'close' });
      }
      if (c.z < 0.2) { const far = Math.max(...this.cars.map((q) => q.z), 9); this.cars[i] = this.fresh(i, far + 2.6 + this.rnd() * 2.6); }
    }
    const r = this.row;
    r[0] = this.dist; r[1] = this.steps * dt; r[2] = this.x; r[3] = Math.max(-0.12, Math.min(0.12, this.vx * 0.035)); r[4] = this.shake; r[5] = this.spark; r[6] = this.sparkX; r[7] = this.speed;
    this.cars.forEach((c, i) => { r[8 + i * 3] = c.x; r[9 + i * 3] = c.z; r[10 + i * 3] = c.col; });
  }
}
