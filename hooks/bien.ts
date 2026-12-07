// Biển lúc bình minh, vẽ trên card đồ hoạ: bầu trời tán sắc, mây, mặt trời đỏ đang lên,
// sóng biển 3D chuyển động, nắng lấp lánh trên mặt nước, nhìn qua khung cửa sổ có rèm voan.
import {
  abs,
  sign,
  step,
  clamp,
  dot,
  exp,
  floor,
  fract,
  length,
  max,
  min,
  mix,
  normalize,
  pow,
  picture,
  shader,
  sin,
  cos,
  size,
  smoothstep,
  still,
  time,
  vec2,
  vec3,
  vec4,
} from 'claude-code/shader'

const HORIZON = 0.42 // đường chân trời, tính từ đáy màn hình

function hash(p: vec2): number {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453)
}

function noise(p: vec2): number {
  const i = vec2(floor(p))
  const f = vec2(fract(p))
  const u = vec2(f * f * (3 - f * 2))
  const a = hash(i)
  const b = hash(vec2(i + vec2(1, 0)))
  const c = hash(vec2(i + vec2(0, 1)))
  const d = hash(vec2(i + vec2(1, 1)))
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y)
}

function fbm(p0: vec2): number {
  let p = p0
  let v = 0
  let a = 0.5
  for (let k = 0; k < 5; k++) {
    v += a * noise(p)
    p = vec2(vec2(p.x * 1.6 - p.y * 1.2, p.x * 1.2 + p.y * 1.6) + vec2(3.1, 1.7))
    a *= 0.5
  }
  return v
}

// Hướng mặt trời: từ từ nhô lên trong phút đầu.
function sunDir(): vec3 {
  const rise = mix(0.004, 0.06, smoothstep(0, 70, time + still * 70))
  return vec3(normalize(vec3(0.34, rise, 1)))
}

// Màu trời theo hướng nhìn (tuyến tính, chưa chỉnh gamma).
function sky(d: vec3, withClouds: number): vec3 {
  const sd = sunDir()
  const y = max(d.y, 0)
  const top = vec3(0.035, 0.05, 0.16)
  const mid = vec3(0.32, 0.18, 0.36)
  const low = vec3(1.25, 0.45, 0.2)
  let col = vec3(mix(low, mid, smoothstep(0, 0.12, y)))
  col = vec3(mix(col, top, smoothstep(0.08, 0.55, y)))
  const s = max(dot(d, sd), 0)
  // quầng sáng quanh mặt trời
  col = vec3(col + vec3(1.4, 0.55, 0.2) * pow(s, 12) * 0.9 + vec3(1.0, 0.35, 0.12) * pow(s, 3) * 0.35)
  // mây mỏng ửng hồng
  if (withClouds > 0.5 && d.y > 0.004) {
    const uv = vec2(vec2(d.x, d.z) / (d.y + 0.06) * 0.55 + vec2(time * 0.006, 0))
    const n = fbm(vec2(uv * vec2(0.9, 2.6)))
    const cl = smoothstep(0.5, 0.82, n) * smoothstep(0.004, 0.06, d.y) * (1 - smoothstep(0.25, 0.6, d.y))
    const lit = vec3(mix(vec3(0.42, 0.2, 0.32), vec3(1.6, 0.6, 0.35), pow(s, 5)))
    col = vec3(mix(col, lit, cl * 0.8))
  }
  // đĩa mặt trời, đỏ rực ở sát chân trời
  const disk = smoothstep(0.99955, 0.99975, s)
  const sunCol = vec3(mix(vec3(3.2, 0.9, 0.35), vec3(4.0, 2.4, 1.1), smoothstep(0.01, 0.07, sd.y)))
  col = vec3(mix(col, sunCol, disk * step01(d.y)))
  return col
}

function step01(x: number): number {
  return smoothstep(-0.0015, 0.0015, x)
}

// Sóng: tổng vài sóng hướng khác nhau. Trả về độ dốc (dh/dx, dh/dz).
function waveSlope(p: vec2): vec2 {
  const t = time * 0.55 * (1 - still)
  let g = vec2(0)
  const dirs = [
    [0.9, 0.42, 0.55, 0.28],
    [-0.6, 0.8, 0.9, 0.16],
    [0.25, 0.97, 1.7, 0.08],
    [-0.95, 0.3, 2.6, 0.045],
    [0.7, -0.7, 4.1, 0.025],
    [0.1, 1, 6.3, 0.014],
  ] as const
  for (const w of dirs) {
    const dir = vec2(normalize(vec2(w[0], w[1])))
    const k = w[2]
    const amp = w[3]
    const ph = dot(dir, p) * k + t * sqrtish(k) * 1.4
    g = vec2(g + dir * (k * amp * cos(ph)))
  }
  return g
}

function sqrtish(k: number): number {
  return pow(k, 0.5)
}

function tonemap(c: vec3): vec3 {
  const m = vec3(vec3(1) - exp(c * -1.15))
  return vec3(pow(m, vec3(1 / 2.2)))
}

const view = picture(p => {
  const aspect = size.x / max(size.y, 1)
  const sx = (p.uv.x - 0.5) * aspect
  const sy = p.uv.y - HORIZON
  const d = vec3(normalize(vec3(sx, sy, 1.25)))
  const sd = sunDir()
  let col = vec3(0)

  if (d.y >= 0) {
    col = sky(d, 1)
  } else {
    // mặt biển: giao điểm với mặt phẳng nước, máy ảnh cao 1 đơn vị
    const t = 1 / max(-d.y, 0.0006)
    const pos = vec2(vec2(d.x, d.z) * t * 0.9)
    const fade = exp(-t * 0.012)
    const slope = vec2(waveSlope(pos) * fade)
    const n = vec3(normalize(vec3(-slope.x, 1, -slope.y)))
    let r = vec3(d - n * (2 * dot(d, n)))
    r = vec3(normalize(vec3(r.x, max(r.y, 0.002), r.z)))
    const cosi = clamp(dot(d * -1, n), 0, 1)
    const fres = 0.02 + 0.98 * pow(1 - cosi, 5)
    const refl = sky(r, 0)
    const body = vec3(mix(vec3(0.012, 0.03, 0.07), vec3(0.06, 0.05, 0.1), fade))
    col = vec3(mix(body, refl, clamp(fres * 1.1, 0, 1)))
    // nắng lấp lánh trên sóng
    const rs = max(dot(r, sd), 0)
    const glint = pow(rs, 900) * 7 + pow(rs, 140) * 0.9
    col = vec3(col + vec3(1.6, 0.85, 0.45) * glint * smoothstep(0.0, 0.03, sd.y + 0.02))
    // sương mờ ở đường chân trời
    const haze = 1 - exp(-t * 0.0035)
    col = vec3(mix(col, sky(vec3(normalize(vec3(d.x, 0.0001, d.z))), 0), clamp(haze, 0, 1)))
  }

  col = tonemap(col)

  // ánh sáng tối dần về các góc, như nhìn từ trong phòng ra
  const c = vec2(p.uv - vec2(0.5))
  col = vec3(col * (1 - 0.35 * smoothstep(0.35, 0.85, length(vec2(c.x * aspect * 0.8, c.y)))))

  // rèm voan hai bên cửa sổ
  const W = min(size.x * 0.15, 250)
  const v = p.uv.y
  const tie = 0.44
  const upper = pow(clamp((v - tie) / (1 - tie), 0, 1), 0.8)
  const lower = clamp((tie - v) / tie, 0, 1)
  const sway = sin(time * 0.35 + v * 3) * 5 * (1 - still)
  const width = W * (v > tie ? mix(0.32, 1, upper) : mix(0.32, 0.62, lower)) + sway * (1 - abs(v - tie))
  for (const side of [0, 1]) {
    const x = side < 0.5 ? p.point.x : size.x - p.point.x
    const inside = 1 - smoothstep(width - 2, width + 2, x)
    if (inside > 0) {
      const u = x / max(width, 1)
      const folds = sin(u * 19 + v * 2 + sway * 0.05) * 0.5 + 0.5
      const fabric = vec3(mix(vec3(0.84, 0.76, 0.72), vec3(1, 0.95, 0.9), folds))
      const warm = vec3(fabric + vec3(0.12, 0.05, 0) * (1 - u))
      const a = (0.5 + 0.22 * folds) * inside
      col = vec3(mix(col, warm, a))
      // dây buộc rèm
      const band = smoothstep(9, 6, abs(p.uv.y * size.y - tie * size.y)) * (1 - smoothstep(width - 1, width + 6, x))
      col = vec3(mix(col, vec3(0.86, 0.5, 0.38), band * 0.9))
    }
  }

  // ---- bậu cửa, chậu cây và cốc cà phê (ngược sáng, viền nắng ấm) ----
  const P = p.point
  const sillTop = 60
  const rim = vec3(1.0, 0.62, 0.36)
  if (P.y < sillTop + 190) {
    // mặt bậu cửa gỗ
    const onSill = 1 - smoothstep(sillTop - 0.8, sillTop + 0.8, P.y)
    const grain = 0.04 * noise(vec2(P.x * 0.02, P.y * 0.4))
    const sillCol = vec3(vec3(mix(vec3(0.42, 0.36, 0.33), vec3(0.8, 0.72, 0.64), smoothstep(22, sillTop, P.y))) * (0.95 + grain))
    col = vec3(mix(col, sillCol, onSill))
    col = vec3(col + rim * 0.25 * exp(-abs(P.y - sillTop + 1.5) * 0.8) * onSill)

    // bóng đổ mềm trên bậu
    const potX = 96
    const mugX = size.x - 100
    const sh1 = exp(-pow((P.x - potX) / 46, 2) - pow((P.y - sillTop + 5) / 7, 2))
    const sh2 = exp(-pow((P.x - mugX) / 40, 2) - pow((P.y - sillTop + 5) / 7, 2))
    col = vec3(col * (1 - 0.45 * (sh1 + sh2) * onSill))

    // lá cây (vẽ trước chậu), khẽ đung đưa
    const stem = vec2(potX, sillTop + 72)
    const leaves = [
      [-0.95, 78, 13],
      [-0.5, 104, 15],
      [-0.12, 122, 14],
      [0.25, 110, 15],
      [0.7, 92, 14],
      [1.05, 70, 12],
      [-0.28, 80, 12],
      [0.45, 76, 12],
    ] as const
    let k = 0
    for (const L of leaves) {
      const a = L[0] + sin(time * 0.6 + k * 1.7) * 0.035 * (1 - still)
      const dir = vec2(sin(a), cos(a))
      const perp = vec2(dir.y, -dir.x)
      const q = vec2(P - stem)
      const along = dot(q, dir)
      const t = clamp(along / L[1], 0, 1)
      const across = dot(q, perp) + along * along * 0.0022 * sign(a + 0.001)
      const w = L[2] * pow(max(sin(t * 3.14159), 0), 0.75)
      const inLeaf = (1 - smoothstep(w - 0.8, w + 0.8, abs(across))) * step(0, along) * step(along, L[1])
      if (inLeaf > 0) {
        const side = across / max(w, 0.5)
        const shade = 0.38 + 0.22 * t + 0.12 * side
        const leafCol = vec3(vec3(0.12, 0.3, 0.17) * shade * 2.2)
        const edge = smoothstep(0.55, 1, abs(side)) * smoothstep(0.1, 0.6, t)
        const vein = (1 - smoothstep(0, 0.12, abs(side))) * 0.25
        col = vec3(mix(col, vec3(leafCol + rim * edge * 0.35 - vec3(0.03) * vein), inLeaf))
      }
      k += 1
    }

    // chậu đất nung
    const pq = vec2(P - vec2(potX, sillTop - 3))
    const pt = clamp(pq.y / 66, 0, 1)
    const pw = mix(25, 33, pt)
    const inPot = (1 - smoothstep(pw - 0.8, pw + 0.8, abs(pq.x))) * smoothstep(-0.8, 0.8, pq.y) * (1 - smoothstep(65.2, 66.8, pq.y))
    const pu = clamp(pq.x / pw, -1, 1)
    const potShade = 0.32 + 0.28 * pow(max(1 - pu * pu, 0), 0.5) + 0.25 * smoothstep(0.4, 1, pu)
    col = vec3(mix(col, vec3(vec3(0.78, 0.38, 0.24) * potShade + rim * 0.2 * smoothstep(0.75, 1, pu)), inPot))
    // vành chậu
    const rq = vec2(pq - vec2(0, 72))
    const inRim = (1 - smoothstep(36.2, 37.8, abs(rq.x))) * (1 - smoothstep(6.2, 7.8, abs(rq.y)))
    const ru = clamp(rq.x / 37, -1, 1)
    col = vec3(mix(col, vec3(vec3(0.84, 0.44, 0.28) * (0.42 + 0.3 * pow(max(1 - ru * ru, 0), 0.5)) + rim * 0.35 * smoothstep(0.3, 1, rq.y / 7)), inRim))

    // cốc cà phê sứ
    const mq = vec2(P - vec2(mugX, sillTop - 3))
    const mw = 27
    const mh = 58
    const cornerD = length(vec2(max(abs(mq.x) - (mw - 8), 0), max(8 - mq.y, 0))) - 8
    const inMug = (1 - smoothstep(-0.8, 0.8, cornerD)) * (1 - smoothstep(mh - 0.8, mh + 0.8, mq.y))
    const mu = clamp(mq.x / mw, -1, 1)
    let mugCol = vec3(vec3(0.92, 0.88, 0.84) * (0.36 + 0.34 * pow(max(1 - mu * mu, 0), 0.5) + 0.22 * smoothstep(0.3, 1, mu)))
    const band = (1 - smoothstep(4.2, 5.2, abs(mq.y - 38)))
    mugCol = vec3(mix(mugCol, vec3(vec3(0.85, 0.42, 0.32) * (0.5 + 0.35 * pow(max(1 - mu * mu, 0), 0.5))), band))
    mugCol = vec3(mugCol + rim * 0.45 * smoothstep(0.82, 1, mu) + vec3(1, 0.85, 0.7) * 0.25 * exp(-pow((mu - 0.55) / 0.08, 2)))
    // quai cốc
    const hq = vec2(mq - vec2(mw + 1, 32))
    const ring = abs(length(vec2(hq.x, hq.y * 1.1)) - 13)
    const inHandle = (1 - smoothstep(4, 5.5, ring)) * smoothstep(-1, 1, hq.x)
    col = vec3(mix(col, vec3(vec3(0.9, 0.86, 0.82) * 0.42 + rim * 0.4 * smoothstep(0, 1, hq.y / 13)), inHandle))
    col = vec3(mix(col, mugCol, inMug))
    // mặt cà phê và miệng cốc
    const top = vec2(vec2(mq.x / (mw - 2), (mq.y - mh) / 5))
    const inTop = 1 - smoothstep(0.92, 1.05, length(top))
    col = vec3(mix(col, vec3(0.16, 0.08, 0.04), inTop))
    const lip = abs(length(vec2(mq.x / mw, (mq.y - mh) / 6)) - 1)
    col = vec3(mix(col, vec3(0.95, 0.88, 0.8), (1 - smoothstep(0.03, 0.09, lip)) * step(0, mq.y - mh + 6)))

    // hơi nước bốc lên chậm
    const hh = mq.y - mh - 4
    if (hh > 0 && hh < 110) {
      let steam = 0
      for (const s of [-8, 7]) {
        const sway = sin(hh * 0.06 - time * 0.9 + s) * (2 + hh * 0.08) * (1 - still * 0.5)
        const dxs = mq.x - s - sway
        steam += exp(-(dxs * dxs) / (5 + hh * 0.35))
      }
      const fadeS = smoothstep(0, 12, hh) * (1 - smoothstep(45, 105, hh))
      const wisp = 0.55 + 0.45 * noise(vec2(P.x * 0.06, P.y * 0.035 - time * 0.45))
      col = vec3(mix(col, vec3(1, 0.95, 0.9), clamp(steam * fadeS * wisp * 0.22, 0, 0.35)))
    }
  }

  // khung cửa sổ gỗ sơn trắng ngà
  const e = min(min(p.point.x, size.x - p.point.x), min(p.point.y, size.y - p.point.y))
  const frame = 1 - smoothstep(21, 22.5, e)
  const bevel = smoothstep(14, 21, e)
  const wood = vec3(mix(vec3(0.95, 0.9, 0.83), vec3(0.78, 0.7, 0.6), bevel))
  col = vec3(col * (1 - 0.45 * exp(-max(e - 22, 0) / 10) * (1 - frame)))
  col = vec3(mix(col, wood, frame))

  return vec4(col, 1)
})

export default shader({ fps: 30, passes: [view] })
