import { NavLink, Outlet, useLocation } from 'react-router'
import { useSession } from '@/features/auth/authContext'
import { HomeIcon, MetricsIcon, QuestionsIcon, ReportIcon, SettingsIcon, SourcesIcon } from '@/shared/ui/icons'
import { DemoNotice } from '@/shared/ui/DemoNotice'
import { Logo } from '@/shared/ui/Logo'

const DESKTOP = [
  { to: '/', label: 'Inicio', icon: HomeIcon, end: true },
  { to: '/reporte', label: 'Reporte', icon: ReportIcon },
  { to: '/metricas', label: 'Métricas', icon: MetricsIcon },
  { to: '/fuentes', label: 'Fuentes', icon: SourcesIcon },
  { to: '/preguntas', label: 'Preguntas', icon: QuestionsIcon },
  { to: '/ajustes', label: 'Ajustes', icon: SettingsIcon },
]

// On the phone the less used screens live under "Más".
const MOBILE = [
  { to: '/', label: 'Inicio', icon: HomeIcon, end: true },
  { to: '/reporte', label: 'Reporte', icon: ReportIcon },
  { to: '/preguntas', label: 'Preguntas', icon: QuestionsIcon },
  { to: '/metricas', label: 'Métricas', icon: MetricsIcon },
  { to: '/mas', label: 'Más', icon: SettingsIcon, also: ['/fuentes', '/ajustes'] },
]

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
}

export function AppLayout() {
  const { company } = useSession()
  const { pathname } = useLocation()
  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <DemoNotice />
      <header className="sticky top-0 z-10 border-b border-line bg-bar">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 md:px-8">
          <NavLink to="/" aria-label="Corte, inicio">
            <Logo />
          </NavLink>
          <nav aria-label="Menú principal" className="hidden flex-wrap gap-1 rounded-full border border-line bg-pill p-1 md:flex">
            {DESKTOP.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex h-9 items-center gap-2 rounded-full px-3.5 text-sm ${isActive ? 'bg-nav-active font-semibold text-white' : 'text-muted hover:text-ink'}`
                }
              >
                <Icon size={17} />
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm text-muted">
            <span className="hidden lg:inline">{company.name}</span>
            <span
              aria-label={company.name}
              className="flex size-9 items-center justify-center rounded-full bg-accent-soft font-semibold text-ink"
            >
              {initials(company.name)}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-4 py-5 md:px-8 md:py-7">
        <Outlet />
      </main>

      <nav
        aria-label="Menú principal"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface px-1.5 pt-1 pb-[max(env(safe-area-inset-bottom),0.5rem)] md:hidden"
      >
        {MOBILE.map(({ to, label, icon: Icon, end, also }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => {
              const active = isActive || (also?.some((p) => pathname.startsWith(p)) ?? false)
              return `flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${active ? 'font-semibold text-accent-text' : 'text-muted'}`
            }}
          >
            <Icon size={22} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
