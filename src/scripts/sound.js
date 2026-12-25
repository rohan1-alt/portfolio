const button = document.querySelector('.sound')
const gaps = { hover: 70, key: 30, tap: 120 }
const last = {}
let on = true, ctx, out, hiss
try { on = localStorage.sound !== 'off' } catch {}

function wake() {
  if (!ctx) {
    ctx = new AudioContext()
    const limit = new DynamicsCompressorNode(ctx, { threshold: -16, ratio: 8 })
    out = new GainNode(ctx, { gain: .48 })
    out.connect(limit).connect(ctx.destination)
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = hiss.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return ctx.state === 'running' ? Promise.resolve() : ctx.resume()
}

function note({ at = 0, from, to = from, last, loud, type = 'sine' }) {
  const t = ctx.currentTime + .005 + at
  const osc = new OscillatorNode(ctx, { type, frequency: from }), amp = new GainNode(ctx, { gain: 0 })
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + last)
  amp.gain.setValueAtTime(.0001, t)
  amp.gain.exponentialRampToValueAtTime(loud, t + .004)
  amp.gain.exponentialRampToValueAtTime(.0001, t + last)
  osc.connect(amp).connect(out)
  osc.start(t)
  osc.stop(t + last + .02)
}

function air({ at = 0, from, to = from, last, loud, q = 1, soft = false }) {
  const t = ctx.currentTime + .005 + at
  const src = new AudioBufferSourceNode(ctx, { buffer: hiss }), band = new BiquadFilterNode(ctx, { type: 'bandpass', Q: q, frequency: from }), amp = new GainNode(ctx, { gain: 0 })
  band.frequency.setValueAtTime(from, t)
  band.frequency.exponentialRampToValueAtTime(to, t + last)
  amp.gain.setValueAtTime(.0001, t)
  const ramp = soft ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime'
  amp.gain[ramp](loud, t + (soft ? last / 2 : .002))
  amp.gain[ramp](.0001, t + last)
  src.connect(band).connect(amp).connect(out)
  src.start(t, Math.random() * .5)
  src.stop(t + last + .02)
}

function click(pitch, loud, at = 0) {
  const p = pitch * (.98 + Math.random() * .04)
  air({ at, from: 4200 * p, last: .004, loud: .26 * loud, q: 1.1 })
  note({ at, from: 1350 * p, to: 1100 * p, last: .012, loud: .07 * loud })
  air({ at: at + .0025, from: 7000 * p, last: .002, loud: .1 * loud, q: 2 })
}

const sounds = {
  hover: () => note({ from: 2300, to: 2150, last: .025, loud: .045 }),
  press: () => click(1, 1),
  release: () => click(1.18, .55),
  tap() {
    click(1, .5)
    click(1.18, .28, .075)
  },
  key() {
    air({ from: 2400 + Math.random() * 1800, last: .009, loud: .05 + Math.random() * .035, q: 3 })
    note({ from: 700 + Math.random() * 250, to: 600, last: .014, loud: .025 })
  },
  open() {
    note({ from: 587, last: .22, loud: .1, type: 'triangle' })
    note({ at: .06, from: 880, last: .3, loud: .08, type: 'triangle' })
    air({ from: 700, to: 2800, last: .14, loud: .03, soft: true })
  },
  close() {
    note({ from: 880, last: .18, loud: .07, type: 'triangle' })
    note({ at: .05, from: 587, last: .24, loud: .08, type: 'triangle' })
    air({ from: 2800, to: 700, last: .12, loud: .025, soft: true })
  },
  drop() {
    note({ from: 520, to: 240, last: .09, loud: .14 })
    air({ from: 1800, last: .01, loud: .06, q: 1.5 })
  }
}

const allowed = () => navigator.userActivation?.hasBeenActive ?? !!ctx
const visited = document.referrer.startsWith(location.origin)

export function play(name) {
  if (!on || document.hidden || !(allowed() || visited)) return
  const now = performance.now()
  if (now - (last[name] ?? -1e9) < (gaps[name] ?? 20)) return
  last[name] = now
  wake().then(() => performance.now() - now < 250 && sounds[name](), () => {})
}

const target = e => e.target.closest?.('a, button, label, select')
const label = () => {
  button.setAttribute('aria-pressed', on)
  button.classList.toggle('off', !on)
}
label()

let over, held
addEventListener('pointerover', e => {
  const el = target(e)
  if (el === over) return
  over = el
  if (el && e.pointerType === 'mouse') play('hover')
}, { passive: true })
addEventListener('pointerdown', e => {
  const el = target(e)
  held = el && !el.closest('.keys')
  if (el) play(held ? 'press' : 'key')
}, { passive: true, capture: true })
addEventListener('pointerup', () => {
  if (held) play('release')
  held = false
}, { passive: true, capture: true })
addEventListener('pointercancel', () => { held = false }, { passive: true })
addEventListener('click', e => {
  const el = e.isTrusted && !e.detail && target(e)
  if (el && el.matches('a, button')) play(el.closest('.keys') ? 'key' : 'press')
}, true)

button.addEventListener('click', () => {
  on = !on
  try { localStorage.sound = on ? 'on' : 'off' } catch {}
  label()
  play('tap')
})
