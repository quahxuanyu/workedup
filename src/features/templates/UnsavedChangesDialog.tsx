import { useEffect, useRef } from 'react'

/** Asks before leaving the editor with unsaved changes. */
export function UnsavedChangesDialog({ onDiscard, onStay }: { onDiscard: () => void; onStay: () => void }) {
  const stayRef = useRef<HTMLButtonElement>(null)
  useEffect(() => stayRef.current?.focus(), []) // safest choice gets focus

  return (
    <div className="fixed inset-0 z-20 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="unsaved-title"
        aria-describedby="unsaved-body"
        onKeyDown={(e) => e.key === 'Escape' && onStay()}
        className="w-full max-w-sm rounded-2xl bg-zinc-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      >
        <h2 id="unsaved-title" className="text-lg font-semibold">
          Discard changes?
        </h2>
        <p id="unsaved-body" className="mt-2 text-sm text-zinc-400">
          You have unsaved changes to this template.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            ref={stayRef}
            type="button"
            onClick={onStay}
            className="h-12 rounded-xl bg-brand font-semibold text-white"
          >
            Keep editing
          </button>
          <button type="button" onClick={onDiscard} className="h-12 rounded-xl font-semibold text-red-400">
            Discard
          </button>
        </div>
      </div>
    </div>
  )
}
