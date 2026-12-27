import { useEffect, useRef } from 'react'

// Large, quiet backgrounds made of characters: hills behind headings, plumes beside the closing
// call, and the lit hall inside the orange band. A field is a function that says how dense the
// characters are at a point; the canvas does the rest.

const RAMP = '··::-=+*x%#'
const { abs, sin, cos, max, min, exp } = Math

// x and y run from -1 to 1 over the canvas, t is in seconds. Each returns 0 (empty) to 1 (dense).
const FIELDS = {
  hills(x, y, t) {
    let d = 0
    for (let k = 0; k < 5; k += 1) {
      const crest = 0.25 + k * 0.17 + 0.2 * sin(x * (2.1 + k * 0.5) + k * 1.9 + t * 0.12) + 0.08 * sin(x * 7 - k + t * 0.2)
      const under = y - crest
      if (under > 0) d = max(d, (0.75 - k * 0.06) * exp(-under * 9))
    }
    const clear = min(1, (x * x) / 0.32 + max(0, y - 0.1) * 0.9)
    return d * clear
  },
  plumes(x, y, t) {
    const side = abs(x)
    const rise = (1 - y) / 2 // 0 at the bottom, 1 at the top
    const middle = 0.8 + 0.06 * sin(y * 3 + t * 0.5 + (x > 0 ? 2 : 0))
    const width = 0.2 * (1 - rise * 0.82) + 0.02 * sin(y * 11 - t * 1.6)
    const inside = 1 - abs(side - middle) / width
    if (inside <= 0) return 0
    const flicker = 0.72 + 0.28 * sin(y * 17 + side * 26 - t * 2.2) * sin(side * 38 + t)
    return min(1, inside * 1.5) * flicker * (1 - rise * 0.75)
  },
  hall(x, y, t) {
    // a corridor in perspective: how far a point is follows from how close it is to the middle
    const wall = abs(x) / 1
    const flat = abs(y + 0.06) / 0.94
    const far = max(wall, flat)
    if (far < 0.36) return 0
    const depth = 1 / far
    const fog = min(1, (far - 0.36) * 2.4)
    if (wall > flat) {
      const column = (depth * 5.2) % 1
      const height = (y + 0.06) / wall
      const lit = 0.55 + 0.45 * sin(t * 0.9 + Math.floor(depth * 5.2) * 1.7 + (x > 0 ? Math.PI : 0))
      if (column < 0.52) return fog * (0.35 + 0.6 * lit) * (abs(height) > 0.86 ? 1 : 0.85)
      return fog * 0.12
    }
    const across = abs(x / flat)
    const tile = (Math.floor(depth * 9) + Math.floor(across * 5)) % 2
    return fog * (y > 0 ? 0.24 + 0.34 * tile : 0.1 + 0.16 * tile)
  },
}

const COLOURS = {
  hills: (d) => `rgba(38,38,38,${0.07 + d * 0.2})`,
  plumes: (d) => `rgba(250,93,25,${0.2 + d * 0.7})`,
  hall: (d) => `rgba(255,255,255,${0.16 + d * 0.72})`,
}

export default function GlyphField({ kind, cell = 7, fps = 10, still: frozen = false, className = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const still = frozen || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const field = FIELDS[kind]
    const colour = COLOURS[kind]
    let frame = 0
    let last = 0
    let visible = false
    let gone = false

    const draw = (t) => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const dpr = min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.font = `500 ${cell * 1.5}px "Geist Mono Variable", ui-monospace, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const cellH = cell * 1.35
      for (let y = cellH / 2; y < h; y += cellH) {
        for (let x = cell / 2; x < w; x += cell) {
          const d = field((x / w) * 2 - 1, (y / h) * 2 - 1, t)
          if (d < 0.06) continue
          ctx.fillStyle = colour(d)
          ctx.fillText(RAMP[min(RAMP.length - 1, Math.floor(d * RAMP.length))], x, y)
        }
      }
    }
    const loop = (now) => {
      if (now - last >= 1000 / fps) {
        last = now
        draw(now / 1000)
      }
      if (visible) frame = requestAnimationFrame(loop)
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (!visible) return
      if (still) draw(2)
      else frame = requestAnimationFrame(loop)
    })
    io.observe(canvas)
    const ro = new ResizeObserver(() => visible && draw(last / 1000 || 2))
    ro.observe(canvas)
    document.fonts?.ready.then(() => !gone && visible && draw(last / 1000 || 2))
    return () => {
      gone = true
      visible = false
      cancelAnimationFrame(frame)
      io.disconnect()
      ro.disconnect()
    }
  }, [kind, cell, fps, frozen])

  return <canvas ref={ref} className={`glyph-field glyph-field--${kind} ${className}`} aria-hidden="true" />
}
