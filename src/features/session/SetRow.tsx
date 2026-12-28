import { useEffect, useRef } from 'react'
import type { WeightUnit } from '../../lib/weight'
import { targetText, type WorkoutSet } from './workout'

type Props = {
  set: WorkoutSet
  weightUnit: WeightUnit
  isNext: boolean
  disabled: boolean
  onToggle: () => void
}

export function SetRow({ set, weightUnit, isNext, disabled, onToggle }: Props) {
  const rowRef = useRef<HTMLLIElement>(null)
  const done = set.completed_at !== null
  const target = targetText(set, weightUnit)

  // Bring the next set into view. "nearest" does nothing if it's already visible, and the
  // scroll-my classes below keep it clear of the sticky header and the tab bar.
  useEffect(() => {
    if (!isNext) return
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    rowRef.current?.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [isNext])

  return (
    <li
      ref={rowRef}
      aria-current={isNext ? 'step' : undefined}
      className={`flex scroll-my-36 items-center gap-3 rounded-xl border py-1.5 pr-1.5 pl-3 ${
        isNext ? 'border-brand bg-brand/10' : 'border-transparent'
      }`}
    >
      <span className="w-5 shrink-0 text-center text-sm font-semibold text-zinc-400">
        {set.set_number}
      </span>
      <span className={`min-w-0 flex-1 text-lg font-medium ${done ? 'text-zinc-400' : ''}`}>
        {target}
      </span>
      {/* 56 px, on the right for the thumb. aria-pressed makes it a toggle to screen readers. */}
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-pressed={done}
        aria-label={`${set.exercise_name_snapshot} set ${set.set_number}, ${target}, done`}
        className={`flex size-14 shrink-0 touch-manipulation items-center justify-center rounded-xl border-2 transition active:scale-95 disabled:opacity-40 ${
          done ? 'border-brand bg-brand text-white' : 'border-zinc-600 bg-zinc-950 text-transparent'
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-7"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </button>
    </li>
  )
}
