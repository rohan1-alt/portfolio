import { level } from './bayer.js'

const cell = Math.max(1, Math.round(1.5 * devicePixelRatio)) / devicePixelRatio
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

function dither(shot) {
  const img = shot.querySelector('img'), canvas = document.createElement('canvas'), g = canvas.getContext('2d')
  let w, h, dots, frame, shown = 0, goal = 0, queued = false, lens = null

  function prepare() {
    const nw = Math.round(shot.clientWidth / cell), nh = Math.round(shot.clientHeight / cell)
    if (!nw || !nh || nw === w && nh === h) return
    w = canvas.width = nw
    h = canvas.height = nh
    g.drawImage(img, 0, 0, w, h)
    const src = g.getImageData(0, 0, w, h).data
    const off = document.documentElement.classList.contains('daytime') ? 0xfffdf8f3 : 0xff0c0a0a
    dots = new Uint32Array(w * h)
    for (let i = 0; i < dots.length; i++) {
      const r = src[i * 4], gr = src[i * 4 + 1], b = src[i * 4 + 2], light = (r * .3 + gr * .59 + b * .11) / 255
      const lift = Math.min(240 / Math.max(r, gr, b, 1), 2.4)
      dots[i] = light * .86 + .04 > level(i % w, i / w | 0) ? 0xff000000 | b * lift << 16 | gr * lift << 8 | r * lift : off
    }
    frame = new ImageData(w, h)
    paint()
  }
  function paint() {
    const out = new Uint32Array(frame.data.buffer)
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let clear = shown
      if (lens) clear = Math.min(clear, Math.hypot(x - lens[0], y - lens[1]) / 46 - .5)
      out[i] = level(x + 3, y + 5) < clear ? 0 : dots[i]
    }
    g.putImageData(frame, 0, 0)
  }
  function step() {
    queued = false
    shown = calm ? goal : goal > shown ? Math.min(goal, shown + .028) : Math.max(goal, shown - .08)
    paint()
    if (shown !== goal) queue()
  }
  function queue() {
    if (queued || !frame) return
    queued = true
    requestAnimationFrame(step)
  }

  prepare()
  shot.append(canvas)
  new ResizeObserver(prepare).observe(shot)
  addEventListener('skychange', () => { w = 0; prepare() })
  shot.show = on => { goal = on ? 1 : 0; queue() }
  if (shot.dataset.dither === 'manual') return shot.show(shot.classList.contains('on'))
  new IntersectionObserver(([e], me) => { if (e.isIntersecting) { shot.show(true); me.disconnect() } }, { threshold: .45 }).observe(shot)
  shot.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return
    const r = shot.getBoundingClientRect()
    lens = [(e.clientX - r.x) / r.width * w, (e.clientY - r.y) / r.height * h]
    queue()
  })
  shot.addEventListener('pointerleave', () => { lens = null; queue() })
}

document.querySelectorAll('[data-dither]').forEach(shot => {
  const img = shot.querySelector('img')
  img.complete && img.naturalWidth ? dither(shot) : img.addEventListener('load', () => dither(shot), { once: true })
})
