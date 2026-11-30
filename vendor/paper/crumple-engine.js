/* crumple-engine.js
   WebGL2 crumpled-paper renderer, adapted for a plain browser component from
   the free "CrumpledPaper Reveal" component by Matthias Ölschlegel (Mattoel).
   The crumple keyframes are precomputed data; the renderer here is a vanilla
   adaptation of that engine. See CREDITS.md.
   ------------------------------------------------------------------------- */

function U(e, t, n) {
  return t in e ? Object.defineProperty(e, t, {
    value: n,
    enumerable: !0,
    configurable: !0,
    writable: !0
  }) : e[t] = n, e
}

function _e(e) {
  let t = e | 0;
  return () => {
    t = t + 1831565813 | 0;
    let e = Math.imul(t ^ t >>> 15, 1 | t);
    return e = e + Math.imul(e ^ e >>> 7, 61 | e) ^ e, ((e ^ e >>> 14) >>> 0) / 4294967296
  }
}

function* Z(e, t) {
  let n = e.length,
    r = 1 / 0,
    i = 1 / 0,
    a = -1 / 0,
    o = -1 / 0;
  for (let s = 0; s < n; s++) e[s] < r && (r = e[s]), t[s] < i && (i = t[s]), e[s] > a && (a = e[s]), t[s] > o && (o = t[s]);
  let s = Math.max(a - r, o - i, 1e-6) * 20,
    c = e.concat([r - s, r + s * 2, r - s]),
    l = t.concat([i - s, i - s, i + s * 2]),
    u = [],
    d = [],
    f = [],
    p = [],
    m = [],
    h = [],
    g = [],
    _ = Math.max(1, Math.round(Math.sqrt(n) / 1.6)),
    v = (a - r) / _ || 1,
    y = (o - i) / _ || 1,
    b = [];
  for (let e = 0; e < _ * _; e++) b.push([]);
  let x = (e, t, n) => {
    let a = c[e],
      o = l[e],
      s = c[t],
      x = l[t],
      S = c[n],
      C = l[n],
      w = 2 * (a * (x - C) + s * (C - o) + S * (o - x)) || 1e-12,
      T = ((a * a + o * o) * (x - C) + (s * s + x * x) * (C - o) + (S * S + C * C) * (o - x)) / w,
      E = ((a * a + o * o) * (S - s) + (s * s + x * x) * (a - S) + (S * S + C * C) * (s - a)) / w,
      D = (a - T) * (a - T) + (o - E) * (o - E),
      O = u.length;
    u.push(e), d.push(t), f.push(n), p.push(T), m.push(E), h.push(D), g.push(1);
    let k = Math.sqrt(D),
      A = Math.max(0, Math.floor((T - k - r) / v)),
      j = Math.min(_ - 1, Math.floor((T + k - r) / v)),
      M = Math.max(0, Math.floor((E - k - i) / y)),
      N = Math.min(_ - 1, Math.floor((E + k - i) / y));
    for (let e = M; e <= N; e++)
      for (let t = A; t <= j; t++) b[e * _ + t].push(O)
  };
  x(n, n + 1, n + 2);
  let S = [],
    C = [],
    w = [];
  for (let e = 0; e < n; e++) {
    e % 64 == 63 && (yield);
    let t = c[e],
      n = l[e],
      a = Math.min(_ - 1, Math.max(0, Math.floor((t - r) / v))),
      o = b[Math.min(_ - 1, Math.max(0, Math.floor((n - i) / y))) * _ + a];
    S.length = 0;
    let s = 0;
    for (let e = 0; e < o.length; e++) {
      let r = o[e];
      if (!g[r]) continue;
      o[s++] = r;
      let i = t - p[r],
        a = n - m[r];
      i * i + a * a <= h[r] && S.push(r)
    }
    o.length = s, C.length = 0, w.length = 0;
    for (let e of S) {
      g[e] = 0;
      let t = u[e],
        n = d[e],
        r = f[e];
      C.push(t, n, r), w.push(n, r, t)
    }
    let T = C.length;
    for (let t = 0; t < T; t++) {
      let n = C[t],
        r = w[t],
        i = !1;
      for (let e = 0; e < T; e++)
        if (e !== t && C[e] === r && w[e] === n) {
          i = !0;
          break
        } i || x(n, r, e)
    }
  }
  let T = [];
  for (let e = 0; e < u.length; e++) {
    if (!g[e]) continue;
    let t = u[e],
      r = d[e],
      i = f[e];
    t < n && r < n && i < n && T.push(t, r, i)
  }
  return T
}

function* ve(e, t, n) {
  let r = e * t,
    i = 0,
    a = new Float32Array(r),
    o = new Float32Array(r),
    s = new Float32Array(r),
    c = new Float32Array(r),
    l = _e(n),
    u = Math.max(e, t),
    d = u / 640,
    f = [];
  for (let n = 0; n < 6; n++) f.push([l() * e, l() * t, (.12 + .2 * l()) * u, .7 + 1.5 * l()]);
  let p = (e, t) => {
      let n = .4;
      for (let r of f) {
        let i = e - r[0],
          a = t - r[1];
        n += r[3] * Math.exp(-(i * i + a * a) / (r[2] * r[2]))
      }
      return n
    },
    m = 0;
  for (let n = 0; n < 400; n++) m += p(l() * e, l() * t);
  m /= 400;
  let h = (n, r) => p(Math.min(e, Math.max(0, n)), Math.min(t, Math.max(0, r))) / m,
    g = 1;
  for (let n = 0; n < 400; n++) g = Math.max(g, h(l() * e, l() * t));
  g *= 1.25;
  let _ = function*(n, r, f, p, m, _) {
    let v = u * .12,
      y = -v,
      b = -v,
      x = e + 2 * v,
      S = t + 2 * v,
      C = Math.sqrt(x * S / n),
      w = (e, t) => f ? h(e, t) : 1,
      T = .6 * C,
      E = T / Math.sqrt(f ? g : 1),
      D = Math.ceil(x / E) + 1,
      O = Math.ceil(S / E) + 1,
      k = Array(D * O),
      A = [],
      j = [],
      M = 0;
    for (; A.length < n && M < n * 40;) {
      M++, M % 512 == 0 && (yield);
      let e = y + l() * x,
        t = b + l() * S,
        n = w(e, t);
      if (f && l() * g > n) continue;
      let r = T / Math.sqrt(n),
        i = Math.floor((e - y) / E),
        a = Math.floor((t - b) / E),
        o = Math.ceil(r / E),
        s = !0;
      for (let n = Math.max(0, a - o); s && n <= Math.min(O - 1, a + o); n++)
        for (let a = Math.max(0, i - o); a <= Math.min(D - 1, i + o); a++) {
          let i = k[n * D + a];
          if (i) {
            for (let n of i) {
              let i = A[n] - e,
                a = j[n] - t;
              if (i * i + a * a < r * r) {
                s = !1;
                break
              }
            }
            if (!s) break
          }
        }
      if (!s) continue;
      let c = a * D + i;
      (k[c] || (k[c] = [])).push(A.length), A.push(e), j.push(t)
    }
    yield;
    let N = A.length,
      P = new Float32Array(N);
    for (let e = 0; e < N; e++) P[e] = (l() * 2 - 1) * r * (C / Math.sqrt(w(A[e], j[e])));
    let F = yield* Z(A, j);
    yield;
    let I = F.length / 3,
      L = new Float32Array(I),
      ee = new Float32Array(I);
    for (let n = 0; n < I; n++) {
      let r = F[n * 3],
        s = F[n * 3 + 1],
        c = F[n * 3 + 2],
        l = A[r],
        u = j[r],
        d = A[s],
        f = j[s],
        p = A[c],
        m = j[c],
        h = (d - l) * (m - u) - (p - l) * (f - u);
      if (Math.abs(h) < 1e-9) continue;
      let g = P[s] - P[r],
        _ = P[c] - P[r],
        v = (g * (m - u) - _ * (f - u)) / h,
        y = (_ * (d - l) - g * (p - l)) / h;
      L[n] = v, ee[n] = y;
      let b = Math.min(u, f, m),
        x = Math.max(u, f, m),
        S = Math.max(0, Math.ceil(b - .5)),
        C = Math.min(t - 1, Math.ceil(x - .5) - 1);
      for (let t = S; t <= C; t++) {
        let n = t + .5,
          r = 1 / 0,
          s = -1 / 0;
        for (let e = 0; e < 3; e++) {
          let t = e === 0 ? l : e === 1 ? d : p,
            i = e === 0 ? u : e === 1 ? f : m,
            a = e === 0 ? d : e === 1 ? p : l,
            o = e === 0 ? f : e === 1 ? m : u;
          if (i > o || i === o && t > a) {
            let e = t,
              n = i;
            t = a, i = o, a = e, o = n
          }
          if (n < i || n >= o) continue;
          let c = t + (n - i) * (a - t) / (o - i);
          c < r && (r = c), c > s && (s = c)
        }
        if (!(s > r)) continue;
        let c = Math.max(0, Math.ceil(r - .5)),
          h = Math.min(e - 1, Math.ceil(s - .5) - 1);
        i += h - c + 8;
        let g = t * e + c;
        for (let e = c; e <= h; e++, g++) a[g] += v, o[g] += y;
        i > Le && (i = 0, yield)
      }
    }
    if (m <= 0) return;
    yield;
    let R = /* @__PURE__ */ new Map,
      z = p * d,
      B = Math.max(.55, p * .42 * d),
      te = 1.5 * r;
    for (let n = 0; n < I; n++)
      for (let r = 0; r < 3; r++) {
        let a = F[n * 3 + r],
          o = F[n * 3 + (r + 1) % 3],
          u = a < o ? a * N + o : o * N + a,
          f = R.get(u);
        if (f === void 0) {
          R.set(u, n * 3 + r);
          continue
        }
        R.delete(u);
        let p = Math.floor(f / 3),
          h = f % 3,
          g = F[p * 3 + (h + 2) % 3],
          v = A[a],
          y = j[a],
          b = A[o],
          x = j[o];
        if (Math.max(v, b) < -z || Math.min(v, b) > e + z || Math.max(y, x) < -z || Math.min(y, x) > t + z) continue;
        let S = b - v,
          C = x - y,
          w = Math.hypot(S, C);
        if (w < 1e-6) continue;
        let T = -C / w,
          E = S / w;
        (A[g] - v) * T + (j[g] - y) * E > 0 && (T = -T, E = -E);
        let D = (L[n] - L[p]) * T + (ee[n] - ee[p]) * E,
          O = Math.min(1.5, Math.abs(D) / te);
        if (O < .04) continue;
        let k = D < 0 ? 1 : -1,
          M = k * O * m,
          P = k > 0 && _ > 0 && l() < .45 ? _ * Math.min(1, Math.max(0, (O - .5) * 2)) : 0,
          I = Math.ceil(w / (22 * d)) + 2,
          V = [];
        for (let e = 0; e < I; e++) V.push(l());
        let ne = 1 / (w * w),
          H = Math.abs(S) >= Math.abs(C),
          U = z + 1.5,
          re = U / (H ? Math.abs(S) / w : Math.abs(C) / w),
          W = Math.max(0, Math.floor((H ? Math.min(v, b) : Math.min(y, x)) - U)),
          G = Math.min((H ? e : t) - 1, Math.ceil((H ? Math.max(v, b) : Math.max(y, x)) + U));
        for (let n = W; n <= G; n++) {
          let r = n + .5,
            a = H ? (r - v) / S : (r - y) / C;
          a = a < 0 ? 0 : a > 1 ? 1 : a;
          let o = H ? y + C * a : v + S * a,
            l = Math.max(0, Math.floor(o - re)),
            u = Math.min((H ? t : e) - 1, Math.ceil(o + re));
          i += u - l + 4, i > Le && (i = 0, yield);
          for (let t = l; t <= u; t++) {
            let r = H ? n : t,
              i = H ? t : n,
              a = r + .5,
              o = i + .5,
              l = ((a - v) * S + (o - y) * C) * ne;
            l = l < 0 ? 0 : l > 1 ? 1 : l;
            let u = a - (v + S * l),
              f = o - (y + C * l),
              p = Math.sqrt(u * u + f * f);
            if (p >= z + .5) continue;
            let m = 1 - p / (z + .5);
            m *= m;
            let h = i * e + r,
              g = l * (I - 1),
              _ = Math.min(I - 2, Math.floor(g)),
              b = g - _;
            b = b * b * (3 - 2 * b);
            let x = V[_] * (1 - b) + V[_ + 1] * b,
              T = Math.min(1, Math.min(l, 1 - l) * w / (7 * d));
            if (s[h] += M * m * (.4 + .6 * x) * (.35 + .65 * T), P > 0 && p < B + 1.5) {
              let e = Math.min(1, Math.max(0, (x - .3) / .45)),
                t = (u * C - f * S) / w,
                n = (V[(_ + 1) % I] - .5) * 1.2 * d * Math.sin(b * 3.1416),
                r = Math.abs(t - n);
              if (r >= B + .5) continue;
              let i = P * e * e * (3 - 2 * e) * T * (1 - r / (B + .5));
              i > c[h] && (c[h] = i)
            }
          }
        }
      }
  };
  yield, yield* _(16, .05, !1, 1.7, .85, .8), yield* _(80, .075, !1, 1.4, .7, .5), yield* _(380, .09, !0, 1.1, .32, .15), yield* _(1400, .075, !0, .9, .14, 0), yield;
  let v = new Uint8Array(r * 4);
  for (let e = 0; e < r; e++) {
    e % 8192 == 8191 && (yield);
    let t = Math.max(-1, Math.min(1, a[e] * 2)),
      n = Math.max(-1, Math.min(1, -o[e] * 2)),
      r = Math.max(-1, Math.min(1, s[e]));
    v[e * 4] = Math.round((t * .5 + .5) * 255), v[e * 4 + 1] = Math.round((n * .5 + .5) * 255), v[e * 4 + 2] = Math.round((r * .5 + .5) * 255), v[e * 4 + 3] = Math.round(Math.min(1, c[e]) * 255)
  }
  return v
}

function ye(e, t, n) {
  let r = e.createProgram();
  for (let [i, a] of [
      [e.VERTEX_SHADER, t],
      [e.FRAGMENT_SHADER, n]
    ]) {
    let t = e.createShader(i);
    e.shaderSource(t, a), e.compileShader(t), e.attachShader(r, t)
  }
  return e.linkProgram(r), r
}

function be(e, t) {
  if (!e.getProgramParameter(t, e.LINK_STATUS)) {
    let n = (e.getAttachedShaders(t) || []).map(t => e.getShaderInfoLog(t) || ``).join(`
`);
    throw Error((e.getProgramInfoLog(t) || `link`) + `
` + n)
  }
  let n = {},
    r = e.getProgramParameter(t, e.ACTIVE_UNIFORMS);
  for (let i = 0; i < r; i++) {
    let r = e.getActiveUniform(t, i);
    r && (n[r.name] = e.getUniformLocation(t, r.name))
  }
  return {
    p: t,
    u: n
  }
}

function xe(e) {
  return [ye(e, Re, ze), ye(e, Be, Ve), ye(e, He, Ue), ye(e, He, We)]
}
async function Se(e, t) {
  let n = e.getContext(`webgl2`, Ge);
  if (!n) throw Error(`WebGL2 unavailable`);
  let r = xe(n),
    i = n.getExtension(`KHR_parallel_shader_compile`);
  if (i) {
    let e = Date.now(),
      t = () => r.every(e => n.getProgramParameter(e, i.COMPLETION_STATUS_KHR) !== !1);
    for (; !t() && Date.now() - e < 4e3;) await new Promise(e => setTimeout(e, 8))
  }
  return new Ke(e, t, {
    gl: n,
    programs: r
  })
}

function Ce(e, t) {
  if (!e || typeof e != `string`) return t;
  let n = e.trim();
  if (n[0] === `#`) {
    let e = n.slice(1);
    (e.length === 3 || e.length === 4) && (e = e.split(``).map(e => e + e).join(``));
    let r = parseInt(e.slice(0, 2), 16) / 255,
      i = parseInt(e.slice(2, 4), 16) / 255,
      a = parseInt(e.slice(4, 6), 16) / 255,
      o = e.length >= 8 ? parseInt(e.slice(6, 8), 16) / 255 : 1;
    return [r, i, a, o].some(e => Number.isNaN(e)) ? t : [r, i, a, o]
  }
  let r = n.match(/rgba?\(([^)]+)\)/i);
  if (r) {
    let e = r[1].split(/[\s,/]+/).filter(Boolean).map(e => parseFloat(e));
    if (e.length >= 3) return [e[0] / 255, e[1] / 255, e[2] / 255, e.length > 3 ? e[3] : 1]
  }
  return t
}

const Le = 6e3, Re = `#version 300 es
in vec3 aPos; in vec3 aNormal; in vec2 aRest; in float aAO;
uniform vec2 uHalf; uniform vec2 uCenter; uniform float uD;
out vec3 vPos; out vec3 vNormal; out vec2 vRest; out float vAO;
void main(){
  vPos=aPos; vNormal=aNormal; vRest=aRest; vAO=aAO;
  // straight-down camera above each sheet: z = 0 maps exactly onto the css layout
  float k = uD/(uD - aPos.z);
  vec2 s = uCenter + (aPos.xy - uCenter)*k;
  gl_Position = vec4(s/uHalf, -aPos.z/uD, 1.0);
}`, ze = `#version 300 es
precision highp float;
in vec3 vPos; in vec3 vNormal; in vec2 vRest; in float vAO;
uniform sampler2D uImage; uniform sampler2D uCrease;
uniform vec4 uCover; uniform vec4 uInset; uniform float uHasImage; uniform vec3 uPaper;
uniform vec3 uKey; uniform vec3 uFill; uniform vec3 uRake;
uniform float uRakeAmt; uniform float uGloss; uniform float uGrain; uniform float uCrumple;
uniform vec3 uEye; uniform vec2 uSheetPx; uniform vec4 uRadii; uniform float uShow;
uniform float uCreaseAmt; uniform float uCrack; uniform vec2 uFlip; uniform float uImgFade;
uniform vec3 uKeyD; uniform float uFoldAmt; uniform vec4 uLetter; uniform float uLetterTilt;
out vec4 outColor;

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
vec3 toLinear(vec3 c){ return pow(max(c,0.0), vec3(2.2)); }
vec3 toSRGB(vec3 c){ return pow(max(c,0.0), vec3(1.0/2.2)); }
float lightAt(vec3 n){
  return max(dot(n,uKey),0.0)*0.78 + max(dot(n,uFill),0.0)*0.14 + 0.16 + 0.2*(n.z*0.5+0.5);
}

void main(){
  // rounded corners (per corner radius, sheet pixels)
  vec2 sp = (vRest-0.5)*uSheetPx;
  float r = sp.x < 0.0 ? (sp.y > 0.0 ? uRadii.x : uRadii.w) : (sp.y > 0.0 ? uRadii.y : uRadii.z);
  vec2 q = abs(sp) - (0.5*uSheetPx - vec2(r));
  float sd = length(max(q,0.0)) + min(max(q.x,q.y),0.0) - r;
  float aa = clamp(0.5 - sd, 0.0, 1.0);
  if (aa <= 0.0) discard;

  vec3 n = normalize(vNormal);
  bool front = gl_FrontFacing;
  if (!front) n = -n;
  vec3 nG = n;

  // crease map through a cotangent frame (works flat and crumpled)
  vec2 cuv = vec2(vRest.x, 1.0 - vRest.y);
  cuv = mix(cuv, 1.0 - cuv, uFlip);
  vec4 cm = texture(uCrease, cuv);
  vec2 slope = (cm.rg * 2.0 - 1.0) * 0.5 * mix(vec2(1.0), vec2(-1.0), uFlip) * uCreaseAmt;
  float fold = (cm.b * 2.0 - 1.0) * uFoldAmt * (front ? 1.0 : -1.0);
  float crack = cm.a * uCrack;

  // letter folds (made before the crumple): valley folds with a rounded bend, the outer panels
  // rise a little; a thin groove holds shadow and the lip above it catches the light
  float lf = 0.0;
  float lip = 0.0;
  if (uLetter.x > 0.5) {
    float yy = vRest.y * uSheetPx.y;
    float xx = (vRest.x - 0.5) * uSheetPx.x;
    float tw = max(fwidth(yy), 0.35);
    float s1 = yy - (uLetter.y * uSheetPx.y + xx * uLetterTilt);
    float s2 = yy - (uLetter.z * uSheetPx.y - xx * uLetterTilt * 0.7);
    float wob = vnoise(vec2(xx * 0.05, 3.7)) * 0.6 + 0.4;
    float l1 = 1.0 - smoothstep(0.15 * tw, 0.9 * tw + 0.35, abs(s1));
    float b1 = smoothstep(-2.5, 2.5, s1) * 2.0 - 1.0;
    lip = (1.0 - smoothstep(0.0, 1.6 * tw + 0.8, abs(s1 - 1.4 * tw - 0.6)));
    if (uLetter.x < 1.5) {
      slope.y += b1 * uLetter.w;
      lf = l1 * wob;
    } else {
      float l2 = 1.0 - smoothstep(0.15 * tw, 0.9 * tw + 0.35, abs(s2));
      float b2 = smoothstep(-2.5, 2.5, s2);
      slope.y += (b1 * 0.5 - 0.5) * uLetter.w + b2 * uLetter.w;
      lf = max(l1, l2) * wob;
      lip = max(lip, 1.0 - smoothstep(0.0, 1.6 * tw + 0.8, abs(s2 - 1.4 * tw - 0.6)));
    }
  }
  vec2 pert = -slope;
  vec3 dp1 = dFdx(vPos), dp2 = dFdy(vPos);
  vec2 du1 = dFdx(vRest), du2 = dFdy(vRest);
  vec3 dp2perp = cross(dp2, n), dp1perp = cross(n, dp1);
  vec3 T = dp2perp * du1.x + dp1perp * du2.x;
  vec3 B = dp2perp * du1.y + dp1perp * du2.y;
  float invmax = inversesqrt(max(max(dot(T,T), dot(B,B)), 1e-20));
  n = normalize(n + (T * pert.x + B * pert.y) * invmax * (front ? 1.0 : -1.0));

  // paper fibre grain
  vec2 gp = vRest*uSheetPx*0.9;
  float grain = (vnoise(gp*0.55)*0.6 + vnoise(gp*1.7+17.0)*0.4) - 0.5;

  // albedo: printed image on the front, paper (with a faint show-through) on the back
  vec2 img = vec2((vRest.x-uInset.x)/(uInset.z-uInset.x), ((1.0-vRest.y)-uInset.y)/(uInset.w-uInset.y));
  // anti-aliased edge of the printed area (sheet pixel space)
  vec2 pp = vec2(vRest.x, 1.0-vRest.y) * uSheetPx;
  vec2 r0 = uInset.xy * uSheetPx, r1 = uInset.zw * uSheetPx;
  vec2 dd = max(r0 - pp, pp - r1);
  float dimg = max(dd.x, dd.y);
  float inImg = clamp(0.5 - dimg / max(fwidth(dimg), 1e-4), 0.0, 1.0) * uHasImage * uImgFade;
  vec3 paper = toLinear(uPaper);
  vec3 albedo = paper;
  if (front) {
    vec3 ic = toLinear(texture(uImage, uCover.xy + clamp(img,0.0,1.0)*uCover.zw).rgb);
    albedo = mix(paper, ic, inImg);
    // ink cracks and worn fibres along the folds show the paper through the print
    float wht = crack + max(fold, 0.0) * 0.015 + lf * 0.16 * uFoldAmt;
    albedo = mix(albedo, paper * 1.02, clamp(wht, 0.0, 0.6) * inImg);
  } else {
    vec2 mimg = vec2(1.0-img.x, img.y);
    vec3 ic = toLinear(texture(uImage, uCover.xy + clamp(mimg,0.0,1.0)*uCover.zw).rgb);
    float lum = dot(ic, vec3(0.3,0.59,0.11));
    albedo = paper * mix(1.0, 0.82 + 0.18*lum/max(dot(paper,vec3(0.3,0.59,0.11)),0.01), uShow*inImg);
  }
  albedo *= 1.0 + grain*uGrain*mix(0.06, 0.09, 1.0-inImg);

  // lighting, normalised so a flat, level sheet shows the image 1:1
  vec3 nFlat = vec3(0.0,0.0,1.0);
  float L = lightAt(n)/lightAt(nFlat);
  // the creases read like under a desk lamp: a lower light brings out the facets
  L += (max(dot(n,uKeyD),0.0) - max(dot(nG,uKeyD),0.0)) * 0.6;
  // fold lines: valleys hold a little shadow, ridges catch the light
  L *= 1.0 - max(-fold, 0.0) * 0.22 - lf * 0.3 * min(uFoldAmt * 2.0, 1.0);
  L += max(fold, 0.0) * 0.07 + lip * 0.05 * min(uFoldAmt * 2.0, 1.0);
  float rake = (max(dot(n,uRake),0.0) - max(dot(nFlat,uRake),0.0)*(1.0-uCrumple)) * uRakeAmt * 1.6;
  vec3 V = normalize(uEye - vPos);
  vec3 H = normalize(uKey + V);
  float shin = mix(18.0, 110.0, uGloss);
  float ks = mix(0.012, 0.16, uGloss);
  float spec = pow(max(dot(n,H),0.0), shin) * ks;
  float specR = pow(max(dot(n,normalize(uRake + V)),0.0), shin*0.7) * mix(0.01, 0.14, uGloss) * uRakeAmt;
  // keep a little of the broad sheen on the smoothed print: it reads as real photo paper
  float flatSpec = pow(max(dot(nFlat,H),0.0), shin) * ks * (1.0-uCrumple);
  float lum = dot(albedo, vec3(0.3,0.59,0.11));
  float sheen = mix(0.22, 1.0, clamp(lum*2.2, 0.0, 1.0));
  vec3 col = albedo * (L*vAO + rake) + vec3((spec + specR - flatSpec*0.7) * sheen);
  outColor = vec4(toSRGB(col)*aa, aa);
}`, Be = `#version 300 es
in vec3 aPos;
uniform vec3 uDir; uniform vec2 uHalf;
void main(){ vec2 p = aPos.xy - uDir.xy/uDir.z*aPos.z; gl_Position = vec4(p/uHalf, 0.0, 1.0); }`, Ve = `#version 300 es
precision mediump float;
uniform vec4 uCol; out vec4 o; void main(){ o = uCol; }`, He = `#version 300 es
in vec2 aQ; out vec2 vUV;
void main(){ vUV = aQ*0.5+0.5; gl_Position = vec4(aQ,0.0,1.0); }`, Ue = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uTex; uniform vec2 uStepA; uniform vec2 uStepB; out vec4 o;
void main(){
  vec2 acc = vec2(0.0); float wsum = 0.0;
  for (int i=-12;i<=12;i++){ float x=float(i); float w=exp(-x*x/72.0);
    acc.x += texture(uTex, vUV+uStepA*x).r*w; acc.y += texture(uTex, vUV+uStepB*x).g*w; wsum += w; }
  o = vec4(acc/wsum, 0.0, 1.0);
}`, We = `#version 300 es
precision highp float;
in vec2 vUV; uniform sampler2D uTex; uniform vec3 uShadow; uniform vec2 uAmt; out vec4 o;
void main(){ vec2 m = texture(uTex, vUV).rg; float a = clamp(m.r*uAmt.x + m.g*uAmt.y, 0.0, 1.0);
  o = vec4(uShadow*a, a); }`, Ge = {
      antialias: !0,
      premultipliedAlpha: !0,
      alpha: !0
    };

const CrumpleScene = class {
      creasePending() {
        return this.creaseQueue.length > 0
      }
      pumpCrease(e, t) {
        let n = () => typeof performance < `u` ? performance.now() : Date.now(),
          r = n();
        if (t !== void 0 && (t !== this.pumpFrame && (this.pumpFrame = t, this.pumpSpent = 0), e -= this.pumpSpent, e <= 0)) return;
        let i = this.gl;
        try {
          for (; this.creaseQueue.length;) {
            let t = this.creaseQueue[0],
              a = this.creaseMaps.get(t.key);
            if (!a || r - a.used > 1e3) this.creaseQueue.shift(), a && (i.deleteTexture(a.tex), this.creaseMaps.delete(t.key));
            else {
              if (!t.data) {
                let i = t.job.next();
                for (; !i.done && n() - r < e;) i = t.job.next();
                if (!i.done || (t.data = i.value, n() - r >= e * .5)) return
              }
              if (this.creaseQueue.shift(), i.bindTexture(i.TEXTURE_2D, a.tex), i.pixelStorei(i.UNPACK_ALIGNMENT, 1), i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL, !1), i.texImage2D(i.TEXTURE_2D, 0, i.RGBA, t.w, t.h, 0, i.RGBA, i.UNSIGNED_BYTE, t.data), i.generateMipmap(i.TEXTURE_2D), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MIN_FILTER, i.LINEAR_MIPMAP_LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_MAG_FILTER, i.LINEAR), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_S, i.CLAMP_TO_EDGE), i.texParameteri(i.TEXTURE_2D, i.TEXTURE_WRAP_T, i.CLAMP_TO_EDGE), a.ready = !0, t.data = null, n() - r >= e) return
            }
          }
        } finally {
          t !== void 0 && (this.pumpSpent += n() - r)
        }
      }
      creaseKey(e, t, n, r) {
        let i = Math.min(1, 1024 / Math.max(e * n, t * n, 1)),
          a = Math.max(64, Math.round(e * n * i / 32) * 32),
          o = Math.max(64, Math.round(t * n * i / 32) * 32);
        return {
          w: a,
          h: o,
          key: a + `x` + o + `:` + r
        }
      }
      creaseReady(e, t, n, r) {
        this.creaseFor(e, t, n, r);
        let i = this.creaseMaps.get(this.creaseKey(e, t, n, r).key);
        return !!i && i.ready
      }
      creaseFor(e, t, n, r) {
        let {
          w: i,
          h: a,
          key: o
        } = this.creaseKey(e, t, n, r), s = typeof performance < `u` ? performance.now() : Date.now(), c = this.creaseMaps.get(o);
        if (!c) {
          if (this.creaseMaps.size >= 4) {
            let e = ``,
              t = 1 / 0;
            for (let [n, r] of this.creaseMaps) r.ready && r.used < t && (t = r.used, e = n);
            let n = e ? this.creaseMaps.get(e) : void 0;
            n && (this.gl.deleteTexture(n.tex), this.creaseMaps.delete(e))
          }
          c = {
            tex: this.gl.createTexture(),
            ready: !1,
            used: s,
            seed: r
          }, this.creaseMaps.set(o, c), this.creaseQueue.push({
            key: o,
            w: i,
            h: a,
            job: ve(i, a, r),
            data: null
          })
        }
        if (c.used = s, c.ready) return c.tex;
        let l = null;
        for (let e of this.creaseMaps.values()) e.ready && e.seed === r && (!l || e.used > l.used) && (l = e);
        return l ? l.tex : this.neutralTex
      }
      item(e) {
        let t = this.items.get(e);
        if (t) return t;
        let n = this.gl,
          r = this.d.F,
          i = new Float32Array(r * 9),
          a = new Float32Array(r * 9),
          o = new Float32Array(r * 3),
          s = this.paperProg.p,
          c = n.createVertexArray();
        n.bindVertexArray(c);
        let l = (e, t, r) => {
            let i = n.createBuffer(),
              a = n.getAttribLocation(s, t);
            return n.bindBuffer(n.ARRAY_BUFFER, i), n.bufferData(n.ARRAY_BUFFER, e, n.DYNAMIC_DRAW), a >= 0 && (n.enableVertexAttribArray(a), n.vertexAttribPointer(a, r, n.FLOAT, !1, 0, 0)), i
          },
          u = l(i, `aPos`, 3),
          d = l(a, `aNormal`, 3),
          f = l(o, `aAO`, 1),
          p = n.getAttribLocation(s, `aRest`);
        n.bindBuffer(n.ARRAY_BUFFER, this.bRest), p >= 0 && (n.enableVertexAttribArray(p), n.vertexAttribPointer(p, 2, n.FLOAT, !1, 0, 0));
        let m = n.createVertexArray();
        n.bindVertexArray(m), n.bindBuffer(n.ARRAY_BUFFER, u);
        let h = n.getAttribLocation(this.maskProg.p, `aPos`);
        n.enableVertexAttribArray(h), n.vertexAttribPointer(h, 3, n.FLOAT, !1, 0, 0), n.bindVertexArray(null);
        let g = n.createTexture();
        return n.bindTexture(n.TEXTURE_2D, g), n.texImage2D(n.TEXTURE_2D, 0, n.RGBA, 1, 1, 0, n.RGBA, n.UNSIGNED_BYTE, new Uint8Array([240, 238, 232, 255])), t = {
          vao: c,
          maskVao: m,
          bPos: u,
          bNrm: d,
          bAO: f,
          tex: g,
          imgW: 1,
          imgH: 1,
          hasImage: 0,
          img: null,
          fadeStart: 0,
          soupPos: i,
          soupNrm: a,
          soupAO: o,
          built: ``,
          c: 0
        }, this.items.set(e, t), t
      }
      removeItem(e) {
        let t = this.items.get(e);
        if (!t) return;
        let n = this.gl;
        n.deleteVertexArray(t.vao), n.deleteVertexArray(t.maskVao), n.deleteBuffer(t.bPos), n.deleteBuffer(t.bNrm), n.deleteBuffer(t.bAO), n.deleteTexture(t.tex), this.items.delete(e)
      }
      removeItemsExcept(e) {
        let t = this.gl;
        for (let [n, r] of this.items) e.includes(n) || (t.deleteVertexArray(r.vao), t.deleteVertexArray(r.maskVao), t.deleteBuffer(r.bPos), t.deleteBuffer(r.bNrm), t.deleteBuffer(r.bAO), t.deleteTexture(r.tex), this.items.delete(n))
      }
      setImage(e, t, n = !0) {
        let r = this.gl,
          i = this.item(e);
        if (i.img === t) return;
        if (i.img = t, r.bindTexture(r.TEXTURE_2D, i.tex), !t) {
          r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, 1, 1, 0, r.RGBA, r.UNSIGNED_BYTE, new Uint8Array([240, 238, 232, 255])), i.hasImage = 0;
          return
        }
        r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !1), r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL, !1), r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, r.RGBA, r.UNSIGNED_BYTE, t), r.generateMipmap(r.TEXTURE_2D), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MIN_FILTER, r.LINEAR_MIPMAP_LINEAR), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_MAG_FILTER, r.LINEAR), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_S, r.CLAMP_TO_EDGE), r.texParameteri(r.TEXTURE_2D, r.TEXTURE_WRAP_T, r.CLAMP_TO_EDGE);
        let a = r.getExtension(`EXT_texture_filter_anisotropic`);
        a && r.texParameterf(r.TEXTURE_2D, a.TEXTURE_MAX_ANISOTROPY_EXT, 8), i.imgW = t.naturalWidth || t.width || 1, i.imgH = t.naturalHeight || t.height || 1;
        let o = i.hasImage;
        i.hasImage = 1, (n || !o) && (i.fadeStart = typeof performance < `u` ? performance.now() : 0)
      }
      fading(e) {
        let t = typeof performance < `u` ? performance.now() : 0;
        if (e !== void 0) {
          let n = this.items.get(e);
          return !!n && !!n.hasImage && t - n.fadeStart < 450
        }
        for (let e of this.items.values())
          if (e.hasImage && t - e.fadeStart < 450) return !0;
        return !1
      }
      ensureShadowRT(e, t) {
        let n = this.gl,
          r = e + `x` + t,
          i = typeof performance < `u` ? performance.now() : Date.now(),
          a = this.shadowRTs.get(r);
        if (a) return a.used = i, a;
        if (this.shadowRTs.size >= 4) {
          let e = ``,
            t = 1 / 0;
          for (let [n, r] of this.shadowRTs) r.used < t && (t = r.used, e = n);
          let r = this.shadowRTs.get(e);
          if (r) {
            for (let e of [r.a, r.b]) n.deleteTexture(e.t), n.deleteFramebuffer(e.fb);
            this.shadowRTs.delete(e)
          }
        }
        let o = () => {
            let r = n.createTexture();
            n.bindTexture(n.TEXTURE_2D, r), n.texImage2D(n.TEXTURE_2D, 0, n.RGBA8, e, t, 0, n.RGBA, n.UNSIGNED_BYTE, null), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MIN_FILTER, n.LINEAR), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_MAG_FILTER, n.LINEAR), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_WRAP_S, n.CLAMP_TO_EDGE), n.texParameteri(n.TEXTURE_2D, n.TEXTURE_WRAP_T, n.CLAMP_TO_EDGE);
            let i = n.createFramebuffer();
            return n.bindFramebuffer(n.FRAMEBUFFER, i), n.framebufferTexture2D(n.FRAMEBUFFER, n.COLOR_ATTACHMENT0, n.TEXTURE_2D, r, 0), {
              t: r,
              fb: i
            }
          },
          s = {
            w: e,
            h: t,
            used: i,
            a: o(),
            b: o()
          };
        return this.shadowRTs.set(r, s), n.bindFramebuffer(n.FRAMEBUFFER, null), s
      }
      build(e, t, n) {
        let {
          N: r,
          F: i,
          K: a,
          keys: o,
          faces: s,
          relief: c,
          crumple: l,
          center: u,
          rest: d
        } = this.d, f = Math.min(1, Math.max(0, t.progress)) * (a - 1), p = Math.min(a - 2, Math.floor(f)), m = f - p, h = Math.max(0, p - 1), g = p + 1, _ = Math.min(a - 1, p + 2), v = m * m, y = v * m, b = -.5 * y + v - .5 * m, x = 1.5 * y - 2.5 * v + 1, S = -1.5 * y + 2 * v + .5 * m, C = .5 * y - .5 * v, w = l[p] * (1 - m) + l[g] * m;
        e.c = w;
        let T = t.w,
          E = t.h,
          D = Math.sqrt(T * E),
          O = 1 + (n.ballSize - 1) * w,
          k = (T + (D - T) * w) * O,
          A = (E + (D - E) * w) * O,
          j = (u[p * 2] * (1 - m) + u[g * 2] * m) * w,
          M = (u[p * 2 + 1] * (1 - m) + u[g * 2 + 1] * m) * w,
          N = this.pos,
          P = h * r * 3,
          F = p * r * 3,
          I = g * r * 3,
          L = _ * r * 3,
          ee = t.tilt * w * w,
          R = Math.cos(t.tiltAxis),
          z = Math.sin(t.tiltAxis),
          B = Math.cos(ee),
          te = Math.sin(ee),
          V = t.flatRot + (t.spin - t.flatRot) * w,
          ne = Math.cos(V),
          H = Math.sin(V),
          U = 0;
        for (let e = 0; e < r; e++) U += o[F + e * 3 + 2] * (1 - m) + o[I + e * 3 + 2] * m;
        U = U / r * D * O;
        let re = 1e9;
        for (let e = 0; e < r; e++) {
          let t = e * 3,
            n = (b * o[P + t] + x * o[F + t] + S * o[I + t] + C * o[L + t] - j) * k,
            r = (b * o[P + t + 1] + x * o[F + t + 1] + S * o[I + t + 1] + C * o[L + t + 1] - M) * A,
            i = Math.max(0, b * o[P + t + 2] + x * o[F + t + 2] + S * o[I + t + 2] + C * o[L + t + 2]) * D * O - U,
            a = R * n + z * r,
            s = n * B + z * i * te + R * a * (1 - B),
            c = r * B - R * i * te + z * a * (1 - B),
            l = i * B + (R * r - z * n) * te;
          N[t] = s * ne - c * H, N[t + 1] = s * H + c * ne, N[t + 2] = l, l < re && (re = l)
        }
        let W = (1 - w) ** 3,
          G = n.creases * .02 * D * W,
          ie = n.creases * .03 * D * W,
          K = n.lift * D + t.hoverLift * D * .035 * W,
          ae = t.x + T / 2 - n.width / 2 + t.offX * t.w * w,
          oe = -(t.y + E / 2 - n.height / 2) - t.offY * t.h * w,
          q = t.curl;
        for (let e = 0; e < r; e++) {
          let t = e * 3,
            n = d[e * 2],
            r = d[e * 2 + 1],
            i = Math.max(0, 1 - Math.hypot(n, 1 - r) / .42),
            a = Math.max(0, 1 - Math.hypot(1 - n, 1 - r) / .42),
            o = Math.max(0, 1 - Math.hypot(1 - n, r) / .42),
            s = Math.max(0, 1 - Math.hypot(n, r) / .42),
            l = Math.max(0, q[0]) * i * i * i + Math.max(0, q[1]) * a * a * a + Math.max(0, q[2]) * o * o * o + Math.max(0, q[3]) * s * s * s;
          N[t] += ae, N[t + 1] += oe, N[t + 2] += -re + (c[e] + .4) * G + l * ie + K
        }
        let se = this.fn,
          J = this.fu;
        for (let e = 0; e < i; e++) {
          let t = s[e * 3] * 3,
            n = s[e * 3 + 1] * 3,
            r = s[e * 3 + 2] * 3,
            i = N[n] - N[t],
            a = N[n + 1] - N[t + 1],
            o = N[n + 2] - N[t + 2],
            c = N[r] - N[t],
            l = N[r + 1] - N[t + 1],
            u = N[r + 2] - N[t + 2],
            d = a * u - o * l,
            f = o * c - i * u,
            p = i * l - a * c;
          se[e * 3] = d, se[e * 3 + 1] = f, se[e * 3 + 2] = p;
          let m = Math.hypot(d, f, p) || 1;
          J[e * 3] = d / m, J[e * 3 + 1] = f / m, J[e * 3 + 2] = p / m
        }
        let ce = 0,
          Y = 0,
          le = 0;
        for (let e = 0; e < r; e++) ce += N[e * 3], Y += N[e * 3 + 1], le += N[e * 3 + 2];
        ce /= r, Y /= r, le /= r;
        let ue = this.ao,
          X = 1e-6;
        for (let e = 0; e < r; e++) {
          let t = Math.hypot(N[e * 3] - ce, N[e * 3 + 1] - Y, N[e * 3 + 2] - le);
          ue[e] = t, t > X && (X = t)
        }
        let de = n.ao * w * w;
        for (let e = 0; e < r; e++) {
          let t = (ue[e] / X - .45) / .5;
          t = t < 0 ? 0 : t > 1 ? 1 : t, t = t * t * (3 - 2 * t), ue[e] = 1 - de * (1 - t) * .75
        }
        let fe = Math.cos(n.creaseAngle * Math.PI / 180),
          pe = this.fanStart,
          me = this.fan,
          he = e.soupPos,
          ge = e.soupNrm,
          _e = e.soupAO;
        for (let e = 0; e < i; e++) {
          let t = J[e * 3],
            n = J[e * 3 + 1],
            r = J[e * 3 + 2];
          for (let i = 0; i < 3; i++) {
            let a = s[e * 3 + i],
              o = 0,
              c = 0,
              l = 0;
            for (let e = pe[a]; e < pe[a + 1]; e++) {
              let i = me[e];
              J[i * 3] * t + J[i * 3 + 1] * n + J[i * 3 + 2] * r >= fe && (o += se[i * 3], c += se[i * 3 + 1], l += se[i * 3 + 2])
            }
            let u = Math.hypot(o, c, l) || 1,
              d = (e * 3 + i) * 3;
            ge[d] = o / u, ge[d + 1] = c / u, ge[d + 2] = l / u, he[d] = N[a * 3], he[d + 1] = N[a * 3 + 1], he[d + 2] = N[a * 3 + 2], _e[e * 3 + i] = ue[a]
          }
        }
        let Z = this.gl;
        Z.bindBuffer(Z.ARRAY_BUFFER, e.bPos), Z.bufferSubData(Z.ARRAY_BUFFER, 0, he), Z.bindBuffer(Z.ARRAY_BUFFER, e.bNrm), Z.bufferSubData(Z.ARRAY_BUFFER, 0, ge), Z.bindBuffer(Z.ARRAY_BUFFER, e.bAO), Z.bufferSubData(Z.ARRAY_BUFFER, 0, _e)
      }
      render(e, t) {
        let n = this.gl,
          r = e.margin,
          i = e.width + 2 * r,
          a = e.height + 2 * r,
          o = Math.max(1, Math.round(i * e.dpr)),
          s = Math.max(1, Math.round(a * e.dpr));
        (this.canvas.width < o || this.canvas.height < s) && (this.canvas.width = Math.max(this.canvas.width, o), this.canvas.height = Math.max(this.canvas.height, s));
        let c = i / 2,
          l = a / 2;
        if (!t.length) return n.bindFramebuffer(n.FRAMEBUFFER, null), n.viewport(0, 0, o, s), n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), {
          pw: o,
          ph: s
        };
        let u = t[0].w,
          d = t[0].h,
          f = this.creaseFor(u, d, e.dpr, e.seed),
          p = [e.width, e.height, e.creases, e.creaseAngle, e.lift, e.ballSize, e.ao].join(`|`);
        for (let n of t) {
          let t = this.item(n.key),
            r = p + `|` + [n.x, n.y, n.w, n.h, n.progress.toFixed(5), n.tilt, n.tiltAxis, n.spin, n.flatRot, n.offX, n.offY, n.curl.join(`,`), n.hoverLift.toFixed(4)].join(`|`);
          t.built !== r && (this.build(t, n, e), t.built = r)
        }
        let m = Math.sqrt(u * d),
          h = Math.max(u, d) * 2.6,
          g = Math.max(64, Math.round(i / 3)),
          _ = Math.max(64, Math.round(a / 3)),
          v = this.ensureShadowRT(g, _);
        n.bindFramebuffer(n.FRAMEBUFFER, v.a.fb), n.viewport(0, 0, g, _), n.clearColor(0, 0, 0, 0), n.clear(n.COLOR_BUFFER_BIT), n.disable(n.DEPTH_TEST), n.enable(n.BLEND), n.blendFunc(n.ONE, n.ONE), n.blendEquation(n.MAX), n.useProgram(this.maskProg.p), n.uniform2f(this.maskProg.u.uHalf, c, l);
        let y = e.keyDir;
        for (let e of t) {
          let t = this.item(e.key);
          n.bindVertexArray(t.maskVao), n.colorMask(!0, !1, !1, !1), n.uniform3f(this.maskProg.u.uDir, 0, 0, 1), n.uniform4f(this.maskProg.u.uCol, 1, 0, 0, 0), n.drawArrays(n.TRIANGLES, 0, this.d.F * 3), n.colorMask(!1, !0, !1, !1), n.uniform3f(this.maskProg.u.uDir, y[0], y[1], y[2]), n.uniform4f(this.maskProg.u.uCol, 0, 1, 0, 0), n.drawArrays(n.TRIANGLES, 0, this.d.F * 3)
        }
        n.colorMask(!0, !0, !0, !0), n.blendEquation(n.FUNC_ADD), n.disable(n.BLEND), n.useProgram(this.blurProg.p), n.bindVertexArray(this.quadVao);
        let b = m * .026 / 3 / 6,
          x = m * .012 / 3 / 6;
        n.activeTexture(n.TEXTURE0), n.bindFramebuffer(n.FRAMEBUFFER, v.b.fb), n.bindTexture(n.TEXTURE_2D, v.a.t), n.uniform1i(this.blurProg.u.uTex, 0), n.uniform2f(this.blurProg.u.uStepA, b / g, 0), n.uniform2f(this.blurProg.u.uStepB, x / g, 0), n.drawArrays(n.TRIANGLE_STRIP, 0, 4), n.bindFramebuffer(n.FRAMEBUFFER, v.a.fb), n.bindTexture(n.TEXTURE_2D, v.b.t), n.uniform2f(this.blurProg.u.uStepA, 0, b / _), n.uniform2f(this.blurProg.u.uStepB, 0, x / _), n.drawArrays(n.TRIANGLE_STRIP, 0, 4), n.bindFramebuffer(n.FRAMEBUFFER, null), n.viewport(0, 0, o, s), n.clearColor(0, 0, 0, 0), n.clearDepth(1), n.clear(n.COLOR_BUFFER_BIT | n.DEPTH_BUFFER_BIT), n.enable(n.BLEND), n.blendFunc(n.ONE, n.ONE_MINUS_SRC_ALPHA), n.useProgram(this.shadowProg.p), n.bindTexture(n.TEXTURE_2D, v.a.t), n.uniform1i(this.shadowProg.u.uTex, 0);
        let S = Ce(e.shadow, [.1, .08, .05, .4]);
        n.uniform3f(this.shadowProg.u.uShadow, S[0], S[1], S[2]);
        let C = S[3] * e.shadowAmt;
        n.uniform2f(this.shadowProg.u.uAmt, C * .55, C * .5), n.drawArrays(n.TRIANGLE_STRIP, 0, 4), n.enable(n.DEPTH_TEST), n.depthFunc(n.LEQUAL), n.disable(n.CULL_FACE), n.useProgram(this.paperProg.p);
        let w = this.paperProg.u;
        n.uniform2f(w.uHalf, c, l), n.uniform1f(w.uD, h), n.activeTexture(n.TEXTURE1), n.bindTexture(n.TEXTURE_2D, f), n.uniform1i(w.uCrease, 1), n.activeTexture(n.TEXTURE0), n.uniform1i(w.uImage, 0);
        let T = Ce(e.paper, [.96, .95, .92, 1]);
        n.uniform3f(w.uPaper, T[0], T[1], T[2]), n.uniform3f(w.uKey, y[0], y[1], y[2]);
        let E = Math.atan2(y[1], y[0]),
          D = 38 * Math.PI / 180;
        n.uniform3f(w.uKeyD, Math.cos(E) * Math.cos(D), Math.sin(E) * Math.cos(D), Math.sin(D)), n.uniform3f(w.uFill, e.fillDir[0], e.fillDir[1], e.fillDir[2]), n.uniform1f(w.uGloss, e.gloss), n.uniform1f(w.uGrain, e.grain), n.uniform1f(w.uShow, e.show);
        for (let r of t) {
          let t = this.item(r.key),
            i = r.w,
            a = r.h,
            o = r.x + i / 2 - e.width / 2,
            s = -(r.y + a / 2 - e.height / 2);
          n.uniform2f(w.uCenter, o, s), n.uniform3f(w.uEye, o, s, h), n.bindTexture(n.TEXTURE_2D, t.tex);
          let c = e.inset,
            l = Math.min(.45, c[3] / i),
            u = Math.min(.45, c[0] / a),
            d = Math.max(l + .05, 1 - c[1] / i),
            f = Math.max(u + .05, 1 - c[2] / a);
          n.uniform4f(w.uInset, l, u, d, f);
          let p = (d - l) * i / ((f - u) * a),
            m = t.imgW / t.imgH,
            g = 1,
            _ = 1;
          m > p ? g = p / m : _ = m / p, n.uniform4f(w.uCover, (1 - g) * r.focus[0], (1 - _) * r.focus[1], g, _), n.uniform1f(w.uHasImage, t.hasImage);
          let v = e.rakeElev;
          n.uniform3f(w.uRake, Math.cos(r.rakeAngle) * Math.cos(v), Math.sin(r.rakeAngle) * Math.cos(v), Math.sin(v)), n.uniform1f(w.uRakeAmt, r.rake), n.uniform1f(w.uCrumple, t.c), n.uniform2f(w.uSheetPx, i, a);
          let y = Math.min(i, a) / 2;
          n.uniform4f(w.uRadii, Math.min(e.radii[0], y), Math.min(e.radii[1], y), Math.min(e.radii[2], y), Math.min(e.radii[3], y));
          let b = 1 - t.c;
          n.uniform1f(w.uCreaseAmt, e.creases * 1.05 * (.35 + .65 * b)), n.uniform1f(w.uFoldAmt, Math.min(1, e.creases * 1.4) * (.4 + .6 * b)), n.uniform1f(w.uCrack, Math.min(1, e.creases * 1.2) * .32 * b);
          let x = r.foldJitter || [0, 0, 0],
            S = .11 * b ** 3;
          r.fold === 1 ? n.uniform4f(w.uLetter, 1, .5 + x[0] * .015, 0, S) : r.fold === 2 ? n.uniform4f(w.uLetter, 2, 1 / 3 + x[0] * .015, 2 / 3 + x[1] * .015, S) : n.uniform4f(w.uLetter, 0, 0, 0, 0), n.uniform1f(w.uLetterTilt, x[2] * .012), n.uniform2f(w.uFlip, r.flip[0], r.flip[1]);
          let C = typeof performance < `u` ? performance.now() : 0,
            T = t.hasImage ? Math.min(1, (C - t.fadeStart) / 450) : 0;
          n.uniform1f(w.uImgFade, T * T * (3 - 2 * T)), n.bindVertexArray(t.vao), n.drawArrays(n.TRIANGLES, 0, this.d.F * 3)
        }
        return n.bindVertexArray(null), {
          pw: o,
          ph: s
        }
      }
      dispose() {
        let e = this.gl.getExtension(`WEBGL_lose_context`);
        e && e.loseContext()
      }
      constructor(e, t, n) {
        U(this, `canvas`, void 0), U(this, `gl`, void 0), U(this, `d`, void 0), U(this, `paperProg`, void 0), U(this, `maskProg`, void 0), U(this, `blurProg`, void 0), U(this, `shadowProg`, void 0), U(this, `fanStart`, void 0), U(this, `fan`, void 0), U(this, `pos`, void 0), U(this, `fn`, void 0), U(this, `fu`, void 0), U(this, `ao`, void 0), U(this, `bRest`, void 0), U(this, `quadVao`, void 0), U(this, `neutralTex`, void 0), U(this, `creaseMaps`, /* @__PURE__ */ new Map), U(this, `creaseQueue`, []), U(this, `pumpFrame`, -1), U(this, `pumpSpent`, 0), U(this, `maxTexture`, 4096), U(this, `items`, /* @__PURE__ */ new Map), U(this, `shadowRTs`, /* @__PURE__ */ new Map), this.canvas = e, this.d = t;
        let r = n ? n.gl : e.getContext(`webgl2`, Ge);
        if (!r) throw Error(`WebGL2 unavailable`);
        this.gl = r;
        let i = n ? n.programs : xe(r);
        this.paperProg = be(r, i[0]), this.maskProg = be(r, i[1]), this.blurProg = be(r, i[2]), this.shadowProg = be(r, i[3]), this.maxTexture = r.getParameter(r.MAX_TEXTURE_SIZE) || 4096;
        let {
          N: a,
          F: o,
          faces: s,
          rest: c
        } = t, l = new Int32Array(a + 1);
        for (let e = 0; e < o * 3; e++) l[s[e] + 1]++;
        for (let e = 0; e < a; e++) l[e + 1] += l[e];
        let u = new Int32Array(o * 3),
          d = l.slice(0, a);
        for (let e = 0; e < o; e++)
          for (let t = 0; t < 3; t++) u[d[s[e * 3 + t]]++] = e;
        this.fanStart = l, this.fan = u, this.pos = new Float32Array(a * 3), this.fn = new Float32Array(o * 3), this.fu = new Float32Array(o * 3), this.ao = new Float32Array(a);
        let f = new Float32Array(o * 6);
        for (let e = 0; e < o * 3; e++) f[e * 2] = c[s[e] * 2], f[e * 2 + 1] = c[s[e] * 2 + 1];
        this.bRest = r.createBuffer(), r.bindBuffer(r.ARRAY_BUFFER, this.bRest), r.bufferData(r.ARRAY_BUFFER, f, r.STATIC_DRAW), this.quadVao = r.createVertexArray(), r.bindVertexArray(this.quadVao);
        let p = r.createBuffer();
        r.bindBuffer(r.ARRAY_BUFFER, p), r.bufferData(r.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), r.STATIC_DRAW);
        for (let e of [this.blurProg, this.shadowProg]) {
          let t = r.getAttribLocation(e.p, `aQ`);
          t >= 0 && (r.enableVertexAttribArray(t), r.vertexAttribPointer(t, 2, r.FLOAT, !1, 0, 0))
        }
        r.bindVertexArray(null), this.neutralTex = r.createTexture(), r.bindTexture(r.TEXTURE_2D, this.neutralTex), r.texImage2D(r.TEXTURE_2D, 0, r.RGBA, 1, 1, 0, r.RGBA, r.UNSIGNED_BYTE, new Uint8Array([128, 128, 128, 0]))
      }
};

async function loadCrumpleData(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Could not load crumple data");
  const buffer = await response.arrayBuffer();
  const t = new Uint8Array(buffer);
  const n = new DataView(buffer);
  if (String.fromCharCode(t[0], t[1], t[2], t[3]) !== `CRP1`) throw Error(`Unknown crumple data`);
  let r = 4,
    i = n.getUint16(r, !0),
    a = n.getUint16(r + 2, !0),
    o = n.getUint16(r + 4, !0),
    s = n.getUint16(r + 6, !0),
    c = n.getUint16(r + 8, !0);
  r += 16;
  let l = new Uint16Array(i * 2);
  for (let e = 0; e < i * 2; e++, r += 2) l[e] = n.getUint16(r, !0);
  let u = n.getUint32(r, !0);
  r += 4;
  let d = r,
    f = () => {
      let e = 0,
        n = 1,
        r = 0;
      do r = t[d++], e += (r & 127) * n, n *= 128; while (r & 128);
      return e
    },
    p = new Uint16Array(a * 3),
    m = 0;
  for (let e = 0; e < a; e++) m += f(), p[e * 3] = m, p[e * 3 + 1] = m + f(), p[e * 3 + 2] = m + f();
  r += u;
  let h = new Float32Array(i);
  for (let e = 0; e < i; e++, r += 2) h[e] = n.getInt16(r, !0) / 32767;
  let g = [];
  for (let e = 0; e < a; e++)
    for (let t = 0; t < 3; t++) {
      let n = p[e * 3 + t],
        r = p[e * 3 + (t + 1) % 3];
      g.push(n < r ? n * 65536 + r : r * 65536 + n)
    }
  g.sort((e, t) => e - t);
  let _ = [];
  for (let e = 0; e < g.length; e++)(e === 0 || g[e] !== g[e - 1]) && _.push(g[e]);
  r += Math.ceil(_.length / 8);
  let v = new Int32Array(i + 1);
  for (let e of _) v[e % 65536 + 1]++;
  for (let e = 0; e < i; e++) v[e + 1] += v[e];
  let y = new Int32Array(v[i]),
    b = v.slice(0, i);
  for (let e of _) y[b[e % 65536]++] = Math.floor(e / 65536);
  d = r;
  let x = () => {
      let e = f();
      return e % 2 == 0 ? e / 2 : -(e + 1) / 2
    },
    S = 2 ** s,
    C = new Int32Array(o * i * 3);
  for (let e = 0; e < i; e++) C[e * 3] = Math.floor((l[e * 2] * S + 32767) / 65535) - S / 2, C[e * 3 + 1] = Math.floor((l[e * 2 + 1] * S + 32767) / 65535) - S / 2;
  let w = new Int32Array(i * 3),
    T = new Int32Array(i * 3);
  for (let e = 1; e < o; e++) {
    let t = e <= 2 || e >= o - 3 ? 1 : c;
    for (let e = 0; e < 3; e++)
      for (let t = 0; t < i; t++) w[t * 3 + e] = x();
    for (let e = 0; e < i; e++) {
      let n = v[e],
        r = v[e + 1],
        i = r - n;
      for (let a = 0; a < 3; a++) {
        let o = 0;
        if (i > 0) {
          let e = 0;
          for (let t = n; t < r; t++) e += T[y[t] * 3 + a];
          o = Math.floor((2 * e + i) / (2 * i))
        }
        T[e * 3 + a] = o + w[e * 3 + a] * t
      }
    }
    let n = e * i * 3,
      r = (e - 1) * i * 3,
      a = (e - 2) * i * 3;
    for (let t = 0; t < i * 3; t++) {
      let i = e < 2 ? C[r + t] : 2 * C[r + t] - C[a + t];
      C[n + t] = i + T[t]
    }
  }
  let E = new Float32Array(o * i * 3);
  for (let e = 0; e < E.length; e++) E[e] = C[e] / S;
  let D = new Float32Array(i * 2);
  for (let e = 0; e < i * 2; e++) D[e] = l[e] / 65535;
  let O = new Float32Array(o),
    k = new Float32Array(o * 2);
  for (let e = 0; e < o; e++) {
    let t = 1e9,
      n = -1e9,
      r = 1e9,
      a = -1e9;
    for (let o = 0; o < i; o++) {
      let s = E[(e * i + o) * 3],
        c = E[(e * i + o) * 3 + 1];
      s < t && (t = s), s > n && (n = s), c < r && (r = c), c > a && (a = c)
    }
    O[e] = Math.max(n - t, a - r), k[e * 2] = (t + n) / 2, k[e * 2 + 1] = (r + a) / 2
  }
  let A = O[0];
  for (let e = 0; e < o; e++) A = Math.min(A, O[e]);
  let j = new Float32Array(o);
  for (let e = 0; e < o; e++) j[e] = Math.min(1, Math.max(0, (O[0] - O[e]) / (O[0] - A)));
  return {
    N: i,
    F: a,
    K: o,
    rest: D,
    faces: p,
    relief: h,
    keys: E,
    crumple: j,
    center: k
  }
}

function createScene(canvas, data) {
  return new CrumpleScene(canvas, data);
}

export { CrumpleScene, createScene, loadCrumpleData };
