import type { Register, ThemeSetArgs, ThemeSound, ThemeStyle } from 'claude-code'

import { makeColors } from './make-colors.js'

// Cảnh nền: nhìn qua khung cửa sổ ra biển lúc bình minh.
// Lớp cảnh (bầu trời, mặt trời, biển) dùng viewBox 1600x1000 và slice để phủ kín.
// Lớp cửa sổ (khung, rèm, bậu cửa, đồ trang trí) bám theo mép thật của khung hình.

const SUN_X = 1120
const HORIZON = 600

// Số ngẫu nhiên cố định, để cảnh lần nào cũng giống nhau.
let seed = 20261207
function rand(): number {
  seed = (seed + 0x6d2b79f5) | 0
  let t = seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const r1 = (n: number) => Math.round(n * 10) / 10

// Vệt phản chiếu của mặt trời trên mặt nước.
function reflection(): string {
  const out: string[] = []
  for (let i = 0; i < 64; i++) {
    const t = i / 63
    const y = HORIZON + 5 + Math.pow(t, 1.5) * 385
    const spread = 18 + (y - HORIZON) * 0.62
    const w = spread * (0.35 + rand() * 0.75)
    const x = SUN_X - w / 2 + (rand() - 0.5) * spread * 0.5
    const h = 1.6 + t * 4.5
    const color = rand() > 0.45 ? '#ffd98a' : '#ff9a5a'
    const op = r1((1 - t * 0.7) * 0.9 * 10) / 10
    out.push(
      `<rect class="sh s${(i % 4) + 1}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" rx="${r1(h / 2)}" fill="${color}" opacity="${op}"/>`,
    )
  }
  return out.join('')
}

// Những đốm sáng lấp lánh trên sóng.
function star(x: number, y: number, s: number): string {
  const q = s * 0.22
  return `M${r1(x)} ${r1(y - s)}L${r1(x + q)} ${r1(y - q)}L${r1(x + s)} ${r1(y)}L${r1(x + q)} ${r1(y + q)}L${r1(x)} ${r1(y + s)}L${r1(x - q)} ${r1(y + q)}L${r1(x - s)} ${r1(y)}L${r1(x - q)} ${r1(y - q)}Z`
}
function sparkles(): string {
  const out: string[] = []
  for (let i = 0; i < 46; i++) {
    const near = i < 30
    const y = HORIZON + 12 + rand() * 370
    const spread = near ? 60 + (y - HORIZON) * 0.8 : 1600
    const x = near ? SUN_X + (rand() - 0.5) * spread : rand() * 1600
    const s = 3 + rand() * 7 * ((y - HORIZON) / 380 + 0.4)
    out.push(`<path class="tw t${(i % 5) + 1}" d="${star(x, y, s)}" fill="#fff3d6" opacity="0.75"/>`)
  }
  return out.join('')
}

// Những đường sóng chạy ngang.
function waves(): string {
  const rows = [
    { y: 625, a: 2, l: 46, w: 1, op: 0.18 },
    { y: 660, a: 3, l: 60, w: 1.2, op: 0.2 },
    { y: 705, a: 4, l: 80, w: 1.5, op: 0.2 },
    { y: 765, a: 5, l: 104, w: 1.8, op: 0.22 },
    { y: 840, a: 7, l: 134, w: 2.2, op: 0.22 },
    { y: 930, a: 9, l: 170, w: 2.8, op: 0.24 },
  ]
  return rows
    .map((row, i) => {
      let d = `M-300 ${row.y}`
      for (let x = -300; x < 1900; x += row.l) {
        d += `q${row.l / 4} ${-row.a} ${row.l / 2} 0t${row.l / 2} 0`
      }
      return `<path class="wv v${(i % 3) + 1}" d="${d}" fill="none" stroke="#ffc9a0" stroke-width="${row.w}" stroke-linecap="round" opacity="${row.op}"/>`
    })
    .join('')
}

// Tia nắng toả ra từ mặt trời: lên trời và xuống mặt nước.
function rays(): string {
  const out: string[] = []
  const wedge = (deg: number, width: number, cls: string, op: number) => {
    const a = (deg * Math.PI) / 180
    const b = (width * Math.PI) / 180
    const R = 1700
    const x1 = SUN_X + Math.cos(a - b) * R
    const y1 = HORIZON + Math.sin(a - b) * R
    const x2 = SUN_X + Math.cos(a + b) * R
    const y2 = HORIZON + Math.sin(a + b) * R
    out.push(
      `<path class="${cls}" d="M${SUN_X} ${HORIZON}L${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}Z" fill="url(#rayG)" opacity="${op}"/>`,
    )
  }
  ;[-168, -150, -128, -108, -84, -62, -40, -22, -10].forEach((d, i) =>
    wedge(d, 1.4 + (i % 3) * 1.1, i % 2 ? 'ra' : 'rb', 0.55),
  )
  ;[14, 32, 58, 96, 128, 150, 166].forEach((d, i) => wedge(d, 1 + (i % 2) * 0.9, i % 2 ? 'rb' : 'ra', 0.35))
  return out.join('')
}

// Vài ngôi sao còn sót lại trên nền trời sớm.
function starsSky(): string {
  const out: string[] = []
  for (let i = 0; i < 26; i++) {
    const x = rand() * 1600
    const y = rand() * 240
    out.push(
      `<circle class="st t${(i % 5) + 1}" cx="${r1(x)}" cy="${r1(y)}" r="${r1(0.8 + rand() * 1.3)}" fill="#fff" opacity="${r1(0.25 + rand() * 0.4)}"/>`,
    )
  }
  return out.join('')
}

const gull = (x: number, y: number, s: number, cls: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path class="flap ${cls}" d="M-16 0Q-8 -8 0 0Q8 -8 16 0" fill="none" stroke="#2a1d3f" stroke-width="2.4" stroke-linecap="round"/></g>`

const SCENE_LAYER = `
<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#141a3f"/><stop offset="0.32" stop-color="#36295f"/><stop offset="0.58" stop-color="#83396b"/><stop offset="0.78" stop-color="#d9585a"/><stop offset="0.93" stop-color="#f6984f"/><stop offset="1" stop-color="#ffcb78"/>
</linearGradient>
<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#d86a5c"/><stop offset="0.12" stop-color="#7a3f6a"/><stop offset="0.45" stop-color="#2c2a5a"/><stop offset="1" stop-color="#0e1231"/>
</linearGradient>
<radialGradient id="sunG"><stop offset="0" stop-color="#fff4cf"/><stop offset="0.35" stop-color="#ffb45a"/><stop offset="0.78" stop-color="#ff5530"/><stop offset="1" stop-color="#d8281f"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#ffbe72" stop-opacity="0.75"/><stop offset="0.35" stop-color="#ff7a4a" stop-opacity="0.32"/><stop offset="1" stop-color="#ff5a3a" stop-opacity="0"/></radialGradient>
<radialGradient id="rayG" gradientUnits="userSpaceOnUse" cx="${SUN_X}" cy="${HORIZON}" r="1100"><stop offset="0" stop-color="#ffe3b0" stop-opacity="0.55"/><stop offset="0.55" stop-color="#ffd3a0" stop-opacity="0.12"/><stop offset="1" stop-color="#ffd3a0" stop-opacity="0"/></radialGradient>
<clipPath id="above"><rect x="0" y="0" width="1600" height="${HORIZON + 1}"/></clipPath>
</defs>
<rect width="1600" height="${HORIZON + 2}" fill="url(#sky)"/>
${starsSky()}
<g class="rays">${rays()}</g>
<g class="cl c1" fill="#f3907e" opacity="0.5"><ellipse cx="300" cy="455" rx="190" ry="9"/><ellipse cx="420" cy="470" rx="140" ry="6"/><ellipse cx="1450" cy="430" rx="170" ry="8"/></g>
<g class="cl c2" fill="#ffb486" opacity="0.45"><ellipse cx="760" cy="520" rx="230" ry="7"/><ellipse cx="1330" cy="540" rx="200" ry="6"/><ellipse cx="180" cy="548" rx="160" ry="5"/></g>
<g class="cl c3" fill="#5c3c78" opacity="0.6"><ellipse cx="560" cy="330" rx="260" ry="12"/><ellipse cx="640" cy="342" rx="160" ry="7" fill="#c86a86"/><ellipse cx="1260" cy="300" rx="220" ry="10"/><ellipse cx="1210" cy="311" rx="140" ry="6" fill="#c86a86"/></g>
<g clip-path="url(#above)"><g class="sun">
<circle class="glow" cx="${SUN_X}" cy="${HORIZON}" r="440" fill="url(#glow)"/>
<circle cx="${SUN_X}" cy="${HORIZON}" r="80" fill="url(#sunG)"/>
</g></g>
<path d="M0 ${HORIZON} L0 566 Q55 546 118 556 Q188 522 262 550 Q330 562 384 590 L420 ${HORIZON} Z" fill="#2a1d45"/>
<path d="M1500 ${HORIZON} Q1540 588 1600 584 L1600 ${HORIZON} Z" fill="#2a1d45"/>
<rect y="${HORIZON}" width="1600" height="${1000 - HORIZON}" fill="url(#sea)"/>
<line x1="0" y1="${HORIZON}" x2="1600" y2="${HORIZON}" stroke="#ffd7a0" stroke-width="1.2" opacity="0.6"/>
${waves()}
<g>${reflection()}</g>
${sparkles()}
<g class="boat"><g transform="translate(560 ${HORIZON})" fill="#2a1d45"><path d="M-22 -1L22 -1L15 6L-15 6Z"/><path d="M1 -3L1 -48L22 -4Z"/><path d="M-2 -4L-2 -38L-19 -4Z"/></g></g>
<g class="gulls">${gull(260, 250, 1, 'f1')}${gull(318, 228, 0.8, 'f2')}${gull(372, 268, 0.9, 'f3')}${gull(700, 190, 0.6, 'f2')}</g>
</svg>`

// Rèm cửa (vẽ cho bên trái, bên phải là bản lật ngược).
const CURTAIN = `
<g class="sway">
<path d="M0 18H236C214 130 200 262 162 402C134 500 108 560 98 612C120 704 150 824 178 1000H0Z" fill="url(#cloth)"/>
<g fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2">
<path d="M46 18C52 220 46 420 36 612C42 760 50 880 56 1000"/>
<path d="M104 18C110 220 96 430 70 612C86 760 100 880 112 1000"/>
<path d="M168 18C160 210 140 400 92 612C116 750 134 880 150 1000"/>
</g>
<g fill="#d9b48c">${[20, 70, 120, 170, 220].map(x => `<circle cx="${x}" cy="22" r="7" fill="none" stroke="#d9b48c" stroke-width="3"/>`).join('')}</g>
<ellipse cx="96" cy="614" rx="30" ry="10" fill="#e8906c"/>
<path d="M96 600l7 14l-7 14l-7 -14Z" fill="#ffd2a8"/>
</g>`

const CHIME = `
<g class="chime">
<line x1="1300" y1="26" x2="1300" y2="118" stroke="#e9d9c4" stroke-width="1.6"/>
<ellipse cx="1300" cy="122" rx="34" ry="7" fill="none" stroke="#d9b48c" stroke-width="3"/>
${[-26, -9, 9, 26]
  .map((dx, i) => {
    const len = [70, 104, 92, 62][i] ?? 80
    const x = 1300 + dx
    const y = 124 + len
    return `<line x1="${x}" y1="124" x2="${x}" y2="${y}" stroke="#e9d9c4" stroke-width="1.2"/><path d="M${x - 9} ${y + 2}Q${x} ${y - 12} ${x + 9} ${y + 2}Q${x} ${y + 16} ${x - 9} ${y + 2}Z" fill="${i % 2 ? '#f6c9b4' : '#fde7d3'}"/><path d="M${x} ${y - 4}V${y + 10}M${x - 4} ${y - 2}L${x - 2} ${y + 9}M${x + 4} ${y - 2}L${x + 2} ${y + 9}" stroke="#d99a86" stroke-width="0.9"/>`
  })
  .join('')}
<line x1="1300" y1="124" x2="1300" y2="250" stroke="#e9d9c4" stroke-width="1.2"/>
<path d="M1300 250l6 13l14 1l-11 9l4 14l-13 -8l-13 8l4 -14l-11 -9l14 -1Z" fill="#f2955f"/>
</g>`

const SILL_LEFT = `
<g class="plant">
<path class="leaf l1" d="M128 900C96 850 64 836 40 842C66 862 92 884 128 900Z" fill="#3f8a62"/>
<path class="leaf l2" d="M132 896C120 836 128 800 152 776C158 820 150 862 132 896Z" fill="#4f9d70"/>
<path class="leaf l3" d="M136 900C168 858 204 846 230 852C204 872 172 890 136 900Z" fill="#3a7d58"/>
<path class="leaf l1" d="M132 902C104 872 98 846 106 820C124 846 132 872 132 902Z" fill="#5aad7c"/>
<path class="leaf l2" d="M136 900C146 868 168 846 190 840C178 866 160 886 136 900Z" fill="#6bbd8a"/>
</g>
<path d="M88 900H180L170 968H98Z" fill="#c8704e"/>
<rect x="82" y="892" width="104" height="14" rx="4" fill="#dd8660"/>
<path d="M248 962c0 -14 12 -24 26 -24c12 0 20 8 20 18c0 8 -6 14 -14 14c-6 0 -10 -4 -10 -9c0 -4 3 -7 7 -7" fill="none" stroke="#f3d3bd" stroke-width="4" stroke-linecap="round"/>
<path d="M240 968c6 -24 50 -30 62 -4Z" fill="#f6dccb"/>`

const SILL_RIGHT = `
<path d="M1318 966l9 -19l9 19l20 2l-15 12l5 18l-19 -10l-19 10l5 -18l-15 -12Z" fill="#f08a5d" transform="rotate(-12 1327 975)"/>
<rect x="1420" y="904" width="78" height="66" rx="10" fill="#f4ede4"/>
<rect x="1420" y="922" width="78" height="10" fill="#e8906c"/>
<path d="M1498 918c26 0 26 36 0 36" fill="none" stroke="#f4ede4" stroke-width="8"/>
<ellipse cx="1459" cy="906" rx="36" ry="5" fill="#5a3826"/>
<g fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round">
<path class="steam p1" d="M1446 892c-10 -16 10 -24 0 -42" opacity="0.4"/>
<path class="steam p2" d="M1466 890c-10 -18 12 -26 0 -46" opacity="0.4"/>
</g>`

const WINDOW_LAYER = `
<defs>
<linearGradient id="cloth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff4ea" stop-opacity="0.82"/><stop offset="0.6" stop-color="#ffe9dc" stop-opacity="0.55"/><stop offset="1" stop-color="#ffd9c8" stop-opacity="0.32"/></linearGradient>
<radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#0b0d22" stop-opacity="0"/><stop offset="1" stop-color="#0b0d22" stop-opacity="0.55"/></radialGradient>
</defs>
<rect width="100%" height="100%" fill="url(#vig)"/>
<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax meet">
<rect x="-6000" y="932" width="13600" height="80" fill="#efe3d1"/>
<rect x="-6000" y="932" width="13600" height="4" fill="#ffffff" opacity="0.5"/>
</svg>
<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMinYMin meet">${CURTAIN}</svg>
<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMaxYMin meet"><g transform="translate(1600 0) scale(-1 1)">${CURTAIN}</g>${CHIME}</svg>
<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMinYMax meet"><g transform="translate(30 -40)">${SILL_LEFT}</g></svg>
<svg width="100%" height="100%" viewBox="0 0 1600 1000" preserveAspectRatio="xMaxYMax meet"><g transform="translate(-30 -40)">${SILL_RIGHT}</g></svg>
<rect x="0" y="14" width="100%" height="10" rx="5" fill="#c99d72"/>
<rect width="100%" height="100%" fill="none" stroke="#7d5b43" stroke-width="58"/>
<rect width="100%" height="100%" fill="none" stroke="#f1e5d3" stroke-width="44"/>`

const CSS = `<style>
.sun{animation:rise 40s ease-out both}
@keyframes rise{from{transform:translateY(52px)}to{transform:translateY(0)}}
.glow{transform-box:fill-box;transform-origin:center;animation:breathe 10s ease-in-out infinite alternate}
@keyframes breathe{from{opacity:0.8;transform:scale(0.96)}to{opacity:1;transform:scale(1.04)}}
.rays{transform-origin:${SUN_X}px ${HORIZON}px;animation:fan 28s ease-in-out infinite alternate}
@keyframes fan{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}
.ra{animation:pulse 9s ease-in-out infinite alternate}
.rb{animation:pulse 13s ease-in-out -4s infinite alternate}
@keyframes pulse{from{opacity:0.2}to{opacity:0.6}}
.sh{animation:shim 3s ease-in-out infinite alternate}
.s2{animation-duration:3.8s;animation-delay:-1s}
.s3{animation-duration:4.6s;animation-delay:-2s}
.s4{animation-duration:5.4s;animation-delay:-3s}
@keyframes shim{from{opacity:0.25;transform:translateX(-7px)}to{opacity:0.95;transform:translateX(7px)}}
.tw,.st{transform-box:fill-box;transform-origin:center;animation:twinkle 4.5s ease-in-out infinite}
.t2{animation-duration:5.5s;animation-delay:-1.2s}
.t3{animation-duration:6.5s;animation-delay:-2.6s}
.t4{animation-duration:7.5s;animation-delay:-3.4s}
.t5{animation-duration:8.5s;animation-delay:-5s}
@keyframes twinkle{0%,100%{opacity:0.08;transform:scale(0.4)}50%{opacity:0.95;transform:scale(1)}}
.st{animation-name:dim}
@keyframes dim{0%,100%{opacity:0.15}50%{opacity:0.6}}
.wv{animation:drift 22s ease-in-out infinite alternate}
.v2{animation-duration:30s;animation-delay:-8s}
.v3{animation-duration:38s;animation-delay:-15s}
@keyframes drift{from{transform:translateX(-60px)}to{transform:translateX(60px)}}
.cl{animation:float 90s ease-in-out infinite alternate}
.c2{animation-duration:120s}
.c3{animation-duration:150s;animation-delay:-40s}
@keyframes float{from{transform:translateX(-50px)}to{transform:translateX(50px)}}
.boat{animation:sail 120s ease-in-out infinite alternate}
@keyframes sail{from{transform:translateX(0)}to{transform:translateX(140px)}}
.gulls{animation:fly 80s linear infinite}
@keyframes fly{0%{transform:translateX(-500px)}100%{transform:translateX(1900px)}}
.flap{transform-box:fill-box;transform-origin:center;animation:flap 2.4s ease-in-out infinite alternate}
.f2{animation-delay:-0.8s}.f3{animation-delay:-1.6s}
@keyframes flap{from{transform:scaleY(1)}to{transform:scaleY(0.45)}}
.sway{transform-origin:0 0;animation:sway 11s ease-in-out infinite alternate}
@keyframes sway{from{transform:skewX(-0.8deg)}to{transform:skewX(0.8deg)}}
.chime{transform-origin:1300px 26px;animation:chime 7s ease-in-out infinite alternate}
@keyframes chime{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
.leaf{transform-box:fill-box;transform-origin:left bottom;animation:leaf 8s ease-in-out infinite alternate}
.l2{animation-duration:10s}.l3{animation-duration:12s;transform-origin:left center}
@keyframes leaf{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}
.steam{animation:steam 6s ease-in-out infinite}
.p2{animation-delay:-3s}
@keyframes steam{0%{opacity:0;transform:translateY(8px)}40%{opacity:0.45}100%{opacity:0;transform:translateY(-22px)}}
</style>`

const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">${CSS}<rect width="100%" height="100%" fill="#141a3f"/>${SCENE_LAYER}${WINDOW_LAYER}</svg>`.replace(
  /\n/g,
  '',
)


// Bảng màu: xanh tím của trời biển lúc rạng đông, điểm cam san hô của mặt trời.
const { theme, problems } = makeColors({
  label: 'Bình minh trên biển',
  only: 'dark',
  roles: { accent: '#ff8a5c', danger: '#ef5350', success: '#5cc28a', warning: '#f2b24c', pro: '#b48cf0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#151931',
        'surface-1': '#1c2140',
        'surface-2': '#23294b',
        'surface-3': '#292f53',
        'text-primary': '#f7eee6',
        'text-secondary': '#d7cdd8',
        'text-muted': '#aea7c0',
      },
    },
  },
})

// Khung tin nhắn: tin của anh ấm như nắng sớm, câu trả lời như ô kính mờ sương.
const STYLE: ThemeStyle = {
  Text: { fontSize: 15, lineHeight: 24 },
  Heading: { color: '#ffc49a' },
  UserMessage: {
    color: '#2a1622',
    backgroundColor: '#ffb48a',
    fill: { gradient: { angle: 120, stops: ['#ffd29ad4', '#ffa47ed4', '#ff8f7ad4'] } },
    radius: [18, 18, 4, 18],
    paddingX: 16,
    paddingY: 10,
    shadow: { y: 4, blur: 16, color: '#ff7a4a55' },
  },
}

// Tiếng biển: nền sóng dâng hạ, sóng vỗ bờ, bọt tan; xa xa hải âu kêu và chim nhỏ ríu rít.
const SOUND: ThemeSound = {
  ambience: {
    layers: [
      // Biển thở: tiếng rì rào trầm, dâng lên hạ xuống khoảng 10 giây một nhịp.
      { wave: 'brown', drone: true, gain: 0.26, filter: { type: 'lowpass', hz: 320, to: 950 }, tremolo: { hz: 0.1, depth: 0.55 } },
      // Từng con sóng vỗ bờ, dâng chậm rồi rút dài.
      { wave: 'pink', scatter: 0.12, gain: 0.2, attack: 1.0, release: 2.8, filter: { type: 'lowpass', hz: 1800, to: 500 } },
      // Bọt sóng lăn tăn tan trên cát.
      { wave: 'white', scatter: 0.1, gain: 0.05, attack: 0.6, release: 2.4, filter: { type: 'highpass', hz: 3500 }, pan: 0.3 },
      // Hải âu kêu xa xa, tiếng rơi xuống.
      { wave: 'triangle', notes: ['A5', 'G5', 'B5'], scatter: 0.05, gain: 0.05, attack: 0.04, release: 0.45, glide: -5, filter: { type: 'bandpass', hz: 1100 }, pan: -0.6 },
      // Chim nhỏ ríu rít ven bờ.
      { wave: 'sine', notes: ['E7', 'G7', 'D7'], step: 0.08, scatter: 0.07, gain: 0.03, attack: 0.005, release: 0.07, glide: 3, pan: 0.55 },
    ],
    reverb: 0.35,
  },
  cues: {
    send: { layers: [{ wave: 'bell', notes: ['E6'], gain: 0.12, release: 0.8 }] },
    done: { layers: [{ wave: 'bell', notes: ['C6', 'G6'], step: 0.14, gain: 0.14, release: 1.2 }], reverb: 0.3 },
  },
}

const BASE: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'binh-minh', glass: { blur: 3, tint: '#0d1029', opacity: 0.5 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set
    try {
      set = await $.theme.set({ ...BASE, style: STYLE, sound: SOUND })
    } catch (error) {
      $.ui.log(String(error))
      try {
        set = await $.theme.set({ ...BASE, style: STYLE })
      } catch (error2) {
        $.ui.log(String(error2))
        set = await $.theme.set(BASE)
      }
    }
    if (!set.isDrawn) {
      $.ui.log(set.reason)
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    return (
      <Shader module="./bien.ts">
        <Svg
          source={SCENE}
          alt="Nhìn qua khung cửa sổ ra biển lúc bình minh: mặt trời đỏ đang lên trên đường chân trời, nắng lấp lánh trên sóng"
          isInteractive
        />
      </Shader>
    )
  })
}
