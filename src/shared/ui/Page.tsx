import { useId, type ReactNode } from 'react'

export function PageHeader({ eyebrow, title, actions, badge }: { eyebrow?: ReactNode; title: string; actions?: ReactNode; badge?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="text-sm text-muted">{eyebrow}</p>}
        <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-bold tracking-tight md:text-3xl">
          {title}
          {badge}
        </h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  )
}

export function Card({ title, actions, children, className = '' }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  const id = useId()
  return (
    <section aria-labelledby={title ? id : undefined} className={`min-w-0 rounded-xl border border-line bg-surface p-4 md:p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 id={id} className="text-base font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function Loading() {
  return (
    <p role="status" className="text-muted">
      Cargando…
    </p>
  )
}

export function Pill({ tone = 'warn', children }: { tone?: 'warn' | 'good' | 'accent' | 'bad'; children: ReactNode }) {
  const tones = {
    warn: 'bg-warn-soft text-warn-text',
    good: 'bg-good/15 text-good',
    accent: 'bg-accent-soft text-accent-text',
    bad: 'bg-bad-soft text-bad',
  }
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>
}

export const tableClass = 'w-full text-left text-sm'
export const theadClass = 'text-xs tracking-wide text-muted uppercase'
export const cellClass = 'border-b border-line px-3.5 py-3 align-middle'
