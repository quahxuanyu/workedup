import { errorMessage } from '../../lib/errorMessage'
import { useIsStarting, useStartWorkout } from './useStartWorkout'

export function StartWorkoutButton({
  templateId,
  templateName,
}: {
  templateId: string
  templateName: string
}) {
  const start = useStartWorkout()
  const starting = useIsStarting() // any card's, so two can't be started at once

  return (
    <div className="px-3 pb-3">
      <button
        type="button"
        onClick={() => start.mutate(templateId)}
        disabled={starting}
        aria-label={`Start ${templateName}`}
        className="h-12 w-full rounded-xl bg-zinc-800 font-semibold text-zinc-100 transition active:scale-[0.98] disabled:opacity-40"
      >
        {start.isPending ? 'Starting…' : 'Start'}
      </button>
      {start.isError && (
        <p role="alert" className="mt-2 px-1 text-sm text-red-300">
          Couldn't start. {errorMessage(start.error)}
        </p>
      )}
    </div>
  )
}
