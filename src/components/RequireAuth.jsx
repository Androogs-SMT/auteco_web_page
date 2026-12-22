import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { apiSession } from '../data/actualizaciones.js'

/** Consulta la sesión del API; si no hay, redirige al login interno. */
export default function RequireAuth({ children }) {
  const [estado, setEstado] = useState('cargando')
  useEffect(() => {
    let vivo = true
    apiSession()
      .then((r) => vivo && setEstado(r.autenticado ? 'ok' : 'no'))
      .catch(() => vivo && setEstado('no'))
    return () => { vivo = false }
  }, [])
  if (estado === 'cargando') return <div className="wrap sec"><p className="muted">Verificando sesión…</p></div>
  if (estado === 'no') return <Navigate to="/actualizaciones/login" replace />
  return children
}
