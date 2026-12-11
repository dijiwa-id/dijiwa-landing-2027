// One bento layout shared by the GPU card texture (SpatialEngine.composeBento) and the DOM popup fly-out animation (ProjectBentoModal),
// so every picture flies out of exactly the spot where it sits on the card.
// n tiles → fractions [x, y, w, h] of the card. 1: full · 2: halves · 3: big + 2 stacked · 4: big + wide + 2 squares.
export function bentoRects(n, portrait = false) {
  const L = { 1: [[0, 0, 1, 1]], 2: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]], 3: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]], 4: [[0, 0, 0.5, 1], [0.5, 0, 0.5, 0.5], [0.5, 0.5, 0.25, 0.5], [0.75, 0.5, 0.25, 0.5]] }[Math.min(4, Math.max(1, n))]
  return portrait ? L.map(([x, y, w, h]) => [y, x, h, w]) : L   // portrait cards: transpose so the cover sits on top
}
