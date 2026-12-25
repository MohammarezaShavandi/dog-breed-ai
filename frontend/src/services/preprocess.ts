// Same steps as the Python backend: antialiased bilinear resize (as in PIL), centre crop, normalise, NCHW.
export interface Spec { resize: number; crop: number; mean: number[]; std: number[] }

function taps(nIn: number, nOut: number) {
  const scale = nIn / nOut, support = Math.max(scale, 1)
  return Array.from({ length: nOut }, (_, i) => {
    const c = (i + 0.5) * scale
    const lo = Math.max(0, Math.floor(c - support + 0.5)), hi = Math.min(nIn, Math.floor(c + support + 0.5))
    const ws: number[] = []
    for (let x = lo; x < hi; x++) ws.push(Math.max(0, 1 - Math.abs((x - c + 0.5) / support)))
    const sum = ws.reduce((a, b) => a + b, 0)
    return { lo, ws: ws.map((v) => v / sum) }
  })
}

const pyRound = (x: number) => (Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x))

export function toInput(rgba: Uint8ClampedArray, w: number, h: number, s: Spec): Float32Array {
  const nw = w <= h ? s.resize : Math.floor((s.resize * w) / h)
  const nh = w <= h ? Math.floor((s.resize * h) / w) : s.resize
  const tx = taps(w, nw), ty = taps(h, nh)
  const mid = new Uint8Array(nw * h * 3)
  for (let y = 0; y < h; y++)
    tx.forEach(({ lo, ws }, x) => {
      for (let c = 0; c < 3; c++) mid[(y * nw + x) * 3 + c] = Math.round(ws.reduce((a, k, i) => a + k * rgba[(y * w + lo + i) * 4 + c], 0))
    })
  const left = pyRound((nw - s.crop) / 2), top = pyRound((nh - s.crop) / 2), n = s.crop
  const out = new Float32Array(3 * n * n)
  for (let y = 0; y < n; y++) {
    const { lo, ws } = ty[top + y]
    for (let x = 0; x < n; x++)
      for (let c = 0; c < 3; c++) {
        const v = Math.round(ws.reduce((a, k, i) => a + k * mid[((lo + i) * nw + left + x) * 3 + c], 0))
        out[c * n * n + y * n + x] = (v / 255 - s.mean[c]) / s.std[c]
      }
  }
  return out
}
