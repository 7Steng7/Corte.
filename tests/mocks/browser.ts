import { setupWorker } from 'msw/browser'
import { handlers, restoreMockSession } from './handlers'

export async function startMocks() {
  restoreMockSession()
  await setupWorker(...handlers).start({
    // Next to the app, also when it lives under a sub-path.
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledFrame: 'bypass',
    quiet: true,
  })
}
