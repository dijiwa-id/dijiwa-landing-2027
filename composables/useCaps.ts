// Capability Gatekeeper (TDD §4.1): WebGPU → WebGL 2.0 → Static semantic DOM.
export type Tier = 'webgpu' | 'webgl2' | 'static'
export interface Caps { tier: Tier; reducedMotion: boolean; isMobile: boolean; reason: string }

let cached: Promise<Caps> | null = null

export async function detectCaps(override?: string | null): Promise<Caps> {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const isMobile = window.matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
  const base = { reducedMotion, isMobile }

  if (override === 'static') return { ...base, tier: 'static', reason: 'forced via ?renderer=static' }

  if (override !== 'webgl' && 'gpu' in navigator) {
    try {
      const adapter = await (navigator as any).gpu.requestAdapter()
      if (adapter) return { ...base, tier: 'webgpu', reason: 'navigator.gpu adapter available' }
    } catch { /* fall through to WebGL2 */ }
  }
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (gl) return { ...base, tier: 'webgl2', reason: override === 'webgl' ? 'forced via ?renderer=webgl' : 'WebGPU unavailable → WebGL 2.0' }
  } catch { /* fall through */ }
  return { ...base, tier: 'static', reason: 'No WebGPU / WebGL2 → static DOM index' }
}

export function useCaps(override?: string | null) {
  return (cached ||= detectCaps(override))
}
export function resetCapsCache() { cached = null }
