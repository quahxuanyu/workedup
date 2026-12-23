import { useEffect, useId, useRef } from 'react'

type Props = {
  title: string
  body: string
  /** The safe or expected choice: large, and focused when the dialog opens. */
  primary: { label: string; onClick: () => void }
  secondary: { label: string; onClick: () => void; danger?: boolean }
  /** Escape, or the phone's Back gesture. */
  onDismiss: () => void
}

/**
 * Asks before something that's hard to undo. A native <dialog> opened with showModal()
 * keeps keyboard focus inside and makes the page behind it inert, with no extra code.
 */
export function ConfirmDialog({ title, body, primary, secondary, onDismiss }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    primaryRef.current?.focus()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      onCancel={(e) => {
        e.preventDefault() // React decides when it closes, by unmounting it
        onDismiss()
      }}
      className="mx-auto mt-auto mb-4 w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-zinc-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] text-zinc-100 backdrop:bg-black/60 sm:my-auto"
    >
      <h2 id={`${id}-title`} className="text-lg font-semibold">
        {title}
      </h2>
      <p id={`${id}-body`} className="mt-2 text-sm text-zinc-400">
        {body}
      </p>
      <div className="mt-5 flex flex-col gap-2">
        <button
          ref={primaryRef}
          type="button"
          onClick={primary.onClick}
          className="h-12 rounded-xl bg-brand font-semibold text-white"
        >
          {primary.label}
        </button>
        <button
          type="button"
          onClick={secondary.onClick}
          className={`h-12 rounded-xl font-semibold ${secondary.danger ? 'text-red-400' : 'text-zinc-300'}`}
        >
          {secondary.label}
        </button>
      </div>
    </dialog>
  )
}
