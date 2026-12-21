import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { formatValue } from '@/shared/lib/format'
import { BarList } from '@/shared/ui/charts'
import { ErrorNotice } from '@/shared/ui/ErrorNotice'
import { SendIcon } from '@/shared/ui/icons'
import { Card, Loading, PageHeader, Pill } from '@/shared/ui/Page'
import { inputClass } from '@/shared/ui/TextField'
import type { Answer } from './api'
import { useAsk, useQuestions, useReview } from './queries'

interface Turn {
  question: string
  answer: Answer | null
  error: unknown
}

function AnswerView({ answer }: { answer: Answer }) {
  if (answer.kind === 'no_metric') {
    return (
      <div className="space-y-2 rounded-lg border border-dashed border-field-line p-4 text-sm leading-relaxed">
        <p>{answer.text}</p>
        <p className="text-muted">Puedes crear la métrica que falta o elegir una de las preguntas aprobadas.</p>
        <Link to="/metricas/nueva" className="font-semibold text-accent-text underline">Crear métrica</Link>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
        Entendida como
        <span className="rounded-full border border-line bg-raised px-2.5 py-1 text-ink">{answer.understood_as.text}</span>
      </p>
      <p className="leading-relaxed">{answer.text}</p>
      {answer.rows.length > 0 && (
        <div className="rounded-lg bg-canvas p-3.5">
          <BarList rows={answer.rows} format={(v) => formatValue(v, answer.format)} highlight={(r) => r.label === answer.highlight} />
        </div>
      )}
      <p className="text-xs text-good">Cifras verificadas con los datos</p>
    </div>
  )
}

export function QuestionsPage() {
  const [params, setParams] = useSearchParams()
  const [turns, setTurns] = useState<Turn[]>([])
  const ask = useAsk()
  const questions = useQuestions()
  const review = useReview()
  const input = useRef<HTMLInputElement>(null)

  const send = (question: string) => {
    if (!question.trim() || ask.isPending) return
    const text = question.trim()
    ask.mutate(text, {
      onSuccess: (answer) => setTurns((t) => [...t, { question: text, answer, error: null }]),
      onError: (error) => setTurns((t) => [...t, { question: text, answer: null, error }]),
    })
  }

  // A question typed on the home screen arrives as ?q=.
  const initial = params.get('q')
  const consumed = useRef<string | null>(null)
  useEffect(() => {
    // The ref keeps React's double effect in development from asking twice.
    if (initial && consumed.current !== initial) {
      consumed.current = initial
      setParams({}, { replace: true })
      send(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    send(input.current?.value ?? '')
    if (input.current) input.current.value = ''
  }

  const approved = questions.data?.filter((q) => q.status === 'approved') ?? []
  const suggested = questions.data?.filter((q) => q.status === 'suggested') ?? []

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="Responde solo con métricas definidas y preguntas aprobadas" title="Preguntas" />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[3fr_2fr] lg:items-start">
        <section aria-label="Conversación" className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 md:p-5">
          {turns.length === 0 && !ask.isPending && (
            <div className="space-y-3">
              <p className="text-muted">Pregunta como lo dirías en una reunión. Corte busca la pregunta aprobada que mejor encaja y responde con tus datos.</p>
              <div className="flex flex-wrap gap-2">
                {approved.slice(0, 3).map((q) => (
                  <button key={q.id} type="button" onClick={() => send(q.text)} className="rounded-full bg-accent-soft px-3 py-2 text-left text-sm text-accent-text">
                    {q.text}
                  </button>
                ))}
              </div>
            </div>
          )}
          <ol aria-live="polite" className="flex flex-col gap-4">
            {turns.map((turn, i) => (
              <li key={i} className="flex flex-col gap-3">
                <p className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-accent-soft px-4 py-2.5">{turn.question}</p>
                {turn.answer ? <AnswerView answer={turn.answer} /> : <ErrorNotice error={turn.error} />}
              </li>
            ))}
          </ol>
          {ask.isPending && <p role="status" className="text-sm text-muted">Buscando la respuesta…</p>}
          <form onSubmit={handleSubmit} className="flex gap-2 border-t border-line pt-4">
            <label htmlFor="ask" className="sr-only">Pregunta</label>
            <input ref={input} id="ask" placeholder="Escribe tu pregunta como la dirías" className={inputClass} />
            <button type="submit" aria-label="Preguntar" disabled={ask.isPending} className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-on-accent disabled:opacity-60">
              <SendIcon />
            </button>
          </form>
        </section>

        <aside aria-label="Banco de preguntas" className="space-y-3.5">
          {questions.isPending && <Loading />}
          {questions.isError && <ErrorNotice error={questions.error} onRetry={() => void questions.refetch()} />}
          {suggested.length > 0 && (
            <Card title="Sugeridas" actions={<Pill>{suggested.length} por aprobar</Pill>}>
              <p className="mb-3 text-sm text-muted">Salen de tus métricas. Corte solo responde las que apruebes.</p>
              <ul className="space-y-2.5">
                {suggested.map((q) => (
                  <li key={q.id} className="space-y-2 rounded-lg border border-line p-3.5">
                    <p className="font-semibold">{q.text}</p>
                    <p className="text-xs text-muted">{q.metric}</p>
                    {q.variants.length > 0 && (
                      <p className="text-xs text-muted">También se reconoce como: {q.variants.map((v) => `“${v}”`).join(' · ')}</p>
                    )}
                    <div className="flex gap-4 text-sm">
                      <button type="button" onClick={() => review.approve.mutate(q.id)} className="font-semibold text-accent-text underline">Aprobar</button>
                      <button type="button" onClick={() => review.dismiss.mutate(q.id)} className="text-muted underline">Descartar</button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {questions.data?.length === 0 && (
            <Card title="Todavía no hay preguntas">
              <p className="text-sm text-muted">Corte las propone cuando creas una métrica. Pueden tardar unos segundos en aparecer.</p>
            </Card>
          )}
          {approved.length > 0 && (
            <Card title="Aprobadas" actions={<span className="num text-sm text-muted">{approved.length}</span>}>
              <ul>
                {approved.map((q) => (
                  <li key={q.id} className="border-t border-line first:border-t-0">
                    <button type="button" onClick={() => send(q.text)} className="w-full py-2.5 text-left text-sm hover:text-accent-text">
                      {q.text}
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>
    </div>
  )
}
