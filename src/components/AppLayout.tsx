import { NavLink, Outlet } from 'react-router'
import { DumbbellIcon, HistoryIcon, ProfileIcon } from './NavIcons'

const navItems = [
  // end: only highlight Workouts on "/" itself, not on every path that starts with "/".
  { to: '/', label: 'Workouts', Icon: DumbbellIcon, end: true },
  { to: '/history', label: 'History', Icon: HistoryIcon, end: false },
  { to: '/profile', label: 'Profile', Icon: ProfileIcon, end: false },
]

/**
 * The frame around every logged-in page. Phones get a bottom tab bar (in thumb reach);
 * from the md breakpoint (768 px) up, a left sidebar. Both use NavLink, which marks the
 * current page with aria-current="page" for screen readers.
 */
export function AppLayout() {
  return (
    <div className="min-h-full md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-8 border-r border-zinc-800 px-4 py-8 md:flex">
        <p className="px-3 text-sm font-medium tracking-wide text-brand uppercase">WorkedUp</p>
        <nav aria-label="Main" className="flex flex-col gap-1">
          {navItems.map(({ to, label, Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 rounded-xl px-3 font-medium transition ${
                  isActive ? 'bg-zinc-900 text-zinc-100' : 'text-zinc-400 hover:text-zinc-100'
                }`
              }
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          ))}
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
        {navItems.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition ${
                isActive ? 'text-brand' : 'text-zinc-400'
              }`
            }
          >
            <Icon className="size-6" />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
