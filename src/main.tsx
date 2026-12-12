import '@fontsource-variable/assistant'
import '@fontsource-variable/frank-ruhl-libre'
import '@fontsource-variable/urbanist'
import '@fontsource/marcellus'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import './interactions.css'
import './a11y.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
