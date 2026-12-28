import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { errorBoxClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import type { WeightUnit } from '../../lib/weight'
import { useProfile } from '../profile/useProfile'
import { TemplateEditor } from './TemplateEditor'
import { draftFromTemplate, emptyDraft } from './templateDraft'
import { useTemplate } from './useTemplates'

/** /templates/new */
export function NewTemplatePage() {
  const profile = useProfile()
  if (!profile.data) return <Waiting error={profile.error} />
  return <NewTemplate unit={profile.data.weight_unit} />
}

function NewTemplate({ unit }: { unit: WeightUnit }) {
  // The id is made here, on the device, and kept for the life of the page.
  const [initial] = useState(() => emptyDraft(unit))
  return <TemplateEditor initial={initial} isNew />
}

/**
 * Shown until everything the editor needs is loaded. That includes the weight unit:
 * guessing kg for an lb user would save 135 lb as 135 kg.
 */
function Waiting({ error }: { error: Error | null }) {
  if (!error) return <div aria-busy="true" className="h-96 animate-pulse rounded-2xl bg-zinc-900/60" />
  return (
    <p role="alert" className={errorBoxClass}>
      Couldn't load this template. {errorMessage(error)}
    </p>
  )
}

/** /templates/:id: loads the template, then hands a draft of it to the editor. */
export function EditTemplatePage() {
  const { id = '' } = useParams()
  const template = useTemplate(id)
  const profile = useProfile()

  // undefined = still loading; null = loaded, but there's no such template
  if (template.data === undefined || !profile.data) {
    return <Waiting error={template.error ?? profile.error} />
  }
  if (!template.data) {
    return (
      <div>
        <h1 className="text-2xl font-bold">Template not found</h1>
        <p className="mt-2 text-zinc-400">It may have been deleted.</p>
        <Link to="/" className="mt-4 inline-flex h-11 items-center font-semibold text-brand">
          ‹ Back to Workouts
        </Link>
      </div>
    )
  }

  // key: opening a different template starts a fresh editor. The editor keeps the version
  // it opened with, so a background refetch can't wipe an unsaved draft.
  return (
    <TemplateEditor
      key={id}
      initial={draftFromTemplate(template.data, profile.data.weight_unit)}
      isNew={false}
    />
  )
}
