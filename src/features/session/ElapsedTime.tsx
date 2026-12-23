import { useEffect, useState } from 'react'
import { formatElapsed } from './workout'

/**
 * Time since the workout started. Worked out from startedAt on every tick rather than
 * counted up, so it's right after a reload or after the phone was locked. A component of
 * its own, so only this text re-renders each second and not the whole workout.
 */
export function ElapsedTime({ startedAt }: { startedAt: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <span role="timer" aria-label="Elapsed time" className="tabular-nums">
      {formatElapsed(now - Date.parse(startedAt))}
    </span>
  )
}
