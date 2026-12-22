import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/archivo/600.css'
import '@fontsource/archivo/700.css'
import '@fontsource/archivo/800.css'
import '@fontsource/archivo/900.css'
import './styles/global.css'
import App from './App.jsx'
import { cargarActualizaciones } from './data/actualizaciones.js'

// Fusiona los overrides guardados por el panel antes de pintar el sitio.
cargarActualizaciones().finally(() => {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode><BrowserRouter><App /></BrowserRouter></React.StrictMode>
  )
})
