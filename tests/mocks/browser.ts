import { setupWorker } from 'msw/browser'
import { handlers, restoreMockSession } from './handlers'

export async function startMocks() {
  restoreMockSession()
  await setupWorker(...handlers).start({ onUnhandledFrame: 'bypass', quiet: true })
}
