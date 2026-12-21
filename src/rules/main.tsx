import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import { Rules } from './Rules'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Rules />
  </StrictMode>,
)
