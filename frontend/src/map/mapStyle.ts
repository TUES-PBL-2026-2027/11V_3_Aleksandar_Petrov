import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import { venues } from '../venues'
import { AERIALS } from './aerials'
import { BULGARIA_BORDER_GEOJSON, WORLD_MASK_GEOJSON } from './bulgaria'
import { stadiumFootprintGeoJSON } from './geo'

const ROSE = '#ec8db1'
const footprints = venues.map((venue) => stadiumFootprintGeoJSON(venue))
export const footprintRings = new Map(venues.map((v, i) => [v.spec.id, footprints[i].geometry.coordinates[0]]))

const byZoom = (from: number, start: number, to: number, end: number): ExpressionSpecification =>
  ['interpolate', ['linear'], ['zoom'], from, start, to, end]
export const footprintPaint = (hot: boolean) => ({
  fill: byZoom(14, 0, 16, hot ? 0.26 : 0.09),
  halo: byZoom(14, 0, 16, hot ? 1 : 0.85),
  width: hot ? 5 : 4,
})
const resting = footprintPaint(false)

const ESRI_TILES = ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}']

export const style: StyleSpecification = {
  version: 8,
  sources: {
    'esri-world-imagery': {
      type: 'raster',
      tiles: ESRI_TILES,
      tileSize: 256,
      maxzoom: 19,
      attribution: '© Esri, Maxar, Earthstar Geographics',
    },
    // the country view's own tiles, stretched under the sharp ones so a flight never shows holes
    'esri-base': { type: 'raster', tiles: ESRI_TILES, tileSize: 256, maxzoom: 8 },
    'google-satellite': {
      type: 'raster',
      tiles: [
        'https://mt0.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        'https://mt2.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
        'https://mt3.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
      ],
      tileSize: 256,
      maxzoom: 20,
      attribution: '© Google',
    },
    ...Object.fromEntries(Object.entries(AERIALS).map(([id, coordinates]) => [`aerial-${id}`, { type: 'image' as const, url: `/assets/aerials/${id}.webp`, coordinates }])),
    'world-mask': { type: 'geojson', data: WORLD_MASK_GEOJSON },
    'bulgaria-border': { type: 'geojson', data: BULGARIA_BORDER_GEOJSON },
    'stadium-footprints': { type: 'geojson', data: { type: 'FeatureCollection', features: footprints } },
  },
  layers: [
    { id: 'earth', type: 'background', paint: { 'background-color': '#0d121c' } },
    { id: 'satellite-base', type: 'raster', source: 'esri-base' },
    { id: 'satellite', type: 'raster', source: 'esri-world-imagery', paint: { 'raster-fade-duration': 150 } },
    { id: 'google-satellite', type: 'raster', source: 'google-satellite', layout: { visibility: 'none' }, paint: { 'raster-opacity': 0, 'raster-opacity-transition': { duration: 600 }, 'raster-fade-duration': 150 } },
    ...Object.keys(AERIALS).map((id) => ({ id: `aerial-${id}`, type: 'raster' as const, source: `aerial-${id}`, minzoom: 12, paint: { 'raster-fade-duration': 0 } })),
    { id: 'world-mask', type: 'fill', source: 'world-mask', paint: { 'fill-color': '#120d15', 'fill-opacity': byZoom(7, 0.56, 10.5, 0) } },
    { id: 'bulgaria-glow', type: 'line', source: 'bulgaria-border', paint: { 'line-color': ROSE, 'line-width': 5, 'line-blur': 3, 'line-opacity': byZoom(8, 0.18, 11, 0) } },
    { id: 'bulgaria-border', type: 'line', source: 'bulgaria-border', paint: { 'line-color': ROSE, 'line-width': 1.5, 'line-opacity': byZoom(8, 0.8, 11, 0) } },
    { id: 'footprint-fill', type: 'fill', source: 'stadium-footprints', filter: ['==', ['get', 'id'], ''], paint: { 'fill-color': ROSE, 'fill-opacity': resting.fill } },
    { id: 'footprint-halo', type: 'line', source: 'stadium-footprints', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': ROSE, 'line-width': 26, 'line-blur': 16, 'line-opacity': resting.halo } },
    // dark edge, so the pink holds up on white roofs
    { id: 'footprint-edge', type: 'line', source: 'stadium-footprints', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': '#18131a', 'line-width': 9, 'line-opacity': byZoom(14, 0, 16, 0.7) } },
    { id: 'footprint-line', type: 'line', source: 'stadium-footprints', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': ROSE, 'line-width': resting.width, 'line-opacity': byZoom(14, 0, 16, 1) } },
  ],
}
