// TSL shaders (TDD §4.3) — authored once, compiled to WGSL (WebGPU) or GLSL (WebGL2 fallback).
import * as THREE from 'three/webgpu'
import {
  texture, uv, uniform, float, vec2, vec3, vec4, mix, smoothstep, min, abs, max,
  pass, screenUV, dot, length
} from 'three/tsl'

/** Project card material: hover zoom + sharpen + edge glow, focus fade & filter dim, all driven by uniforms. */
export function createCardMaterial(initialTexture, accent = '#E10613') {
  const uHover = uniform(0)     // 0 → 1 on raycast hit (TDD §4.2)
  const uFade = uniform(1)      // card-to-page morph: other cards fade out
  const uDim = uniform(0)       // category filter: 1 = dimmed
  const uReveal = uniform(0)    // texture streamed-in indicator (0 placeholder → 1 loaded)
  const uAccent = uniform(new THREE.Color(accent))
  const uAspect = uniform(1.5)   // width / height, set per card → true rounded corners

  const texNode = texture(initialTexture)
  const centered = uv().sub(0.5).mul(mix(float(1.0), float(0.92), uHover)).add(0.5) // zoom-in on hover
  const base = texNode.sample(centered)
  // "Sharpness" lift: contrast + brightness around mid-grey, scaled by hover
  const lifted = base.rgb.sub(0.5).mul(mix(float(1.0), float(1.12), uHover)).add(0.5).mul(mix(float(1.0), float(1.08), uHover))
  // Edge glow in the accent colour on hover
  const d = abs(uv().sub(0.5)).mul(2.0)
  // rounded-rect SDF (radius ≈ 1rem on the home grid)
  const half = vec2(uAspect.mul(0.5), float(0.5)), pq = abs(uv().sub(0.5).mul(vec2(uAspect, float(1.0)))).sub(half).add(0.06)
  const sdf = length(max(pq, vec2(0.0))).add(min(max(pq.x, pq.y), 0.0)).sub(0.06)
  const aa = float(0.004)
  const inside = smoothstep(aa, aa.negate(), sdf)
  const edge = smoothstep(float(-0.012), float(0.0), sdf).mul(uHover).mul(0.85)
  const graded = mix(lifted, vec3(0.07), uDim.mul(0.82)) // filter dim → toward obsidian
  const rgb = mix(graded, uAccent, edge)
  const alpha = uFade.mul(mix(float(1.0), float(0.28), uDim)).mul(inside)

  const material = new THREE.MeshBasicNodeMaterial()
  material.colorNode = vec4(rgb, alpha)
  material.transparent = true
  material.depthWrite = false
  return { material, texNode, uniforms: { uHover, uFade, uDim, uReveal, uAccent, uAspect } }
}

/**
 * Velocity-based optical distortion pass (TDD §4.3): barrel distortion + chromatic RGB shift
 * that scale with camera velocity. Returns the pipeline + its uniforms.
 */
export function createPostPipeline(renderer, scene, camera) {
  const uVelocity = uniform(0)  // 0..1, smoothed camera speed
  const uStrength = uniform(1)  // quality scaler (mobile / low-FPS / reduced motion → 0)

  const scenePass = pass(scene, camera)
  const color = scenePass.getTextureNode('output')

  const c = screenUV.sub(0.5)
  const r2 = dot(c, c)
  const k = uVelocity.mul(uStrength)
  const warped = c.mul(float(1.0).add(r2.mul(k).mul(0.85))).add(0.5)                // barrel (lens curvature)
  const shift = c.mul(k).mul(r2.add(0.12)).mul(0.035)                               // radial chroma offset
  const r = color.sample(warped.add(shift)).r
  const g = color.sample(warped).g
  const b = color.sample(warped.sub(shift)).b
  const vignette = float(1.0).sub(smoothstep(0.35, 0.95, length(c)).mul(0.28))     // soft lab vignette

  const pipeline = new THREE.RenderPipeline(renderer)
  pipeline.outputNode = vec4(vec3(r, g, b).mul(vignette), 1.0)
  return { pipeline, uniforms: { uVelocity, uStrength } }
}
