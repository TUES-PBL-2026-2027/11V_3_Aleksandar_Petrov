import { roadGeometry } from './worldRoadShapes'
import { useSurfaces, type Surface } from './worldSurface'
import type { World } from './worldData'

const SURFACES = {
  // gravel with a soft, ragged edge
  paths: {
    name: 'path', color: '#a39579', grain: 'gravel', soft: true, scan: true,
    paint: 'diffuseColor.a = 1.0 - smoothstep(-0.55, 0.05, abs(vRoad.x) - vRoad.z + (roadNoise(vGrainPos.xz * 0.35) - 0.5) * 0.2);',
  },
  pavement: {
    name: 'pavement', color: '#a8a399', grain: 'concrete',
    paint: /* glsl */ `
      vec2 slab = abs(fract(vGrainPos.xz / 1.2) - 0.5);
      vec2 wide = fwidth(vGrainPos.xz / 1.2);
      float joint = max(smoothstep(0.48 - wide.x, 0.5, slab.x), smoothstep(0.48 - wide.y, 0.5, slab.y));
      diffuseColor.rgb *= 1.0 - 0.28 * joint * clamp(0.08 / max(wide.x, wide.y), 0.0, 1.0);`,
  },
  kerb: { name: 'kerb', color: '#c2beb3', grain: 'concrete' },
  // worn: old patches and tar that ran off, from where it lies in the world so crossing roads agree
  asphalt: {
    name: 'asphalt', color: '#5e5f65', grain: 'asphalt',
    paint: /* glsl */ `
      float worn = roadNoise(vGrainPos.xz * 0.07) * 0.65 + roadNoise(vGrainPos.xz * 0.45) * 0.35;
      diffuseColor.rgb *= 0.78 + 0.44 * worn;
      diffuseColor.rgb *= 1.0 - 0.16 * smoothstep(0.62, 0.66, roadNoise(vGrainPos.xz * vec2(0.19, 0.23) + 9.0));`,
  },
  // ballast, a sleeper every 65 cm and two rails 1.44 m apart
  rails: {
    name: 'rail', color: '#7b7167', grain: 'gravel', scan: true,
    paint: /* glsl */ `
      float across = fwidth(vRoad.x) + 1e-4, along = fwidth(vRoad.y) + 1e-4;
      float sleeper = stripe(vRoad.x, 1.3, across) * dashes(vRoad.y, 0.26, 0.65, along);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.055, 0.04, 0.032), sleeper);
      float steel = stripe(abs(vRoad.x) - 0.75, 0.05, across);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.38, 0.37), steel);
      diffuseColor.a = 1.0 - smoothstep(-0.5, 0.0, abs(vRoad.x) - vRoad.z + (roadNoise(vGrainPos.xz * 1.3) - 0.5) * 0.5);`,
    soft: true,
  },
  lines: {
    name: 'road-line', color: '#cdcdc6', grain: 'plaster', soft: true,
    // vRoad.z is 1 for a dashed line: 3 m of paint, 6 m without
    paint: /* glsl */ `
      float across = fwidth(vRoad.x) + 1e-4, along = fwidth(vRoad.y) + 1e-4;
      float ink = stripe(vRoad.x, vRoad.z > 0.5 ? 0.08 : 0.075, across);
      if (vRoad.z > 0.5) ink *= dashes(vRoad.y, 3.0, 9.0, along);
      diffuseColor.a = ink * (0.72 + 0.28 * roadNoise(vGrainPos.xz * 1.7)) * (1.0 - smoothstep(0.5, 1.6, across));`,
  },
} satisfies Record<string, Surface>

const KEYS = Object.keys(SURFACES) as (keyof typeof SURFACES)[]
const DECK: Surface = { name: 'bridge', color: '#9d998f', grain: 'concrete' }
const LIST: Surface[] = [...KEYS.map((key) => SURFACES[key]), DECK]

export function WorldRoads({ world }: { world: World }) {
  const materials = useSurfaces(world, LIST, 1)
  const geometry = roadGeometry(world)
  const { concrete, railing } = geometry.bridges
  return <>
    {KEYS.map((key, i) => <mesh key={key} geometry={geometry[key]} material={materials[i]} renderOrder={i - 8} raycast={() => {}} />)}
    {concrete && <mesh geometry={concrete} material={materials[KEYS.length]} raycast={() => {}} />}
    {railing && <mesh geometry={railing} raycast={() => {}}><meshLambertMaterial color="#6d737b" /></mesh>}
  </>
}
