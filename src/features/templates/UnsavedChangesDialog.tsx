import { ConfirmDialog } from '../../components/ConfirmDialog'

/** Asks before leaving the editor with unsaved changes. */
export function UnsavedChangesDialog({ onDiscard, onStay }: { onDiscard: () => void; onStay: () => void }) {
  return (
    <ConfirmDialog
      title="Discard changes?"
      body="You have unsaved changes to this template."
      primary={{ label: 'Keep editing', onClick: onStay }}
      secondary={{ label: 'Discard', onClick: onDiscard, danger: true }}
      onDismiss={onStay}
    />
  )
}
