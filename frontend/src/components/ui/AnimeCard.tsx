import { ReactNode, useEffect, useRef } from 'react'
import { animateCounter, animateCards, loadAnime, stopAnimation } from '@/utils/anime'
import { cn } from '@/utils'

interface AnimeCardProps {
  children: ReactNode
  className?: string
  delay?: number
  onClick?: () => void
  hoverLift?: boolean
}

export function AnimeCard({ children, className, delay = 0, onClick, hoverLift = true }: AnimeCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)

  useEffect(() => {
    const card = cardRef.current
    if (mounted.current || !card) return
    mounted.current = true
    animateCards(card, delay)

    return () => stopAnimation(card)
  }, [delay])

  const handleMouseEnter = async () => {
    if (!hoverLift || !cardRef.current) return
    const anime = await loadAnime()
    if (!anime) return

    stopAnimation(cardRef.current)
    anime({
      targets: cardRef.current,
      translateY: -3,
      scale: 1.008,
      duration: 180,
      easing: 'easeOutCubic',
    })
  }

  const handleMouseLeave = async () => {
    if (!hoverLift || !cardRef.current) return
    const anime = await loadAnime()
    if (!anime) return

    stopAnimation(cardRef.current)
    anime({
      targets: cardRef.current,
      translateY: 0,
      scale: 1,
      duration: 220,
      easing: 'easeOutCubic',
    })
  }

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ opacity: 0 }}
      className={cn('card will-change-transform', onClick && 'cursor-pointer', className)}
    >
      {children}
    </div>
  )
}

interface AnimeListProps {
  children: ReactNode[]
  className?: string
  staggerDelay?: number
}

export function AnimeList({ children, className, staggerDelay = 50 }: AnimeListProps) {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list) return

    loadAnime().then(anime => {
      if (!anime) return
      const items = Array.from(list.querySelectorAll(':scope > *'))
      if (!items.length) return

      stopAnimation(items)
      anime({
        targets: items,
        opacity: [0, 1],
        translateY: [10, 0],
        duration: 360,
        delay: anime.stagger(staggerDelay),
        easing: 'easeOutCubic',
      })
    })

    return () => stopAnimation(list.querySelectorAll(':scope > *'))
  }, [staggerDelay])

  return (
    <div ref={listRef} className={className}>
      {children.map((child, i) => (
        <div key={i} style={{ opacity: 0 }}>{child}</div>
      ))}
    </div>
  )
}

interface AnimeCounterProps {
  value: number
  suffix?: string
  prefix?: string
  duration?: number
  delay?: number
  className?: string
}

export function AnimeCounter({ value, suffix = '', prefix = '', duration = 1000, delay = 0, className }: AnimeCounterProps) {
  const elRef = useRef<HTMLSpanElement>(null)
  const prevValue = useRef<number>(value)
  const firstRun = useRef(true)

  useEffect(() => {
    const el = elRef.current
    if (!el) return

    const from = firstRun.current ? 0 : prevValue.current
    prevValue.current = value
    firstRun.current = false

    const timeout = window.setTimeout(() => {
      animateCounter(el, from, value, duration, suffix, prefix)
    }, delay)

    return () => {
      window.clearTimeout(timeout)
      stopAnimation(el)
    }
  }, [value, suffix, prefix, duration, delay])

  return (
    <span ref={elRef} className={className}>
      {prefix}{value.toLocaleString()}{suffix}
    </span>
  )
}

interface AnimeBadgeProps {
  children: ReactNode
  className?: string
}

export function AnimeBadge({ children, className }: AnimeBadgeProps) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    loadAnime().then(anime => {
      if (!anime) return
      stopAnimation(el)
      anime({
        targets: el,
        opacity: [0, 1],
        scale: [0.92, 1],
        duration: 240,
        easing: 'easeOutCubic',
      })
    })

    return () => stopAnimation(el)
  }, [])

  return (
    <span ref={ref} style={{ opacity: 0 }} className={cn('badge', className)}>
      {children}
    </span>
  )
}
