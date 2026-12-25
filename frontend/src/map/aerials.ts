type Corner = [lng: number, lat: number]

// our own model in daylight, drawn over satellite photos taken before the stadium was finished.
// baked by shots/topview.mjs and shots/aerial.py, corners run clockwise from the north-west
export const AERIALS: Record<string, [Corner, Corner, Corner, Corner]> = {
  'balgarska-armia': [[23.33848, 42.6852372], [23.3409932, 42.6852372], [23.3409932, 42.6832556], [23.33848, 42.6832556]],
  'hristo-bonev': [[24.770451, 42.1347528], [24.772684, 42.1347528], [24.772684, 42.1329974], [24.770451, 42.1329974]],
}
