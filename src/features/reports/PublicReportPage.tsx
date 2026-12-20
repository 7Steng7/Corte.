import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { Loading } from '@/shared/ui/Page'
import { getPublicReport } from './api'
import { ReportDocument } from './ReportDocument'

/** An approved report, for anyone who has its link. It needs no session and changes nothing. */
export function PublicReportPage() {
  const token = useParams().token!
  const report = useQuery({ queryKey: ['public-report', token], queryFn: () => getPublicReport(token) })
  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 md:py-10">
      {/* The address is the permission: it must not travel to other sites or to search engines. */}
      <meta name="referrer" content="no-referrer" />
      <meta name="robots" content="noindex" />
      {report.isPending && <Loading />}
      {report.isError && <ErrorNotice error={report.error} onRetry={() => void report.refetch()} />}
      {report.data && (
        <>
          <ReportDocument report={report.data} company={report.data.company} />
          <a href={report.data.pdf_url} download={`reporte-${report.data.period}.pdf`} className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent">
            Descargar PDF
          </a>
        </>
      )}
    </main>
  )
}
