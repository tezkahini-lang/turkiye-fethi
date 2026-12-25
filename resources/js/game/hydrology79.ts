// Historically Accurate Natural Lakes & Major Rivers of Anatolia for Atlas20 (SVG 680x325)
// Natural historic bodies of water ONLY — NO modern dams/reservoirs!
// Uses exact Atlas projection: x = 34 * (lon - 25.1), y = 44 * (42.6 - lat)

const px = (lon: number) => Number((34 * (lon - 25.1)).toFixed(1))
const py = (lat: number) => Number((44 * (42.6 - lat)).toFixed(1))

function polyPath(coords: [number, number][]): string {
  return 'M' + coords.map(([lon, lat]) => `${px(lon)} ${py(lat)}`).join('L') + 'Z'
}

function linePath(coords: [number, number][]): string {
  if (coords.length < 2) return ''
  // Smooth quadratic Bezier curve through midpoints for natural organic river flow
  const pts = coords.map(([lon, lat]) => [px(lon), py(lat)] as const)
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = ((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1)
    const my = ((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1)
    d += `Q${pts[i][0]} ${pts[i][1]} ${mx} ${my}`
  }
  const last = pts[pts.length - 1]
  d += `L${last[0]} ${last[1]}`
  return d
}

export interface LakeFeature {
  id: string
  name: string
  salt?: boolean
  d: string
  lx: number
  ly: number
  minZoom: number
}

export interface RiverFeature {
  id: string
  name: string
  d: string
  width: number
  lx: number
  ly: number
  minZoom: number
}

export const TURKEY_LAKES: LakeFeature[] = [
  {
    id: 'van',
    name: 'Van Gölü',
    d: polyPath([
      [42.26, 38.48], [42.44, 38.68], [42.72, 38.80], [42.98, 38.88],
      [43.25, 38.94], [43.42, 38.96], [43.45, 38.86], [43.25, 38.76],
      [43.34, 38.62], [43.29, 38.46], [43.16, 38.34], [42.92, 38.30],
      [42.68, 38.34], [42.42, 38.38],
    ]),
    lx: px(42.88),
    ly: py(38.62),
    minZoom: 1.5,
  },
  {
    id: 'tuz',
    name: 'Tuz Gölü',
    salt: true,
    d: polyPath([
      [33.14, 39.06], [33.36, 39.08], [33.52, 38.88], [33.66, 38.62],
      [33.54, 38.46], [33.34, 38.52], [33.24, 38.72], [33.08, 38.86],
    ]),
    lx: px(33.38),
    ly: py(38.76),
    minZoom: 1.8,
  },
  {
    id: 'beysehir',
    name: 'Beyşehir Gölü',
    d: polyPath([
      [31.38, 37.94], [31.56, 37.96], [31.72, 37.76], [31.68, 37.60],
      [31.46, 37.62], [31.34, 37.78],
    ]),
    lx: px(31.53),
    ly: py(37.78),
    minZoom: 2.6,
  },
  {
    id: 'egirdir',
    name: 'Eğirdir Gölü',
    d: polyPath([
      [30.80, 38.25], [30.94, 38.22], [30.95, 37.98], [30.88, 37.84],
      [30.78, 37.94], [30.76, 38.12],
    ]),
    lx: px(30.86),
    ly: py(38.05),
    minZoom: 3.0,
  },
  {
    id: 'burdur',
    name: 'Burdur Gölü',
    d: polyPath([
      [30.10, 37.66], [30.28, 37.78], [30.25, 37.82], [30.06, 37.70],
    ]),
    lx: px(30.18),
    ly: py(37.74),
    minZoom: 3.6,
  },
  {
    id: 'iznik',
    name: 'İznik Gölü',
    d: polyPath([
      [29.34, 40.44], [29.52, 40.47], [29.71, 40.44], [29.68, 40.40],
      [29.48, 40.39], [29.34, 40.41],
    ]),
    lx: px(29.52),
    ly: py(40.43),
    minZoom: 3.2,
  },
  {
    id: 'ulubat',
    name: 'Ulubat Gölü',
    d: polyPath([
      [28.50, 40.18], [28.70, 40.20], [28.74, 40.14], [28.52, 40.13],
    ]),
    lx: px(28.61),
    ly: py(40.16),
    minZoom: 4.0,
  },
  {
    id: 'manyas',
    name: 'Kuş Gölü',
    d: polyPath([
      [27.88, 40.22], [28.05, 40.22], [28.04, 40.14], [27.88, 40.15],
    ]),
    lx: px(27.96),
    ly: py(40.18),
    minZoom: 4.2,
  },
  {
    id: 'sapanca',
    name: 'Sapanca',
    d: polyPath([
      [30.15, 40.72], [30.30, 40.73], [30.30, 40.69], [30.15, 40.69],
    ]),
    lx: px(30.22),
    ly: py(40.71),
    minZoom: 4.5,
  },
  {
    id: 'cildir',
    name: 'Çıldır Gölü',
    d: polyPath([
      [43.18, 41.12], [43.34, 41.10], [43.33, 40.96], [43.17, 40.98],
    ]),
    lx: px(43.25),
    ly: py(41.04),
    minZoom: 3.4,
  },
  {
    id: 'hazar',
    name: 'Hazar Gölü',
    d: polyPath([
      [39.32, 38.48], [39.52, 38.52], [39.53, 38.46], [39.34, 38.43],
    ]),
    lx: px(39.42),
    ly: py(38.47),
    minZoom: 4.2,
  },
  {
    id: 'bafa',
    name: 'Bafa Gölü',
    d: polyPath([
      [27.40, 37.52], [27.56, 37.52], [27.55, 37.47], [27.41, 37.48],
    ]),
    lx: px(27.48),
    ly: py(37.50),
    minZoom: 4.4,
  },
]

export const TURKEY_RIVERS: RiverFeature[] = [
  {
    id: 'kizilirmak',
    name: 'Kızılırmak',
    width: 1.75,
    d: linePath([
      [38.05, 39.90], [37.02, 39.72], [36.25, 39.35], [35.42, 38.92],
      [34.62, 38.74], [33.86, 39.02], [33.48, 39.58], [33.54, 40.18],
      [34.18, 40.66], [34.95, 41.06], [35.56, 41.28], [35.96, 41.72],
    ]),
    lx: px(34.35),
    ly: py(39.90),
    minZoom: 2.0,
  },
  {
    id: 'firat',
    name: 'Fırat',
    width: 1.85,
    d: linePath([
      [41.12, 39.96], [40.25, 39.72], [39.46, 39.66], [38.72, 39.35],
      [38.78, 38.80], [38.74, 38.30], [38.55, 37.76], [38.28, 37.48],
      [37.98, 37.02], [38.02, 36.80],
    ]),
    lx: px(38.98),
    ly: py(39.20),
    minZoom: 2.0,
  },
  {
    id: 'dicle',
    name: 'Dicle',
    width: 1.65,
    d: linePath([
      [39.58, 38.42], [40.12, 38.18], [40.25, 37.90], [40.82, 37.80],
      [41.40, 37.72], [41.88, 37.54], [42.19, 37.32], [42.36, 37.12],
    ]),
    lx: px(40.95),
    ly: py(37.88),
    minZoom: 2.1,
  },
  {
    id: 'sakarya',
    name: 'Sakarya',
    width: 1.55,
    d: linePath([
      [31.18, 39.32], [31.78, 39.52], [31.92, 40.02], [31.22, 40.10],
      [30.52, 40.14], [30.08, 40.38], [30.38, 40.78], [30.65, 41.12],
    ]),
    lx: px(30.92),
    ly: py(40.20),
    minZoom: 2.2,
  },
  {
    id: 'yesilirmak',
    name: 'Yeşilırmak',
    width: 1.45,
    d: linePath([
      [37.62, 40.12], [36.56, 40.32], [35.84, 40.66], [36.24, 40.82],
      [36.68, 41.18], [36.66, 41.38],
    ]),
    lx: px(36.32),
    ly: py(40.58),
    minZoom: 2.4,
  },
  {
    id: 'bmenderes',
    name: 'Büyük Menderes',
    width: 1.4,
    d: linePath([
      [30.14, 38.08], [29.42, 38.12], [28.94, 37.90], [28.32, 37.86],
      [27.76, 37.76], [27.20, 37.54],
    ]),
    lx: px(28.45),
    ly: py(37.94),
    minZoom: 2.5,
  },
  {
    id: 'gediz',
    name: 'Gediz',
    width: 1.3,
    d: linePath([
      [29.42, 39.04], [28.72, 38.78], [28.08, 38.56], [27.42, 38.62],
      [26.86, 38.58],
    ]),
    lx: px(28.18),
    ly: py(38.68),
    minZoom: 2.8,
  },
  {
    id: 'seyhan',
    name: 'Seyhan',
    width: 1.35,
    d: linePath([
      [36.02, 38.45], [35.54, 37.78], [35.34, 37.22], [35.32, 36.96],
      [35.02, 36.74],
    ]),
    lx: px(35.42),
    ly: py(37.45),
    minZoom: 2.8,
  },
  {
    id: 'ceyhan',
    name: 'Ceyhan',
    width: 1.35,
    d: linePath([
      [37.20, 38.20], [36.75, 37.64], [36.18, 37.36], [35.80, 37.02],
      [35.56, 36.68],
    ]),
    lx: px(36.32),
    ly: py(37.48),
    minZoom: 2.8,
  },
  {
    id: 'goksu',
    name: 'Göksu',
    width: 1.2,
    d: linePath([
      [32.52, 37.02], [33.18, 36.72], [33.54, 36.56], [33.94, 36.34],
      [34.04, 36.28],
    ]),
    lx: px(33.36),
    ly: py(36.66),
    minZoom: 3.1,
  },
  {
    id: 'coruh',
    name: 'Çoruh',
    width: 1.3,
    d: linePath([
      [40.22, 40.25], [40.96, 40.48], [41.58, 40.82], [41.82, 41.20],
      [41.68, 41.52],
    ]),
    lx: px(41.22),
    ly: py(40.76),
    minZoom: 2.8,
  },
  {
    id: 'aras',
    name: 'Aras',
    width: 1.35,
    d: linePath([
      [41.45, 39.68], [42.18, 40.06], [42.98, 40.16], [43.62, 40.12],
      [44.45, 39.95], [44.78, 39.68],
    ]),
    lx: px(43.20),
    ly: py(40.22),
    minZoom: 2.7,
  },
  {
    id: 'meric',
    name: 'Meriç',
    width: 1.3,
    d: linePath([
      [26.52, 41.72], [26.56, 41.36], [26.44, 41.02], [26.22, 40.74],
      [26.06, 40.72],
    ]),
    lx: px(26.48),
    ly: py(41.22),
    minZoom: 2.8,
  },
]
