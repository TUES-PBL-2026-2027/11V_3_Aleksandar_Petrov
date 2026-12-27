import { describe, expect, it } from 'vitest'
import { balgarskaArmia } from '../demo/balgarskaArmia'
import { dunav } from '../demo/dunav'
import { georgiAsparuhov } from '../demo/georgiAsparuhov'
import { hristoBotev } from '../demo/hristoBotev'
import { huvepharmaArena } from '../demo/huvepharmaArena'
import { lauta } from '../demo/lauta'
import { spartakVarna } from '../demo/spartakVarna'
import { ticha } from '../demo/ticha'
import { vasilLevski } from '../demo/vasilLevski'
import { buildStadium } from '../stadium/build'
import { buildStandMap } from './blockMap'

const stadiums = [balgarskaArmia, georgiAsparuhov, vasilLevski, hristoBotev, huvepharmaArena, lauta, ticha, spartakVarna, dunav].map(buildStadium)

describe('stand block map', () => {
  it('includes every block of every stand across all stadiums with valid grid bounds', () => {
    for (const stadium of stadiums) {
      for (const stand of stadium.stands) {
        const map = buildStandMap(stadium, stand.id)
        expect(map.cells.map((c) => c.block.id).sort()).toEqual([...stand.blockIds].sort())
        for (const cell of map.cells) {
          expect(cell.colStart).toBeGreaterThanOrEqual(1)
          expect(cell.colEnd).toBeGreaterThan(cell.colStart)
          expect(cell.colEnd).toBeLessThanOrEqual(map.tracks.length + 1)
          expect(cell.rowStart).toBeGreaterThanOrEqual(1)
          expect(cell.rowEnd).toBeGreaterThan(cell.rowStart)
          expect(cell.rowEnd).toBeLessThanOrEqual(map.rows + 1)
          // and none lies on top of another
          expect(map.cells.filter((o) => o !== cell && o.colStart < cell.colEnd && cell.colStart < o.colEnd && o.rowStart < cell.rowEnd && cell.rowStart < o.rowEnd).map((o) => o.block.id)).toEqual([])
        }
      }
    }
  })

  it('places Vasil Levski Sector A flanks full-height and aligns upper/lower rows', () => {
    const map = buildStandMap(stadiums[2], 'GUESTS')
    expect(map.rows).toBe(2)
    const cell = (id: string) => map.cells.find((c) => c.block.id === id)!
    expect([cell('A-15').rowStart, cell('A-15').rowEnd]).toEqual([1, 3])
    expect([cell('A-10').rowStart, cell('A-10').rowEnd]).toEqual([1, 3])
    expect(cell('A-15').colStart).toBe(1)
    expect(cell('A-10').colEnd).toBe(map.tracks.length + 1)
    expect(cell('A-8').rowStart).toBe(1)
    expect(cell('A-14').rowStart).toBe(2)
    expect(cell('A-8').colStart).toBe(cell('A-14').colStart)
    expect(cell('A-8').colEnd).toBe(cell('A-14').colEnd)
    expect(cell('A-9').colStart).toBe(cell('A-11').colStart)
    expect(cell('A-9').colEnd).toBe(cell('A-11').colEnd)
    const vipMap = buildStandMap(stadiums[2], 'A')
    expect(vipMap.rows).toBe(1)
    const vip = vipMap.cells.find((c) => c.block.id === 'VIP-2')!
    expect(vip.rowStart).toBe(1)
    expect(vip.colStart).toBeGreaterThan(1)
    expect(vip.colEnd).toBeLessThan(vipMap.tracks.length + 1)
  })

  it('places both lower and upper rows in Gerena Sector A and Balgarska Armia Sector A', () => {
    const gerenaA = buildStandMap(stadiums[1], 'A')
    expect(gerenaA.rows).toBe(2)
    const gUpper = gerenaA.cells.filter((c) => c.rowStart === 1).sort((a, b) => a.colStart - b.colStart)
    const gLower = gerenaA.cells.filter((c) => c.rowStart === 2).sort((a, b) => a.colStart - b.colStart)
    expect(gUpper.map((c) => c.block.label)).toEqual(['101', '102', '103', '104', '105', '106', '107', '108', '109'])
    expect(gLower.map((c) => c.block.label)).toEqual(['7', '5', '3', '1', '1914', '2', '4', '6', '8'])

    const armiaA = buildStandMap(stadiums[0], 'A')
    expect(armiaA.rows).toBe(2)
    const aUpper = armiaA.cells.filter((c) => c.rowStart === 1).sort((a, b) => a.colStart - b.colStart)
    const aLower = armiaA.cells.filter((c) => c.rowStart === 2).sort((a, b) => a.colStart - b.colStart)
    expect(aUpper.map((c) => c.block.label)).toEqual(['7', '8', '9', '10', '11', '12'])
    expect(aLower.map((c) => c.block.label)).toEqual(['1', '2', '3', '4', '5', '6'])
  })

  it('keeps single-tier stands in one row left-to-right', () => {
    const vlB = buildStandMap(stadiums[2], 'B')
    expect(vlB.rows).toBe(1)
    expect(vlB.cells.sort((a, b) => a.colStart - b.colStart).map((c) => c.block.label)).toEqual(['26', '24', '22', '20', '18', '17'])
    const vlG = buildStandMap(stadiums[2], 'G')
    expect(vlG.rows).toBe(1)
    expect(vlG.cells.sort((a, b) => a.colStart - b.colStart).map((c) => c.block.label)).toEqual(['44', '42', '40', '38', '36', '35'])
    const vlV = buildStandMap(stadiums[2], 'V')
    expect(vlV.rows).toBe(1)
    expect(vlV.cells.sort((a, b) => a.colStart - b.colStart).map((c) => c.block.label)).toEqual(['32', '31', '30', '29'])
  })
})
