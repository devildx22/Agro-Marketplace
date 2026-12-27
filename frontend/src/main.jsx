import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Member-1, Rifat (Module 3A - Leaflet CSS Import)
import 'leaflet/dist/leaflet.css'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
