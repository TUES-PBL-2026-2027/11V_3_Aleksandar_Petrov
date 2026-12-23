// everything round the seats, in scene metres (pitch centre 0,0, lawn y 0, +x nne goal, +z бул. „Рожен“); see memory/lokomotiv-sofia.md

/** the central yellow stairs and every other painted stair of Сектор А, by x */
export const A_STAIRS = [-51.4, -31.5, -11.6, -2.7, 2.1, 11.3, 31.1, 51.6]
export const A_TUNNEL = { x: -0.3, half: 1.9, rows: 8, stair: 1.1 }
export const A_HALL = { x: [-25.4, 25.6], z: [-98.8, -64.8], soffit: 10.5, fascia: 0.75 }
export const A_ANNEXES = [{ x: [-52.5, -26], z: [-81.4, -74], height: 5 }, { x: [27, 52.5], z: [-81.5, -74], height: 5 }]
export const A_HOSPITALITY = { x: [-11.6, 11.3], dividerY: 4.5 }

/** Сектор В's roof slab: depths are metres behind the front wall */
export const V_ROOF = { front: 7, back: 23.3, soffit: 13, top: 14, coffer: 0.5 }
// rear tips of the concrete fins [x, z], from the numbered google picks, ground-corrected for a 16 m height
export const V_FINS: [x: number, z: number][] = [
  [-115.7, 9.4], [-116.2, 14.3], [-113.9, 23.1], [-109.1, 31], [-103.6, 37.6], [-97.5, 45.3], [-90.4, 52.2], [-82.5, 57.7],
  [-74.1, 62.7], [-64.7, 66.4], [-56.1, 69], [-46.9, 70.5], [-37.6, 71.3], [-28.2, 71.3], [-18.9, 71.1], [-9.9, 71],
  [-0.6, 71], [8.6, 71], [17.4, 71], [26.6, 71], [35.9, 71], [44.7, 71.5], [53.9, 71.5], [62.3, 69.5],
  [70.7, 66.2], [79.5, 61.9], [86.9, 56.6], [93.5, 51.5], [99.4, 44.4], [104.7, 36.9], [108.9, 29.7], [112.4, 23.1],
  [115, 15.6], [115.9, 7.9],
]
export const V_FIN = { baseY: 9, tipY: 18.5, baseWidth: 1, tipWidth: 0.4 }
/** the nine portal aisles: `u` is metres along the stand from x = 0, growing left to right as seen from the pitch (towards -x); `seated` ones are built by the shared vomitories */
export const V_PORTALS = [
  { id: 'P1', slot: 'SE', degrees: 32, u: -108, seated: false },
  { id: 'P2', slot: 'SE', degrees: 49, u: -90.2, seated: false },
  { id: 'P3', slot: 'SE', degrees: 73, u: -65.1, seated: true },
  { id: 'P4', slot: 'SE', degrees: 90, u: -47.3, seated: true },
  { id: 'P5', slot: 'S', degrees: 90, u: 0, seated: true },
  { id: 'P6', slot: 'SW', degrees: 90, u: 47.8, seated: true },
  { id: 'P7', slot: 'SW', degrees: 107, u: 65, seated: true },
  { id: 'P8', slot: 'SW', degrees: 132, u: 90.4, seated: false },
  { id: 'P9', slot: 'SW', degrees: 151, u: 109.6, seated: false },
] as const
export const V_BOX = { x: [-12, 12], y: [8, 12] }
export const V_ANNEX = { x: [-40, 42], z: [67, 87], height: 6 }
/** the bare concrete ends: degrees round the bend's centre (0 is +x, 90 is +z), and the two yellow aisles of the north end */
export const V_ENDS = { SE: { from: 11, to: 62 }, SW: { from: 128, to: 169 }, yellowAisles: [38, 50] }

export const MASTS = [
  { x: -60.71, z: -51.39 }, { x: 64.64, z: -51.48 }, { x: -62.8, z: 38.81 }, { x: 62.41, z: 39.03 },
]
export const MAST_HEIGHT = 33
export const DUGOUTS = { from: 13.1, length: 8.4, back: -53.7, front: -51.3, height: 2.2 }
/** the red-framed led board at the south-west curve, about 21 m², facing the pitch */
export const SCOREBOARD = { x: -90, z: 16, width: 5.4, height: 3.9, bottom: 3 }
/** the outer edge of the old track from (+x/-z) round each end, and the straight lane in front of Сектор В */
export const TRACK = {
  north: [[53, -54.4], [65, -51], [75, -45], [84, -35], [90, -23], [93, -10], [94, 4]],
  south: [[-53, -54.4], [-61, -51], [-72, -45], [-81, -35], [-88, -23], [-92, -10], [-94, 5]],
  laneZ: [37, 44],
}
/** the green mats between Сектор А and the pitch: [x0, x1, z0, z1] */
export const TURF_PATCHES: [number, number, number, number][] = [
  [-22, -14, -48, -40.5], [14, 22, -48, -40.5], [-9, -6, -44.5, -40.5], [-2, 2, -54, -40.5],
]
