import { useEffect } from 'react'

/** Decorative motion: a small paw pop wherever the visitor clicks. */
export function Fx() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const pop = (e: PointerEvent) => {
      const el = document.createElement('span')
      el.className = 'paw-pop'
      el.textContent = '🐾'
      el.style.left = `${e.clientX}px`
      el.style.top = `${e.clientY}px`
      el.addEventListener('animationend', () => el.remove())
      document.body.append(el)
    }
    window.addEventListener('pointerdown', pop)
    return () => window.removeEventListener('pointerdown', pop)
  }, [])
  return null
}
