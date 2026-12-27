import { useEffect, useRef } from 'react'

// The LoopCasts loop behind the first screen: a thick ribbon tied into an endless figure eight,
// drawn with characters. A warm pulse keeps travelling through it and it leans towards the pointer.
const RAMP = '.:-=+*x%#@'
const LIGHT = [-0.4, 0.66, 0.63]
const { sin, cos, PI } = Math

export default function HeroLoop() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lean = { x: 0, y: 0, tx: 0, ty: 0 }
    let frame = 0
    let last = 0
    let visible = false
    let gone = false

    const draw = (t) => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      const cell = w < 700 ? 6 : 7.5
      const cellH = cell * 1.35
      const cols = Math.ceil(w / cell)
      const rows = Math.ceil(h / cellH)
      const near = new Float32Array(cols * rows).fill(-1e9)
      const light = new Float32Array(cols * rows)
      const heat = new Float32Array(cols * rows)

      // the loop: x = A cos u, y = B sin 2u, and a little depth so the crossing passes over itself
      const A = Math.min(w * 0.43, 640)
      const B = Math.min(h * 0.24, 190)
      const D = 120
      const R = Math.min(h * 0.085, 60)
      const cx = w / 2
      const cy = h * 0.66
      const ay = 0.1 * sin(t * 0.35) + lean.x * 0.14
      const ax = 0.12 + 0.05 * sin(t * 0.27) + lean.y * 0.1
      const [cay, say, cax, sax] = [cos(ay), sin(ay), cos(ax), sin(ax)]
      const U = Math.round(A * 1.5)
      const V = 46

      for (let i = 0; i < U; i += 1) {
        const u = (i / U) * PI * 2
        const px = A * cos(u)
        const py = B * sin(2 * u)
        const pz = D * sin(u)
        let tx = -A * sin(u)
        let ty = 2 * B * cos(2 * u)
        let tz = D * cos(u)
        const tl = Math.hypot(tx, ty, tz)
        tx /= tl
        ty /= tl
        tz /= tl
        // two directions across the ribbon
        let nx = ty
        let ny = -tx
        const nl = Math.hypot(nx, ny) || 1
        nx /= nl
        ny /= nl
        const bx = -tz * ny
        const by = tz * nx
        const bz = tx * ny - ty * nx
        const pulse = Math.max(0, cos(u - t * 0.55)) ** 10
        const ridge = 1 + 0.05 * cos(u * 46)
        for (let j = 0; j < V; j += 1) {
          const v = (j / V) * PI * 2
          const cv = cos(v)
          const sv = sin(v)
          const mx = nx * cv + bx * sv
          const my = ny * cv + by * sv
          const mz = bz * sv
          const r = R * ridge
          const X = px + mx * r
          const Y = py + my * r
          const Z = pz + mz * r
          const x1 = X * cay + Z * say
          const z1 = Z * cay - X * say
          const y1 = Y * cax - z1 * sax
          const z2 = z1 * cax + Y * sax
          const c = Math.floor((cx + x1) / cell)
          const q = Math.floor((cy - y1) / cellH)
          if (c < 0 || c >= cols || q < 0 || q >= rows) continue
          const k = q * cols + c
          if (z2 <= near[k]) continue
          near[k] = z2
          const lx = mx * cay + mz * say
          const lz1 = mz * cay - mx * say
          const ly = my * cax - lz1 * sax
          const lz = lz1 * cax + my * sax
          light[k] = Math.max(0, lx * LIGHT[0] + ly * LIGHT[1] + lz * LIGHT[2])
          heat[k] = pulse
        }
      }

      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      ctx.font = `500 ${cell * 1.55}px "Geist Mono Variable", ui-monospace, monospace`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (let k = 0; k < near.length; k += 1) {
        if (near[k] < -1e8) continue
        const c = k % cols
        const q = (k - c) / cols
        const shade = 1 - 0.86 * light[k]
        const hot = heat[k] > 0.12
        ctx.fillStyle = hot ? `rgba(250,93,25,${Math.min(1, 0.45 + heat[k])})` : `rgba(38,38,38,${0.2 + shade * 0.36})`
        ctx.fillText(RAMP[Math.min(RAMP.length - 1, Math.floor(shade * RAMP.length))], (c + 0.5) * cell, (q + 0.5) * cellH)
      }
    }

    const loop = (now) => {
      if (now - last >= 1000 / 24) {
        last = now
        lean.x += (lean.tx - lean.x) * 0.08
        lean.y += (lean.ty - lean.y) * 0.08
        draw(now / 1000)
      }
      if (visible) frame = requestAnimationFrame(loop)
    }
    const onMove = (e) => {
      lean.tx = (e.clientX / window.innerWidth) * 2 - 1
      lean.ty = (e.clientY / window.innerHeight) * 2 - 1
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      cancelAnimationFrame(frame)
      if (!visible) return
      if (still) draw(1.2)
      else frame = requestAnimationFrame(loop)
    })
    io.observe(canvas)
    const ro = new ResizeObserver(() => visible && draw(last / 1000 || 1.2))
    ro.observe(canvas)
    document.fonts?.ready.then(() => !gone && visible && draw(last / 1000 || 1.2))
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      gone = true
      visible = false
      cancelAnimationFrame(frame)
      io.disconnect()
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  return <canvas ref={ref} className="hero__loop" aria-hidden="true" />
}
