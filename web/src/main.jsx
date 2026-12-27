import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import '@fontsource-variable/geist-mono'
import './styles/global.css'
import App from './App.jsx'
import { SessionProvider } from './lib/session.jsx'
import { AdminStoreProvider } from './lib/adminStore.jsx'
import { loadCatalogue } from './lib/catalogue.js'

// The shareable single-file preview has no server behind it, so it keeps the route in memory.
const Router = import.meta.env.VITE_ROUTER === 'memory' ? MemoryRouter : BrowserRouter

await loadCatalogue()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Router>
      <SessionProvider>
        <AdminStoreProvider>
          <App />
        </AdminStoreProvider>
      </SessionProvider>
    </Router>
  </StrictMode>,
)
