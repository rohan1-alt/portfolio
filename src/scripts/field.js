import { gsap } from 'gsap'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const vertex = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const fragment = `
precision highp float;
uniform vec2 r;
uniform float t, s, sides, fade;
uniform vec3 a[3], b[3];
float b2(vec2 p) { p = floor(p); return fract(p.x / 2. + p.y * p.y * .75); }
float b4(vec2 p) { return b2(.5 * p) * .25 + b2(p); }
float b8(vec2 p) { return b4(.5 * p) * .25 + b2(p); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, r.y - gl_FragCoord.y), q = p / r, w = q * vec2(r.x / r.y, 1.) * 9.;
  float l = b8(p) + .0078, u = q.x - .5, v = q.y, g;
  if (fade > .5 && l > min(1., 2.1 * (1. - v))) { gl_FragColor = vec4(0.); return; }
  if (sides > .5) g = pow(max(0., (abs(u) * 2. - .42) / .58), 1.6) * sin(3.1416 * min(1., v * 1.05)) * .8;
  else if (r.y > r.x) g = max(0., 1. - length(vec2(u / .7, (v - .5) / (v < .5 ? .3 : .27))));
  else g = max(0., 1. - length(vec2(u / .52, (v - .74) / .5)));
  g *= 2. * (1. + .3 * sin(w.y * 1.1 - s * .2) * sin(w.x * .7 + s * .17) + .18 * cos(w.y * 1.9 + s * .15) * sin(w.x * 1.6 - s * .26));
  float k = g < 1. ? step(l, g) : 1. + step(l, g - 1.);
  bool on = l < t * 1.6 - (1. - v) * .6;
  vec3 c0 = on ? b[0] : a[0], c1 = on ? b[1] : a[1], c2 = on ? b[2] : a[2];
  gl_FragColor = vec4(k < .5 ? c0 : k < 1.5 ? c1 : c2, 1.);
}`

export function field(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false })
  const { shape, fade, start } = canvas.dataset, data = JSON.parse(canvas.dataset.colors)
  let palette, a = +start || 0, b = a, from, t = 1, seen = false, last = 0
  const state = { t: 0 }

  function recolor() {
    const day = document.documentElement.classList.contains('daytime'), page = rgb(day ? '#e6f0fa' : '#000000')
    palette = [[page, page, page], ...data.map(([base, glow]) => {
      const low = day ? mix(rgb('#f3f8fd'), rgb(glow), .2) : rgb(base), high = day ? mix(rgb(glow), [1, 1, 1], .18) : rgb(glow)
      return [low, mix(low, high, .36), mix(low, high, .86)]
    })]
    from = palette[a]
    if (seen || calm) paint(performance.now())
  }
  const api = canvas.field = {
    set(one, two, amount) {
      a = one
      b = two
      from = palette[a]
      t = amount
    },
    flood(next) {
      if (next === b) return
      from = from.map((c, i) => mix(c, palette[b][i], t))
      a = b = next
      t = calm ? 1 : 0
      gsap.killTweensOf(state)
      if (calm) paint(0)
      else gsap.fromTo(state, { t: 0 }, { t: 1, duration: 1.2, ease: 'power1.inOut', onUpdate: () => { t = state.t } })
    }
  }
  if (!gl) {
    palette = []
    api.set = api.flood = () => {}
    return api
  }

  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'p')
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const at = Object.fromEntries(['r', 't', 's', 'sides', 'fade', 'a', 'b'].map(name => [name, gl.getUniformLocation(program, name)]))
  gl.uniform1f(at.sides, +(shape === 'sides'))
  gl.uniform1f(at.fade, +!!fade)

  function size() {
    const scale = devicePixelRatio / Math.max(1, Math.round(1.5 * devicePixelRatio))
    canvas.width = Math.ceil(canvas.clientWidth * scale)
    canvas.height = Math.ceil(canvas.clientHeight * scale)
    gl.viewport(0, 0, canvas.width, canvas.height)
    paint(performance.now())
  }
  function paint(now) {
    gl.uniform2f(at.r, canvas.width, canvas.height)
    gl.uniform1f(at.t, t)
    gl.uniform1f(at.s, now / 1000)
    gl.uniform3fv(at.a, from.flat())
    gl.uniform3fv(at.b, palette[b].flat())
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  recolor()
  size()
  addEventListener('skychange', recolor)
  new ResizeObserver(size).observe(canvas)
  new IntersectionObserver(([e]) => { seen = e.isIntersecting }).observe(canvas)
  if (!calm) gsap.ticker.add(time => {
    if (!seen || time - last < .03) return
    last = time
    paint(performance.now())
  })
  return api
}

document.querySelectorAll('canvas.field').forEach(canvas => canvas.field || field(canvas))
