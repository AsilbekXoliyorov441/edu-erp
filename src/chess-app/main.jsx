import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './chess.css'
import { ChessApp } from './ChessApp'

document.documentElement.dataset.theme = 'dark'
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ChessApp />
  </StrictMode>,
)

// Installable app: a service worker that serves the app shell when offline.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/chess/sw.js', { scope: '/chess/' }).catch(() => {}))
}
