import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import './dither.js'

gsap.registerPlugin(ScrollTrigger, SplitText)
const all = s => gsap.utils.toArray(s)

addEventListener('dragstart', e => e.target.closest?.('img, a:has(img)') && e.preventDefault())

const fog = document.querySelector('.fog')
const clearFog = () => {
  const left = document.documentElement.scrollHeight - innerHeight - scrollY
  fog.classList.toggle('on', scrollY > 60 && left > 260)
}
addEventListener('scroll', clearFog, { passive: true })
clearFog()

gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
  document.fonts.ready.then(() => {
    all('[data-title]').forEach(el => {
      const words = SplitText.create(el, { type: 'words,chars', mask: 'words', wordsClass: 'word' })
      gsap.set(el, { visibility: 'visible' })
      gsap.from(words.chars, { yPercent: 110, duration: .9, stagger: .025, ease: 'power4.out' })
    })
    all('[data-rise]').forEach((el, i) => gsap.fromTo(el, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: .9, delay: .35 + i * .1, ease: 'power3.out' }))
    all('.block > h2, .contact h2').forEach(el => {
      const words = SplitText.create(el, { type: 'words,chars', mask: 'words', wordsClass: 'word' })
      gsap.from(words.chars, { yPercent: 110, duration: .7, stagger: .015, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } })
    })
    all('[data-read]').forEach(el => {
      const words = SplitText.create(el, { type: 'words', aria: 'none' })
      gsap.fromTo(words.words, { opacity: .16 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 52%', scrub: .4 } })
    })
    ScrollTrigger.refresh()
  })

  if (document.querySelector('.hero')) {
    const leave = { trigger: '.hero', start: 'top top', end: '+=520', scrub: true }
    gsap.to('.hero h1', { y: -70, opacity: 0, ease: 'none', scrollTrigger: leave })
    gsap.to('.hero > p', { y: -40, opacity: 0, ease: 'none', scrollTrigger: leave })
    gsap.to('.hero img', { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
  }

  all('.case > .shot').forEach(el => gsap.from(el, { scale: .86, ease: 'none', scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 35%', scrub: .4 } }))

  if (document.querySelector('.log')) {
    gsap.from('.log', { '--line': 0, ease: 'none', scrollTrigger: { trigger: '.log', start: 'top 75%', end: 'bottom 60%', scrub: .4 } })
    all('.log > div').forEach(row => gsap.from(row.children, { opacity: 0, x: i => i ? 30 : -30, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: row, start: 'top 84%' } }))
  }

  const hello = all('.hello > span').map(word => {
    const letters = []
    for (const { segment } of new Intl.Segmenter(word.lang || 'en').segment(word.textContent)) {
      if (/[\u094d\u0ccd]$/.test(letters.at(-1))) letters[letters.length - 1] += segment
      else letters.push(segment)
    }
    word.replaceChildren(...letters.map(text => Object.assign(document.createElement('i'), { textContent: text })))
    gsap.set(word.children, { opacity: 0 })
    gsap.set(word, { visibility: 'visible' })
    return word.children
  })
  if (hello.length) {
    const turn = gsap.timeline({ repeat: -1 })
    hello.forEach((letters, i) => {
      turn.call(() => document.querySelector('.top-glow')?.field?.flood(i + 1))
        .fromTo(letters, { opacity: 0, y: '.22em', filter: 'blur(10px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: .55, stagger: .09, ease: 'power2.out' })
        .to(letters, { opacity: 0, y: '-.22em', filter: 'blur(10px)', duration: .4, stagger: .06, ease: 'power2.in' }, '+=1.5')
    })
  }

  gsap.from('.contact figure', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top 95%', end: 'top 30%', scrub: .4 } })
  gsap.from('.contact img', { scale: 1.12, ease: 'none', scrollTrigger: { trigger: '.contact', start: 'top bottom', end: 'top 10%', scrub: true } })
  gsap.from('.contact figcaption', { opacity: 0, y: 12, duration: .8, scrollTrigger: { trigger: '.contact figcaption', start: 'top 80%' } })
})

let pick = () => {}
const peek = document.querySelector('.peek')
if (peek && matchMedia('(hover: hover) and (min-width: 1200px)').matches) {
  const shots = [...peek.children], rows = all('.index > li')
  const x = gsap.quickTo(peek, 'x', { duration: .55, ease: 'power3' }), y = gsap.quickTo(peek, 'y', { duration: .55, ease: 'power3' })
  let side = 0
  addEventListener('pointermove', e => {
    const lean = (e.clientX / innerWidth - .5) * 36, gutter = innerWidth * .035
    x(side ? innerWidth - peek.clientWidth - gutter + lean : gutter + lean)
    y(e.clientY)
  })
  pick = i => {
    if (i >= 0) side = i % 2
    peek.classList.toggle('on', i >= 0)
    shots.forEach((s, n) => {
      s.classList.toggle('on', n === i)
      s.firstElementChild.show?.(n === i)
    })
  }
  rows.forEach((row, i) => {
    row.addEventListener('pointerenter', () => pick(i))
    row.addEventListener('pointerleave', () => pick(-1))
  })
}

const room = document.querySelector('.room')
if (room) {
  const rows = all('.index > li')
  if (matchMedia('(hover: hover)').matches) rows.forEach((row, i) => {
    row.addEventListener('pointerenter', () => room.field.flood(i + 1))
    row.addEventListener('pointerleave', () => room.field.flood(0))
  })
  else rows.forEach((row, i) => new IntersectionObserver(([e]) => e.isIntersecting && room.field.flood(i + 1), { rootMargin: '-48% 0px -48%' }).observe(row))
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    room.field.flood(0)
    pick(-1)
  }, { rootMargin: '0px 0px -12%' }).observe(document.querySelector('.contact'))
}
