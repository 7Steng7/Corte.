import { errorMessage } from '@/shared/api/errorMessage'

export function ErrorNotice({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-bad/40 bg-bad-soft px-4 py-3 text-sm text-bad">
      {errorMessage(error)}
      {onRetry && (
        <button type="button" onClick={onRetry} className="ml-3 font-semibold underline">
          Reintentar
        </button>
      )}
    </div>
  )
}
