import "@fontsource-variable/playfair-display";
import "@fontsource-variable/source-sans-3";
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import './styles/heritage.css'
import './styles/patient.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
