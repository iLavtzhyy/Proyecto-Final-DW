import { useCallback, useEffect, useRef } from 'react'
import anime from 'animejs'

type AnimeInstance = typeof anime
type AnimeTarget = string | Element | Element[] | NodeList | null | undefined

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const hasTargets = (targets: AnimeTarget) => {
  if (!targets) return false
  if (typeof targets === 'string') return document.querySelectorAll(targets).length > 0
  if (targets instanceof Element) return true
  return targets.length > 0
}

export async function loadAnime(): Promise<AnimeInstance | null> {
  if (prefersReducedMotion()) return null
  return anime
}

export function stopAnimation(targets: AnimeTarget) {
  if (!hasTargets(targets)) return
  anime.remove(targets as NonNullable<anime.AnimeParams['targets']>)
}

export function useAnime() {
  const animeRef = useRef<AnimeInstance | null>(null)

  useEffect(() => {
    loadAnime().then(a => { animeRef.current = a })
  }, [])

  const animate = useCallback((params: anime.AnimeParams) => {
    if (!animeRef.current || prefersReducedMotion() || !hasTargets(params.targets as AnimeTarget)) return null
    return animeRef.current(params)
  }, [])

  const timeline = useCallback((params?: anime.AnimeParams) => {
    if (!animeRef.current || prefersReducedMotion()) {
      return { add: () => ({ add: () => ({}) }) }
    }
    return animeRef.current.timeline(params || {})
  }, [])

  const stagger = useCallback((val: number, opts?: anime.StaggerOptions) => {
    if (!animeRef.current || prefersReducedMotion()) return 0
    return animeRef.current.stagger(val, opts)
  }, [])

  return { animate, timeline, stagger, anime: animeRef }
}

export async function animateIn(targets: AnimeTarget, delay = 0) {
  const a = await loadAnime()
  if (!a || !hasTargets(targets)) return

  stopAnimation(targets)
  a({
    targets,
    opacity: [0, 1],
    translateY: [14, 0],
    duration: 420,
    delay: a.stagger(45, { start: delay }),
    easing: 'easeOutCubic',
  })
}

export async function animateCards(targets: AnimeTarget, delay = 0) {
  const a = await loadAnime()
  if (!a || !hasTargets(targets)) return

  stopAnimation(targets)
  a({
    targets,
    opacity: [0, 1],
    scale: [0.97, 1],
    translateY: [12, 0],
    duration: 420,
    delay: a.stagger(55, { start: delay }),
    easing: 'easeOutCubic',
  })
}

export async function animatePulse(target: AnimeTarget) {
  const a = await loadAnime()
  if (!a || !hasTargets(target)) return

  stopAnimation(target)
  a({
    targets: target,
    scale: [1, 1.035, 1],
    duration: 520,
    easing: 'easeInOutSine',
  })
}

export async function animateShake(target: AnimeTarget) {
  const a = await loadAnime()
  if (!a || !hasTargets(target)) return

  stopAnimation(target)
  a({
    targets: target,
    translateX: [0, -6, 6, -4, 4, -2, 2, 0],
    duration: 420,
    easing: 'easeInOutSine',
  })
}

export async function animateCounter(
  el: HTMLElement,
  from: number,
  to: number,
  duration = 1000,
  suffix = '',
  prefix = ''
) {
  const a = await loadAnime()
  if (!a) {
    el.textContent = `${prefix}${to.toLocaleString()}${suffix}`
    return
  }

  stopAnimation(el)
  const obj = { val: from }
  a({
    targets: obj,
    val: to,
    duration,
    easing: 'easeOutCubic',
    round: 1,
    update: () => {
      el.textContent = `${prefix}${Math.floor(obj.val).toLocaleString()}${suffix}`
    },
  })
}

export async function animatePageEnter(containerSelector: string) {
  const a = await loadAnime()
  if (!a) return

  const title = `${containerSelector} .page-title`
  const cards = `${containerSelector} .card`

  const tl = a.timeline({ easing: 'easeOutCubic' })
  if (hasTargets(title)) {
    tl.add({
      targets: title,
      opacity: [0, 1],
      translateY: [-8, 0],
      duration: 320,
    })
  }
  if (hasTargets(cards)) {
    tl.add({
      targets: cards,
      opacity: [0, 1],
      translateY: [12, 0],
      delay: a.stagger(45),
      duration: 360,
    }, '-=120')
  }

  return tl
}
