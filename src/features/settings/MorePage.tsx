import { Link } from 'react-router'
import { useAuth, useSession } from '@/features/auth/authContext'
import { Button } from '@/shared/ui/Button'
import { SettingsIcon, SourcesIcon } from '@/shared/ui/icons'
import { PageHeader } from '@/shared/ui/Page'

/** On the phone, the screens that do not fit in the bottom bar. */
export function MorePage() {
  const { company, user } = useSession()
  const { logout } = useAuth()
  const items = [
    { to: '/fuentes', label: 'Fuentes de datos', icon: SourcesIcon },
    { to: '/ajustes', label: 'Ajustes: programación, BI y datos', icon: SettingsIcon },
  ]
  return (
    <div className="space-y-5">
      <PageHeader eyebrow={company.name} title="Más" />
      <nav aria-label="Más opciones" className="overflow-hidden rounded-xl border border-line bg-surface">
        {items.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="flex min-h-14 items-center justify-between gap-3 border-b border-line px-4 last:border-b-0">
            <span className="flex items-center gap-3"><Icon />{label}</span>
            <span aria-hidden="true" className="text-muted">›</span>
          </Link>
        ))}
      </nav>
      <p className="text-sm text-muted">{user.email}</p>
      <Button variant="subtle" onClick={() => void logout()}>Cerrar sesión</Button>
    </div>
  )
}
