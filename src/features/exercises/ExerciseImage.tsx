import { useState } from 'react'
import { DumbbellIcon } from '../../components/NavIcons'
import { supabase } from '../../lib/supabase'

const publicUrl = (path: string) =>
  supabase.storage.from('exercise-images').getPublicUrl(path).data.publicUrl

/**
 * An exercise's picture, or a dumbbell when it has none or it fails to load (offline, or a
 * wrong file name in the database). Always shown next to the name, so it's decorative:
 * alt="" keeps screen readers from hearing the name twice.
 */
export function ExerciseImage({
  path,
  className,
}: {
  path: string | null | undefined
  className: string
}) {
  const [failedPath, setFailedPath] = useState<string | null>(null)
  const frame = `shrink-0 rounded-xl ${className}`

  if (!path || path === failedPath) {
    return (
      <span aria-hidden="true" className={`flex items-center justify-center bg-zinc-800 text-zinc-500 ${frame}`}>
        <DumbbellIcon className="size-1/2" />
      </span>
    )
  }
  return (
    <img
      src={publicUrl(path)}
      alt=""
      loading="lazy"
      onError={() => setFailedPath(path)}
      // White tile: the drawings are black lines on white.
      className={`bg-white object-contain p-0.5 ${frame}`}
    />
  )
}
