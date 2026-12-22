import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { apiLogin, apiSession } from '../../data/actualizaciones.js'
import PageHead from '../../components/PageHead.jsx'
import { IconArrow, IconShield } from '../../components/Icons.jsx'

export default function Login() {
  const nav = useNavigate()
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [err, setErr] = useState('')
  const [carg, setCarg] = useState(false)

  // Captura el token CSRF; si ya hay sesión, entra directo al panel.
  useEffect(() => {
    apiSession()
      .then((r) => { if (r.autenticado) nav('/actualizaciones/panel', { replace: true }) })
      .catch((e) => setErr(e.message))
  }, [nav])

  const entrar = async (e) => {
    e.preventDefault()
    if (carg) return
    setErr('')
    setCarg(true)
    try {
      await apiLogin(usuario.trim(), clave)
      nav('/actualizaciones/panel', { replace: true })
    } catch (x) {
      if (x.status === 429) setErr('Demasiados intentos. Espera unos minutos e intenta de nuevo.')
      else if (x.status === 401) setErr('Usuario o contraseña incorrectos.')
      else setErr(x.message || 'No se pudo conectar con el servidor.')
      setCarg(false)
    }
  }

  return (
    <>
      <PageHead kicker="Uso interno" title="Actualizaciones" crumbs={[{ label: 'Actualizaciones' }]}>
        <p>Panel interno de precios y promociones. Acceso solo para personal autorizado.</p>
      </PageHead>
      <section className="sec">
        <div className="wrap adm__login">
          <form className="form" onSubmit={entrar}>
            <span className="adm__ic"><IconShield width="26" height="26" /></span>
            <h3 className="form__t">Acceso interno</h3>
            <p className="form__s">Ingresa con las credenciales del concesionario.</p>
            <div className="form__g">
              <label className="fld fld--full">
                <span>Usuario *</span>
                <input type="text" required autoComplete="username" value={usuario} onChange={(e) => setUsuario(e.target.value)} />
              </label>
              <label className="fld fld--full">
                <span>Contraseña *</span>
                <input type="password" required autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} />
              </label>
            </div>
            {err && <p className="msg msg--err">{err}</p>}
            <button type="submit" className="btn btn--blue btn--block" disabled={carg}>
              {carg ? 'Verificando…' : 'Ingresar'}
            </button>
            <Link className="link adm__volver" to="/"><IconArrow width="14" style={{ transform: 'rotate(180deg)' }} /> Volver al inicio</Link>
          </form>
        </div>
      </section>
    </>
  )
}
