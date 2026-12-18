import { Link } from 'react-router'
import { Card, PageHeader } from '@/shared/ui/Page'

/** What a new company sees on the screens that need at least one month of data. */
export function FirstUpload({ title }: { title: string }) {
  return (
    <div className="space-y-5">
      <PageHeader title={title} />
      <Card title="Todavía no hay datos">
        <p className="max-w-prose text-sm leading-relaxed text-muted">
          Sube el primer archivo de Excel o CSV y revisa para qué sirve cada columna. Con eso Corte calcula el mes y prepara el reporte.
        </p>
        <Link to="/fuentes" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent">
          Subir el primer archivo
        </Link>
      </Card>
    </div>
  )
}
