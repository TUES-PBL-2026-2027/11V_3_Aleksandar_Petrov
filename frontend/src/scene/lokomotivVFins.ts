import { BufferGeometry, ExtrudeGeometry, Matrix4, Shape, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V_FIN, V_ROOF } from '../demo/lokomotivSofia'
import { beamMatrix } from './band'
import { V_BACK_D, V_FIN_STATIONS } from './lokomotivVKit'

const FIN_THICK = 0.56
const EYE_OFFSET = 0.22

export function buildVFins() {
  const finGeos: BufferGeometry[] = []
  const cableMatrices: Matrix4[] = []
  const anchorMatrices: Matrix4[] = []

  const up = new Vector3(0, 1, 0)

  for (const fin of V_FIN_STATIONS) {
    // local radial plane: u = metres behind front wall, v = height y
    const backTipD = fin.depth
    const roofBackD = V_ROOF.back
    const roofFrontD = V_ROOF.front
    const topY = V_FIN.tipY
    const roofTop = V_ROOF.top
    const baseY = V_FIN.baseY

    // tapered brutalist concrete fin profile: straight clean outer slope from rear pier to cable eye
    const pts: [number, number][] = [
      [V_BACK_D - 0.1, 0],
      [roofBackD + 2.6, 0],
      [roofBackD + 3.2, baseY - 1.5],
      [backTipD - 0.55, topY],
      [backTipD - 1.55, topY],
      [roofBackD - 1.0, roofTop],
      [V_BACK_D - 0.1, V_ROOF.soffit],
    ]

    const shape = new Shape(pts.map(([d, y]) => new Vector2(d, y)))
    const g = new ExtrudeGeometry(shape, { depth: FIN_THICK, bevelEnabled: false })
    g.translate(0, 0, -FIN_THICK / 2)

    // map shape local (d, y, along) -> world space at this fin's radial station
    const origin = fin.at(0, 0)
    const basis = new Matrix4().makeBasis(
      new Vector3(fin.nx, 0, fin.nz),
      up,
      new Vector3(fin.tx, 0, fin.tz),
    ).setPosition(origin)
    g.applyMatrix4(basis)
    finGeos.push(g)

    // small concrete collar/cap at the cable anchor head (right-handed basis)
    const head = fin.at(backTipD - 1.05, topY - 0.35)
    const capM = new Matrix4().makeBasis(
      new Vector3(fin.nz, 0, -fin.nx),
      up,
      new Vector3(fin.nx, 0, fin.nz),
    )
    capM.scale(new Vector3(FIN_THICK + 0.16, 0.48, 1.15))
    capM.setPosition(head)
    anchorMatrices.push(capM)

    // paired diagonal steel stay cables down to the cantilevered leading slab edge
    for (const side of [-1, 1]) {
      const a = fin.at(backTipD - 1.4, topY - 0.45, side * EYE_OFFSET)
      const b = fin.at(roofFrontD + 0.45, roofTop - 0.08, side * EYE_OFFSET)
      cableMatrices.push(beamMatrix(a, b, 0.075))
    }
  }

  return {
    fins: mergeGeometries(finGeos)!,
    cables: cableMatrices,
    anchors: anchorMatrices,
  }
}
