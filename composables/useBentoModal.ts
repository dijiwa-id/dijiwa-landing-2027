// Shared state for the /labs gallery popup (bento of a project's images). `origin` is the on-screen rect the popup grows from / shrinks back to.
export interface BentoOrigin { x: number; y: number; w: number; h: number }
export function useBentoModal() {
  const slug = useState<string | null>('bento-slug', () => null)
  const origin = useState<BentoOrigin | null>('bento-origin', () => null)
  /** from: the clicked element, or a viewport point (canvas picks), or nothing (keyboard → grows from the centre). */
  function open(s: string, from?: Element | { x: number; y: number; w?: number; h?: number } | null) {
    let o: BentoOrigin | null = null
    if (from && 'getBoundingClientRect' in from) { const r = from.getBoundingClientRect(); o = { x: r.x, y: r.y, w: r.width, h: r.height } }
    else if (from && typeof (from as any).w === 'number') o = { x: (from as any).x, y: (from as any).y, w: (from as any).w, h: (from as any).h }
    else if (from && typeof (from as any).x === 'number') o = { x: (from as any).x - 90, y: (from as any).y - 52, w: 180, h: 104 }
    origin.value = o; slug.value = s
  }
  function close() { slug.value = null }
  return { slug, origin, open, close }
}
