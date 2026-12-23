import { useState } from 'react'
import { Link } from 'react-router'
import { OfflineNote } from '../../components/OfflineNote'
import { uuid } from '../../lib/uuid'
import { StartWorkoutButton } from '../session/StartWorkoutButton'
import { templateErrorMessage } from './templateErrorMessage'
import { type TemplateSummary, useDeleteTemplate, useDuplicateTemplate } from './useTemplates'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/**
 * A template in the Workouts list: opens the editor, starts a workout, and has a ⋯ menu
 * for duplicate and delete. showStart is false while a workout is already in progress.
 */
export function TemplateCard({
  template,
  showStart,
}: {
  template: TemplateSummary
  showStart: boolean
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const duplicate = useDuplicateTemplate()
  const remove = useDeleteTemplate()
  const busy = duplicate.isPending || remove.isPending
  const error = duplicate.error ?? remove.error

  function closeMenu() {
    setMenuOpen(false)
    setConfirmingDelete(false)
    duplicate.reset()
    remove.reset()
  }

  return (
    <li className="rounded-2xl bg-zinc-900">
      <div className="flex items-stretch">
        {/* The link and the menu button are siblings: a button inside a link isn't valid HTML. */}
        <Link
          to={`/templates/${template.id}`}
          className="min-w-0 flex-1 rounded-l-2xl px-5 py-4 transition active:bg-zinc-800/60"
        >
          <span className="block truncate font-semibold">{template.name}</span>
          <span className="block text-sm text-zinc-400">
            {plural(template.exerciseCount, 'exercise')} · {plural(template.setCount, 'set')}
          </span>
        </Link>
        <button
          type="button"
          onClick={() => (menuOpen ? closeMenu() : setMenuOpen(true))}
          aria-expanded={menuOpen}
          aria-label={`More options for ${template.name}`}
          className="w-14 shrink-0 rounded-r-2xl text-xl text-zinc-400 transition active:bg-zinc-800/60"
        >
          ⋯
        </button>
      </div>

      {showStart && <StartWorkoutButton templateId={template.id} templateName={template.name} />}

      {menuOpen && (
        <div className="flex flex-col gap-2 border-t border-zinc-800 p-3">
          {error && (
            <p role="alert" className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300">
              {templateErrorMessage(error)}
            </p>
          )}
          <OfflineNote show={duplicate.isPaused || remove.isPaused} />

          {confirmingDelete ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-red-500/10 px-3 py-2">
              <p className="text-sm text-red-200">
                Delete "{template.name}"? Past workouts are kept.
              </p>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => remove.mutate(template.id)}
                  disabled={busy}
                  className="h-11 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-40"
                >
                  {remove.isPending ? 'Deleting…' : 'Delete'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={busy}
                  className="h-11 px-3 text-sm font-semibold text-zinc-300"
                >
                  Keep
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() =>
                  duplicate.mutate({ id: template.id, newId: uuid() }, { onSuccess: closeMenu })
                }
                disabled={busy}
                className="h-11 rounded-xl border border-zinc-700 text-sm font-semibold disabled:opacity-40"
              >
                {duplicate.isPending ? 'Duplicating…' : 'Duplicate'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                disabled={busy}
                className="h-11 rounded-xl border border-zinc-700 text-sm font-semibold text-red-400 disabled:opacity-40"
              >
                Delete
              </button>
            </div>
          )}
        </div>
      )}
    </li>
  )
}
