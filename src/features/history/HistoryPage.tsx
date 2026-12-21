import { PageHeader } from '../../components/PageHeader'
import { Placeholder } from '../../components/Placeholder'

export function HistoryPage() {
  return (
    <>
      <PageHeader title="History" description="Every workout you've finished." />
      <Placeholder>Your past sessions will appear here, newest first.</Placeholder>
    </>
  )
}
