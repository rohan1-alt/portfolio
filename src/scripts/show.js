import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { field } from './field.js'
import { level } from './bayer.js'
import { play as sound } from './sound.js'

gsap.registerPlugin(ScrollTrigger, SplitText)
const HOLD = .72
const clamp = gsap.utils.clamp(0, 1)

const pieces = {
  organis(el) {
    const rows = [...el.querySelectorAll('li')], total = el.querySelector('[data-total]')
    return k => {
      const n = Math.floor(k * 10)
      rows.forEach((row, i) => row.classList.toggle('on', i < n))
      total.textContent = rows.slice(0, n).reduce((sum, row) => sum + +row.dataset.n, 0)
    }
  },
  'git-rewind'(el) {
    const rows = [...el.querySelectorAll('li')], undone = el.querySelector('[data-undone]'), say = el.querySelector('[data-say]')
    return k => {
      const n = k < .62 ? Math.min(4, Math.floor(k / .5 * 4)) : Math.max(0, 4 - Math.ceil((k - .62) / .25 * 4))
      rows.forEach((row, i) => row.classList.toggle('gone', i < n))
      undone.textContent = n
      say.textContent = k >= .62 && !n ? 'and it’s all back' : k >= .62 ? 'redoing' : 'undone'
    }
  },
  potholerisk(el) {
    const dots = [...el.querySelectorAll('.grid i')], caught = el.querySelector('[data-caught]')
    const order = dots.map((_, i) => dots[i * 61 % 100])
    return k => {
      const n = Math.floor(clamp(k * 1.2) * 100)
      order.forEach((dot, i) => dot.classList.toggle('on', i < n))
      caught.textContent = order.slice(0, n).filter(dot => !dot.classList.contains('miss')).length
    }
  },
  foodlinkai(el) {
    const clock = el.querySelector('[data-clock]'), meals = el.querySelector('[data-meals]')
    return k => {
      const m = Math.floor(clamp(k * 1.15) * 65) * 5
      clock.textContent = `${1 + Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
      meals.textContent = Math.round(30 * (1 - clamp(k * 1.15)))
    }
  },
  'smart-home'(el) {
    const keys = [...el.querySelectorAll('[data-key]')], door = el.querySelector('[data-door]'), pin = el.querySelector('[data-pin]')
    return k => {
      const n = Math.min(6, Math.floor(k * 8)), open = n > 5
      keys.forEach(key => key.classList.toggle('on', !open && n > 0 && key.dataset.key === '2028#'[n - 1]))
      pin.textContent = open ? 'Come in.' : '•'.repeat(Math.min(n, 4)) || 'PIN'
      door.textContent = open ? 'Open' : 'Locked'
      el.classList.toggle('open', open)
    }
  },
  heritage(el) {
    const museum = el.querySelector('[data-museum]'), city = el.querySelector('[data-city]')
    const all = [['Indian Museum', 'Kolkata'], ['Victoria Memorial', 'Kolkata'], ['National Museum', 'Delhi'], ['CSMVS', 'Mumbai'], ['Government Museum', 'Chennai'], ['Salar Jung', 'Hyderabad']]
    return k => {
      [museum.textContent, city.textContent] = all[Math.min(5, Math.floor(k * 7.5))]
      el.classList.toggle('torn', k > .84)
    }
  }
}

function melter(canvas) {
  const g = canvas.getContext('2d')
  let holes = [], dpr = 1
  const size = () => {
    dpr = Math.min(2, devicePixelRatio)
    canvas.width = canvas.offsetWidth * dpr
    canvas.height = canvas.offsetHeight * dpr
    holes = []
  }
  new ResizeObserver(size).observe(canvas)
  const hole = n => holes[n] ??= (() => {
    const tile = document.createElement('canvas'), cell = Math.max(1, Math.round(1.5 * dpr))
    tile.width = tile.height = 8 * cell
    const t = tile.getContext('2d')
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (level(x, y) < n / 64) t.fillRect(x * cell, y * cell, cell, cell)
    return g.createPattern(tile, 'repeat')
  })()
  return (img, t) => {
    canvas.style.visibility = t > 0 && t < 1 ? 'visible' : 'hidden'
    if (t <= 0 || t >= 1 || !img.naturalWidth) return
    const { width: w, height: h } = canvas, band = Math.max(1, Math.round(1.5 * dpr)) * 16
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, w, h)
    g.drawImage(img, 0, 0, w, Math.max(h, w * img.naturalHeight / img.naturalWidth))
    g.globalCompositeOperation = 'destination-out'
    for (let y = 0; y < h; y += band) {
      const n = Math.round(clamp(t * 1.6 - (1 - y / h) * .6) * 64)
      if (!n) continue
      g.fillStyle = hole(n)
      g.fillRect(0, y, w, band)
    }
  }
}

const show = document.querySelector('.show')
if (show && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  show.classList.add('live')
  const pin = show.querySelector('.pin'), glow = show.querySelector('.field').field ?? field(show.querySelector('.field')), melt = melter(show.querySelector('.melt'))
  const tabs = [...show.querySelectorAll('.tabs button')]
  const state = { p: 0, enter: 0 }

  document.fonts.ready.then(() => {
    const scenes = [...show.querySelectorAll('.pin li')].filter(li => li.parentElement.parentElement === pin).map((li, i) => {
      const img = li.querySelector('.screen img'), piece = li.querySelector('.piece')
      img.loading = 'eager'
      const { chars } = SplitText.create(li.querySelector('h2 a'), { type: 'words,chars', mask: 'words', wordsClass: 'word' })
      const rest = li.querySelectorAll('.lead, .links')
      const later = { immediateRender: false }
      const tl = gsap.timeline({ paused: true })
        .fromTo(chars, { yPercent: 155 }, { yPercent: 0, duration: .3, stagger: { amount: .2 }, ease: 'power3.out' }, .48)
        .fromTo(rest, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: .25, stagger: .08, ease: 'power2.out' }, .62)
        .fromTo(piece, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .3, ease: 'power2.out' }, .7)
        .fromTo(chars, { yPercent: 0 }, { yPercent: -155, duration: .3, stagger: { amount: .2 }, ease: 'power3.in', ...later }, 2)
        .fromTo(rest, { opacity: 1, y: 0 }, { opacity: 0, y: -26, duration: .25, ease: 'power2.in', ...later }, 2)
        .fromTo(piece, { opacity: 1, y: 0 }, { opacity: 0, y: -40, duration: .3, ease: 'power2.in', ...later }, 2)
      if (!i) tl.fromTo(img.parentElement, { '--drop': '60svh' }, { '--drop': '0svh', duration: .9, ease: 'power2.out' }, .1)
      return { li, img, tl, play: pieces[piece.classList[1]](piece) }
    })
    const n = scenes.length
    let shown = 0

    function render() {
      const { p, enter } = state, i = Math.min(n - 1, Math.floor(p)), f = p - i, end = i === n - 1
      const t = clamp((f - HOLD) / (1 - HOLD))
      scenes.forEach(({ li, tl, play }, k) => {
        const q = p - k
        const time = q < 0 ? 1 + q / (1 - HOLD) : !k && enter < 1 ? enter : q < HOLD ? 1 + q / HOLD : k === n - 1 ? 2 : 2 + (q - HOLD) / (1 - HOLD)
        const on = time > 0 && time < 3
        li.style.visibility = on ? 'visible' : 'hidden'
        if (!on) return
        tl.time(time)
        play(clamp(time - 1))
      })
      if (enter < 1 && !i) glow.set(0, 1, enter)
      else if (end) glow.set(n, 0, t)
      else glow.set(i + 1, i + 2, t)
      melt(scenes[i].img, end ? 0 : t)
      pin.style.setProperty('--flip', end ? 0 : Math.sin(t * Math.PI))
      pin.style.setProperty('--in', clamp(1 - p / .16))
      pin.style.maskImage = end && t ? `linear-gradient(#000 ${100 - t * 45}%, transparent)` : ''
      const now = !end && t > .5 ? i + 1 : i
      tabs.forEach((tab, k) => tab.toggleAttribute('aria-current', k === now))
      if (now !== shown) sound('tap')
      shown = now
    }

    gsap.to(state, { enter: 1, ease: 'none', onUpdate: render, scrollTrigger: { trigger: show, start: 'top 75%', end: 'top top', scrub: .4 } })
    gsap.to(state, { p: n, ease: 'none', onUpdate: render, scrollTrigger: { trigger: show, start: 'top top', end: 'bottom bottom', scrub: .4 } })
    render()
    ScrollTrigger.refresh()

    tabs.forEach((tab, k) => tab.addEventListener('click', () => {
      const top = show.getBoundingClientRect().top + scrollY, step = (show.offsetHeight - innerHeight) / n
      scrollTo({ top: top + (k + .5) * step, behavior: 'smooth' })
    }))
  })

  if (matchMedia('(hover: hover)').matches) pin.addEventListener('pointermove', e => {
    gsap.to(pin, { '--ry': (e.clientX / innerWidth - .5) * 9, '--rx': (.5 - e.clientY / innerHeight) * 6, duration: .8, ease: 'power3.out', overwrite: 'auto' })
  })
}
