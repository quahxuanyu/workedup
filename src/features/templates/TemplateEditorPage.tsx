import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { errorBoxClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import { TemplateEditor } from './TemplateEditor'
import { draftFromTemplate, emptyDraft } from './templateDraft'
import { useTemplate } from './useTemplates'

/** /templates/new */
export function NewTemplatePage() {
  // The id is made here, on the device, and kept for the life of the page.
  const [initial] = useState(emptyDraft)
  return <TemplateEditor initial={initial} isNew />
}

/** /templates/:id: loads the template, then hands a draft of it to the editor. */
export function EditTemplatePage() {
  const { id = '' } = useParams()
  const template = useTemplate(id)

  if (template.isPending) {
    return <div aria-busy="true" className="h-96 animate-pulse rounded-2xl bg-zinc-900/60" />
  }
  if (template.isError) {
    return (
      <p role="alert" className={errorBoxClass}>
        Couldn't load this template. {errorMessage(template.error)}
      </p>
    )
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
  return <TemplateEditor key={id} initial={draftFromTemplate(template.data)} isNew={false} />
}
