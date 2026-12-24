import { useEffect, useMemo } from 'react'
import { HristoBotevVratsaLayers } from './HristoBotevVratsaLayers'
import { buildHouse } from './hristoBotevVratsaMainHouse'
import { mainTexture } from './hristoBotevVratsaMainTex'
import { buildShelters, buildTunnel } from './hristoBotevVratsaMainTunnel'
import { merged } from './hristoBotevVratsaYardKit'
import { useCrest } from './useCrest'

/** the building with its flat roof, the tunnel and the team shelters */
export function HristoBotevVratsaMain() {
  const pieces = useMemo(() => merged((bag) => {
    buildHouse(bag)
    buildTunnel(bag)
    buildShelters(bag)
  }), [])
  const crest = useCrest()
  const sign = useMemo(() => mainTexture(crest), [crest])
  useEffect(() => () => sign.dispose(), [sign])
  return <HristoBotevVratsaLayers pieces={pieces} sign={sign} />
}
