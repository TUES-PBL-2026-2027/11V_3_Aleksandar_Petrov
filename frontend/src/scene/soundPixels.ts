import { ShaderChunk } from 'three'

/*
 * On the edge of a sliver of wall the light can come out as no number at all. Alone it is one pixel nobody sees, but the bloom
 * spreads it over the whole picture, which then turns black. Such a pixel falls back to the plain colour of its material.
 */
ShaderChunk.opaque_fragment = /* glsl */ `
if (any(isnan(outgoingLight)) || any(isinf(outgoingLight))) outgoingLight = diffuse * 0.3;
${ShaderChunk.opaque_fragment}`
