import { Link } from 'react-router'
import { PageHeader } from '../../components/PageHeader'
import { errorBoxClass } from '../../components/formStyles'
import { errorMessage } from '../../lib/errorMessage'
import { useExercises } from './useExercises'

const linkClass = 'font-medium text-brand underline'

/** Creative Commons pictures may be used as long as we name the artist, licence and changes. */
export function CreditsPage() {
  const exercises = useExercises()

  return (
    <>
      <Link to="/exercises" className="-ml-1 inline-flex h-11 items-center px-1 text-sm font-semibold text-brand">
        ‹ Exercises
      </Link>
      <PageHeader title="Picture credits" />
      <p className="mt-4 text-zinc-300">
        Drawings with an artist's name come from{' '}
        <a href="https://wger.de" target="_blank" rel="noreferrer" className={linkClass}>
          wger
        </a>{' '}
        and were cropped and resized. They are shared under{' '}
        <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer" className={linkClass}>
          CC BY-SA 3.0
        </a>{' '}
        or{' '}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" className={linkClass}>
          CC BY-SA 4.0
        </a>
        , as listed below.
      </p>
      {exercises.isError && !exercises.data && (
        <p role="alert" className={`mt-6 ${errorBoxClass}`}>
          Couldn't load the credits. {errorMessage(exercises.error)}
        </p>
      )}
      <ul className="mt-6 divide-y divide-zinc-800">
        {exercises.data
          ?.filter((e) => e.image_credit)
          .map((e) => (
            <li key={e.id} className="py-3">
              <p className="font-medium">{e.name}</p>
              <p className="text-sm text-zinc-400">{e.image_credit}</p>
            </li>
          ))}
      </ul>
    </>
  )
}
