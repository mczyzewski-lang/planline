import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// aplikacja instalowalna (PWA); w trybie deweloperskim service worker tylko by przeszkadzał
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => 
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => reg.active?.postMessage({ cache: performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin)) }))
      .catch(() => {}),
  )
}
