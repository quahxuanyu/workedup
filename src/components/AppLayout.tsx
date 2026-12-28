import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useWarnIfUnsaved } from '../features/session/useWarnIfUnsaved'
import { DumbbellIcon, HistoryIcon, ProfileIcon } from './NavIcons'

// sections: the paths each tab "owns". The live workout, exercises and the template
// editor are reached from the Workouts tab, so Workouts stays highlighted there too.
const navItems = [
  { to: '/', label: 'Workouts', Icon: DumbbellIcon, sections: ['/', '/workout', '/exercises', '/credits', '/templates'] },
  { to: '/history', label: 'History', Icon: HistoryIcon, sections: ['/history'] },
  { to: '/profile', label: 'Profile', Icon: ProfileIcon, sections: ['/profile'] },
]

function isInSection(pathname: string, sections: string[]) {
  return sections.some((s) =>
    s === '/' ? pathname === '/' : pathname === s || pathname.startsWith(`${s}/`),
  )
}

/**
 * The frame around every logged-in page. Phones get a bottom tab bar (in thumb reach);
 * from the md breakpoint (768 px) up, a left sidebar. The current tab gets
 * aria-current="page", so screen readers announce it too.
 */
export function AppLayout() {
  const { pathname } = useLocation()
  useWarnIfUnsaved()

  return (
    <div className="min-h-full md:flex">
      {/* New pages open at the top, and Back returns to where you were. */}
      <ScrollRestoration />
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-8 border-r border-zinc-800 px-4 py-8 md:flex">
        <p className="px-3 text-sm font-medium tracking-wide text-brand uppercase">WorkedUp</p>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {navItems.map(({ to, label, Icon, sections }) => {
            const active = isInSection(pathname, sections)
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`flex h-11 items-center gap-3 rounded-xl px-3 font-medium transition ${
                  active ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Icon className="size-5" />
                {label}
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* Bottom padding keeps content clear of the fixed tab bar and the phone's home indicator. */}
      <main className="mx-auto w-full max-w-2xl px-6 pt-10 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-10 md:pb-12">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 grid grid-cols-3 border-t border-zinc-800 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {navItems.map(({ to, label, Icon, sections }) => {
          const active = isInSection(pathname, sections)
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition ${
                active ? 'text-brand' : 'text-zinc-400'
              }`}
            >
              <Icon className="size-6" />
              {label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
