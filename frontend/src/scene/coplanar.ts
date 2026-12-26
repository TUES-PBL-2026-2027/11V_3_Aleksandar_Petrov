import { ShaderChunk } from 'three'

/*
 * Faces modelled in the same plane (a window in its wall, a fence on a slab) would flicker, because rounding picks a different one
 * at every pixel. Every built-in material pulls its points a hair towards the camera along the line of sight, which moves nothing
 * on screen, and how far depends on its colour: the darker or stronger one stays in front, always the same one.
 * three's own helper shaders and the shadow maps have no colour and are left alone.
 */
ShaderChunk.color_pars_vertex += '\n#define PLANE_ORDER\nuniform vec3 diffuse;\n'
ShaderChunk.project_vertex += /* glsl */ `
#ifdef PLANE_ORDER
if (!isOrthographic) {
  vec3 planeTone = diffuse;
  #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA) || defined(USE_INSTANCING_COLOR) || defined(USE_BATCHING_COLOR)
    planeTone *= vColor.rgb;
  #endif
  planeTone = sqrt(clamp(planeTone, 0.0, 1.0));
  float planeHigh = max(planeTone.r, max(planeTone.g, planeTone.b));
  float planeOrder = 0.5 * (planeHigh - min(planeTone.r, min(planeTone.g, planeTone.b))) + 0.4 * (1.0 - planeHigh)
    + 0.2 * fract(dot(planeTone, vec3(17.3, 29.7, 41.1)));
  // a picture with its own colours is printed on whatever it lies against
  #if defined(USE_MAP) && !defined(USE_COLOR) && !defined(USE_COLOR_ALPHA)
    planeOrder += min(diffuse.r, min(diffuse.g, diffuse.b)) > 0.999 ? 1.0 : 0.15;
  #endif
  // of the distance: 2 cm at 200 m between white and black
  gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 1e-4 * planeOrder), 1.0);
}
#endif
`
