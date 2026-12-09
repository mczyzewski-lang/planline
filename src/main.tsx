import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

// /vsl to osobna strona (film o metodzie North Star) — ładuje się tylko tam
const Vsl = lazy(() => import('./vsl/Vsl'))
const isVsl = /^\/vsl\/?$/i.test(location.pathname)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isVsl ? (
      <Suspense fallback={null}>
        <Vsl />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)

// telefon: klawiatura nie zmienia wysokości strony, więc pełnoekranowe panele dopasowujemy do widocznego obszaru
const vv = window.visualViewport
if (vv) {
  const fit = () => {
    const root = document.documentElement
    root.style.setProperty('--vv-h', `${vv.height}px`)
    root.style.setProperty('--vv-top', `${vv.offsetTop}px`)
    root.classList.toggle('kb-open', window.innerHeight - vv.height > 120)
  }
  vv.addEventListener('resize', fit)
  vv.addEventListener('scroll', fit)
  fit()
}

// aplikacja instalowalna (PWA); w trybie deweloperskim service worker tylko by przeszkadzał
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () =>
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) =>
        reg.active?.postMessage({
          cache: performance
            .getEntriesByType('resource')
            .map((r) => r.name)
            .filter((u) => u.startsWith(location.origin)),
        }),
      )
      .catch(() => {}),
  )
}
