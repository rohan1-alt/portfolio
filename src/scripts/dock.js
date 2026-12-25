const dock = document.querySelector('.dock'), glide = dock.querySelector('.glide')
const here = dock.querySelector('[aria-current]')

dock.querySelectorAll('a').forEach(link => {
  const word = link.textContent
  link.setAttribute('aria-label', word)
  link.replaceChildren(...[...word].map((letter, i) => {
    const el = document.createElement('i')
    el.textContent = letter
    el.style.setProperty('--i', i)
    return el
  }))
})

const move = to => {
  glide.classList.toggle('on', !!to)
  if (!to) return
  glide.style.width = `${to.offsetWidth}px`
  glide.style.translate = `${to.offsetLeft}px 0`
}
dock.querySelectorAll('a').forEach(link => {
  link.addEventListener('pointerenter', () => move(link))
  link.addEventListener('focus', () => move(link))
})
dock.addEventListener('pointerleave', () => move(here))
dock.addEventListener('focusout', () => move(here))
document.fonts.ready.then(() => move(here))

const settle = () => {
  const down = scrollY > 220
  if (down === dock.classList.contains('down')) return
  dock.classList.toggle('down', down)
  dock.classList.toggle('up', !down)
  requestAnimationFrame(() => move(here))
}
addEventListener('scroll', settle, { passive: true })
addEventListener('resize', () => move(here))
settle()
