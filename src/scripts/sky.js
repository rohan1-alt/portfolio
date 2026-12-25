import { level } from './bayer.js'
import { play } from './sound.js'

const root = document.documentElement, button = document.querySelector('.sky')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const CELL = 2, TILE = CELL * 8, EDGE = 640

function strip(rising) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), rows = EDGE / CELL
  c.width = TILE
  c.height = EDGE
  for (let y = 0; y < rows; y++) for (let x = 0; x < 8; x++) if (level(x, y) < (rising ? y : rows - y) / rows) g.fillRect(x * CELL, y * CELL, CELL, CELL)
  return c.toDataURL()
}
function set(day) {
  root.classList.toggle('daytime', day)
  button.setAttribute('aria-checked', day)
  document.querySelector('meta[name=theme-color]').content = day ? '#e6f0fa' : '#000000'
  dispatchEvent(new Event('skychange'))
}
set(root.classList.contains('daytime'))

button.addEventListener('click', async () => {
  const day = !root.classList.contains('daytime')
  play(day ? 'open' : 'close')
  try { localStorage.sky = day ? 'day' : 'night' } catch {}
  if (calm || !document.startViewTransition) return set(day)
  const photo = document.querySelector(day ? '.hero .day' : '.hero .night')
  if (photo) {
    photo.loading = 'eager'
    await Promise.race([photo.decode().catch(() => {}), new Promise(done => setTimeout(done, 900))])
  }
  const steps = Math.ceil((innerHeight + EDGE) / TILE), far = innerHeight * 3
  root.style.setProperty('--strip', `url(${strip(day)})`)
  root.style.setProperty('--far', `${far}px`)
  root.classList.add('turning')
  const turn = document.startViewTransition(() => set(day))
  turn.finished.finally(() => root.classList.remove('turning'))
  await turn.ready
  const place = y => day ? `0 ${y}px, 0 ${y + EDGE}px` : `0 ${y}px, 0 ${y - far}px`
  const top = -EDGE, bottom = top + steps * TILE
  root.animate({ maskPosition: day ? [place(bottom), place(top)] : [place(top), place(bottom)] }, { duration: 1150, easing: `steps(${steps})`, fill: 'both', pseudoElement: '::view-transition-new(root)' })
})
