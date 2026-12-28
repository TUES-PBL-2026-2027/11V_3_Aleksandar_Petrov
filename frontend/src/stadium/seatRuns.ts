/** `[row, first number, last number]` */
export type SeatRun = [row: number, from: number, to: number]

/** the seats of one block as the catalog lists them: in order, and a row with a gap has several runs */
export function seatRuns(seats: readonly { row: number; number: number }[]): SeatRun[] {
  const runs: SeatRun[] = []
  for (const { row, number } of [...seats].sort((a, b) => a.row - b.row || a.number - b.number)) {
    const last = runs[runs.length - 1]
    if (last?.[0] === row && last[2] + 1 === number) last[2] = number
    else runs.push([row, number, number])
  }
  return runs
}
