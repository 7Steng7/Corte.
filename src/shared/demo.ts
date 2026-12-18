/**
 * True when the app was started or built with VITE_DEMO=true: it answers from sample data in
 * the browser and needs no API. Otherwise none of the demo code reaches the bundle.
 */
export const DEMO = import.meta.env.VITE_DEMO === 'true'

/** The only account of the sample data. It opens nothing else. */
export const DEMO_EMAIL = 'analista@ejemplo.com'
export const DEMO_PASSWORD = 'corte-demo'
