import { type Bag, ROOF, roofY, STAND } from './bistritsaMainKit'

/** corrugated sage roof, striped underside, steel framing, 10 tie-rod posts and 3 TV boxes */
export function buildRoof(bag: Bag) {
  const { xMin, xMax, frontZ, backZ, fasciaH, frames, postZ, postH, colZ, tvBoxes } = ROOF
  const yf = roofY(frontZ)
  const yb = roofY(backZ)
  const midX = (xMin + xMax) / 2
  const spanX = xMax - xMin

  // corrugated top sheet (slightly above beams so it never z-fights)
  bag.quad(
    'roofTop',
    [xMin, yf + 0.08, frontZ],
    [xMax, yf + 0.08, frontZ],
    [xMax, yb + 0.08, backZ],
    [xMin, yb + 0.08, backZ],
    [0, 0, 1, 0, 1, 1, 0, 1],
  )
  // striped green / off-white underside sheet
  bag.quad(
    'roofUnder',
    [xMin, yf + 0.01, frontZ],
    [xMin, yb + 0.01, backZ],
    [xMax, yb + 0.01, backZ],
    [xMax, yf + 0.01, frontZ],
    [0, 0, 0, 1, 1, 1, 1, 0],
  )

  // deep pale-green front fascia with thin white lower trim and thin top rail
  bag.box('paleGreen', [midX, yf + fasciaH / 2 - 0.06, frontZ + 0.08], spanX + 0.16, fasciaH, 0.18)
  bag.box('white', [midX, yf - 0.08, frontZ + 0.09], spanX + 0.16, 0.1, 0.19)
  bag.beam('darkGreen', [xMin, yf + fasciaH + 0.16, frontZ + 0.05], [xMax, yf + fasciaH + 0.16, frontZ + 0.05], 0.04)
  for (let x = xMin; x <= xMax + 0.1; x += 4.4) {
    const px = Math.min(x, xMax)
    bag.beam('darkGreen', [px, yf + fasciaH - 0.06, frontZ + 0.05], [px, yf + fasciaH + 0.16, frontZ + 0.05], 0.035)
  }
  // fascia end caps
  for (const x of [xMin, xMax]) {
    bag.beam('paleGreen', [x, yf + 0.25, frontZ], [x, yb + 0.18, backZ], 0.16, 0.5)
  }

  // longitudinal steel purlins under the roof
  for (const z of [frontZ + 0.2, -47.2, -50.6, colZ, backZ + 0.25]) {
    const y = roofY(z) - 0.14
    bag.beam('darkGreen', [xMin + 0.15, y, z], [xMax - 0.15, y, z], 0.14, 0.18)
  }

  // 10 structural frames: underside beams, rear columns, roof posts, and V tie rods
  for (let i = 0; i < frames.length; i++) {
    const x = frames[i]
    // front-to-back roof beam
    bag.beam('darkGreen', [x, yf - 0.14, frontZ + 0.1], [x, yb - 0.14, backZ + 0.15], 0.16, 0.22)
    // rear steel column behind the top row
    const colTopY = roofY(colZ) - 0.14
    bag.beam('darkGreen', [x, STAND.topY, colZ], [x, colTopY, colZ], 0.26, 0.26)
    // knee brace from rear column forward to underside beam
    bag.beam('darkGreen', [x, colTopY - 1.1, colZ], [x, roofY(colZ + 1.4) - 0.14, colZ + 1.4], 0.1, 0.1)

    // post rising above the roof
    const baseY = roofY(postZ) + 0.06
    const topY = baseY + postH
    bag.beam('darkGreen', [x, baseY, postZ], [x, topY, postZ], 0.18, 0.18)
    // V-shaped diagonal tie rods forward to near the front edge and back to rear edge
    const fSpread = 1.65
    const bSpread = 1.25
    const fZ = frontZ - 1.2
    const bZ = backZ + 0.6
    for (const dir of [-1, 1]) {
      bag.beam('darkGreen', [x, topY - 0.08, postZ], [x + dir * fSpread, roofY(fZ) + 0.08, fZ], 0.06, 0.06)
      bag.beam('darkGreen', [x, topY - 0.08, postZ], [x + dir * bSpread, roofY(bZ) + 0.08, bZ], 0.055, 0.055)
    }
    // central straight tie rods
    bag.beam('darkGreen', [x, topY - 0.08, postZ], [x, roofY(fZ) + 0.08, fZ], 0.06, 0.06)
    bag.beam('darkGreen', [x, topY - 0.08, postZ], [x, roofY(bZ) + 0.08, bZ], 0.055, 0.055)

    // X-bracing between adjacent frames on the underside
    if (i < frames.length - 1) {
      const nx = frames[i + 1]
      const z1 = -44.6
      const z2 = -50.6
      bag.beam('darkGreen', [x, roofY(z1) - 0.14, z1], [nx, roofY(z2) - 0.14, z2], 0.065, 0.065)
      bag.beam('darkGreen', [nx, roofY(z1) - 0.14, z1], [x, roofY(z2) - 0.14, z2], 0.065, 0.065)
      const z3 = -53.4
      const z4 = -58.2
      bag.beam('darkGreen', [x, roofY(z3) - 0.14, z3], [nx, roofY(z4) - 0.14, z4], 0.06, 0.06)
      bag.beam('darkGreen', [nx, roofY(z3) - 0.14, z3], [x, roofY(z4) - 0.14, z4], 0.06, 0.06)
      // longitudinal tie bar linking neighboring post tops
      bag.beam('darkGreen', [x, topY - 0.1, postZ], [nx, topY - 0.1, postZ], 0.045, 0.045)
    }
  }

  // 3 TV boxes on the front edge top (white sides, teal roof, dark glass facing +z)
  for (const tx of tvBoxes) {
    const [bw, bh, bd] = [1.6, 1.4, 1.3]
    const bz = frontZ - bd / 2 - 0.12
    const by = roofY(bz) + 0.06
    // main white shell
    bag.box('white', [tx, by + bh / 2, bz], bw, bh, bd)
    // recessed dark window facing +z
    bag.box('dark', [tx, by + bh * 0.54, bz + bd / 2 + 0.01], bw - 0.24, bh * 0.62, 0.05)
    // slim vertical window frame divider
    bag.box('white', [tx, by + bh * 0.54, bz + bd / 2 + 0.03], 0.06, bh * 0.64, 0.04)
    // teal pitched/overhanging roof cap
    bag.box('teal', [tx, by + bh + 0.06, bz + 0.08], bw + 0.22, 0.12, bd + 0.28)
  }
}
