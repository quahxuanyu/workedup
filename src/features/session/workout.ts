// Pure helpers for a live workout: no React, no network.

import { fromKg, type WeightUnit } from '../../lib/weight'

export type WorkoutSet = {
  id: string
  exercise_id: string | null
  exercise_name_snapshot: string
  exercise_position: number
  set_number: number
  target_reps: number | null
  target_weight: number | null
  target_seconds: number | null
  completed_at: string | null // null = not done
}

/** sets are always ordered by exercise_position, then set_number. */
export type Workout = { id: string; name: string; startedAt: string; sets: WorkoutSet[] }

export type WorkoutExercise = { position: number; name: string; sets: WorkoutSet[] }

export function sortSets(sets: WorkoutSet[]): WorkoutSet[] {
  return [...sets].sort(
    (a, b) => a.exercise_position - b.exercise_position || a.set_number - b.set_number,
  )
}

/** One entry per card. Grouped by position, not name: an exercise can appear twice. */
export function groupByExercise(sets: WorkoutSet[]): WorkoutExercise[] {
  const groups = new Map<number, WorkoutExercise>()
  for (const set of sets) {
    const group = groups.get(set.exercise_position)
    if (group) group.sets.push(set)
    else {
      groups.set(set.exercise_position, {
        position: set.exercise_position,
        name: set.exercise_name_snapshot,
        sets: [set],
      })
    }
  }
  return [...groups.values()]
}

export function countDone(sets: WorkoutSet[]): number {
  return sets.filter((s) => s.completed_at !== null).length
}

/**
 * The set to do next: the first unticked one after the set ticked most recently, or
 * failing that the first unticked one. Going from the latest tick means a skipped set
 * doesn't keep pulling the screen back up to it.
 */
export function nextSetId(sets: WorkoutSet[]): string | null {
  let latest = -1
  let latestTime = -Infinity
  sets.forEach((s, i) => {
    if (!s.completed_at) return
    const time = Date.parse(s.completed_at)
    if (time >= latestTime) {
      latest = i
      latestTime = time
    }
  })
  const next =
    sets.slice(latest + 1).find((s) => !s.completed_at) ?? sets.find((s) => !s.completed_at)
  return next?.id ?? null
}

/** "8 reps · 60 kg", "12 reps" or "45 s". Weights are stored in kg and shown in the user's unit. */
export function targetText(set: WorkoutSet, weightUnit: WeightUnit): string {
  const parts: string[] = []
  if (set.target_reps !== null) parts.push(`${set.target_reps} rep${set.target_reps === 1 ? '' : 's'}`)
  if (set.target_weight !== null) parts.push(`${fromKg(set.target_weight, weightUnit)} ${weightUnit}`)
  if (set.target_seconds !== null) parts.push(`${set.target_seconds} s`)
  return parts.join(' · ') || 'No target'
}

/** "24:10", or "1:04:10" from an hour. */
export function formatElapsed(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000)) // a slow phone clock must not show a minus
  const pad = (n: number) => String(n).padStart(2, '0')
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = pad(total % 60)
  return hours > 0 ? `${hours}:${pad(minutes)}:${seconds}` : `${minutes}:${seconds}`
}
