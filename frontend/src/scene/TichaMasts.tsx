import { PoleMasts } from './PoleMasts'

const MASTS = [
  { x: 68.3, z: -54, foot: 4.4 }, { x: -74.5, z: 46.5, foot: 2.2 }, { x: 76, z: 50.5, foot: 4 }, { x: -76.3, z: -46.3, foot: 4.3 },
]
const HEAD = { cols: 6, rows: 5, dx: 0.78, dy: 0.72, tilt: 0.42 }

export function TichaMasts() {
  return <PoleMasts masts={MASTS} height={31} head={HEAD} />
}
