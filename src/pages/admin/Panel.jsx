import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MOTOS } from '../../data/catalogo.js'
import { apiGuardar, apiLogout, apiRestablecer, aplicarOverride, copiaBase, restablecerMoto } from '../../data/actualizaciones.js'
import { getMarca, getCategoria, finalDe, pesos } from '../../utils/catalogo.js'
import MotoImagen from '../../components/MotoImagen.jsx'
import { IconSearch, IconTag, IconCheck } from '../../components/Icons.jsx'

const soloDigitos = (s) => String(s).replace(/\D/g, '')

/** Borrador del formulario a partir de los valores vigentes de la moto. */
const init = (m) => ({
  nombre: m.nombre,
  versiones: m.versiones.map((v) => ({
    precio: v.precio == null ? '' : String(v.precio),
    aplicaBono: (v.bono || 0) > 0,
    bono: v.bono ? String(v.bono) : '',
    aplicaDesc: (v.descuento || 0) > 0,
    descuento: v.descuento ? String(v.descuento) : '',
    soat: /soat/i.test(v.promo || ''),
    matricula: /matr[ií]cula/i.test(v.promo || ''),
  })),
})

function AdminCard({ moto, onSesionCaida }) {
  const [d, setD] = useState(() => init(moto))
  const [msg, setMsg] = useState(null)   // { ok, t }
  const [carg, setCarg] = useState('')
  const marca = getMarca(moto.marca)

  const setV = (i, k, val) => setD((x) => ({
    ...x,
    versiones: x.versiones.map((v, j) => (j === i ? { ...v, [k]: val } : v)),
  }))

  /** Valida y arma el payload {i:{precio,bono,descuento}}; null si hay error. */
  const armar = () => {
    const versiones = {}
    for (let i = 0; i < d.versiones.length; i++) {
      const v = d.versiones[i]
      const precio = v.precio === '' ? null : +v.precio
      if (precio !== null && (precio > 300000000)) return { error: `Precio fuera de rango en «${moto.versiones[i].nombre}» (máx. $300.000.000)` }
      const bono = v.aplicaBono ? +(v.bono || 0) : 0
      if (bono > 100000000) return { error: `Bono fuera de rango en «${moto.versiones[i].nombre}» (máx. $100.000.000)` }
      const descuento = v.aplicaDesc ? +(v.descuento || 0) : 0
      if (descuento > 100) return { error: `El descuento en «${moto.versiones[i].nombre}» no puede superar 100 %` }
      if (v.aplicaBono && !v.bono) return { error: `Escribe el valor del bono en «${moto.versiones[i].nombre}»` }
      if (v.aplicaDesc && !v.descuento) return { error: `Escribe el % de descuento en «${moto.versiones[i].nombre}»` }
      const promo = [v.soat && 'SOAT', v.matricula && 'matrícula'].filter(Boolean).join(' + ') || null
      versiones[i] = { precio, bono, descuento, promo }
    }
    const nombre = d.nombre.trim()
    if (nombre.length < 2 || nombre.length > 80) return { error: 'El nombre del modelo debe tener entre 2 y 80 caracteres' }
    return { nombre, versiones }
  }

  const fallo = (e) => {
    if (e.status === 401) { onSesionCaida(); return }
    setMsg({ ok: false, t: e.message || 'No se pudo guardar' })
  }

  const guardar = async () => {
    const p = armar()
    if (p.error) { setMsg({ ok: false, t: p.error }); return }
    setCarg('guardar'); setMsg(null)
    try {
      await apiGuardar(moto.slug, p.nombre, p.versiones)
      aplicarOverride(moto.slug, { nombre: p.nombre, versiones: p.versiones })
      setMsg({ ok: true, t: 'Guardado · ya visible en el sitio' })
    } catch (e) { fallo(e) }
    setCarg('')
  }

  const restablecer = async () => {
    setCarg('rest'); setMsg(null)
    try {
      await apiRestablecer(moto.slug)
      restablecerMoto(moto.slug)
      setD(init(moto))
      setMsg({ ok: true, t: 'Volvió a los precios de lista' })
    } catch (e) { fallo(e) }
    setCarg('')
  }

  return (
    <article className="adm__card" style={{ '--b': marca.color }}>
      <div className="adm__foto">
        <span className="adm__tag">{marca.nombre} · {getCategoria(moto.categoria).nombre}</span>
        <MotoImagen moto={moto} />
      </div>
      <div className="adm__body">
        <label className="fld"><span>Modelo</span>
          <input value={d.nombre} maxLength={80} onChange={(e) => setD((x) => ({ ...x, nombre: e.target.value }))} />
        </label>
        {moto.versiones.map((v, i) => {
          const dv = d.versiones[i]
          const pv = {
            precio: dv.precio === '' ? null : +dv.precio,
            bono: dv.aplicaBono ? +(dv.bono || 0) : 0,
            descuento: dv.aplicaDesc ? +(dv.descuento || 0) : 0,
          }
          const final = finalDe(pv)
          return (
            <div className="adm__ver" key={v.ref || i}>
              <div className="adm__verHead"><b>{v.nombre}</b><span className="adm__pub"><small>Público</small><strong>{pesos(final)}</strong></span></div>
              <label className="fld"><span>Precio ($) <em>vacío = consulta</em></span>
                <input inputMode="numeric" placeholder={copiaBase(moto.slug)?.versiones[i]?.precio ?? ''} value={dv.precio}
                  onChange={(e) => setV(i, 'precio', soloDigitos(e.target.value))} />
              </label>
              <div className="adm__opts">
                <label className="chk"><input type="checkbox" checked={dv.aplicaBono} onChange={(e) => setV(i, 'aplicaBono', e.target.checked)} /> Aplica bono</label>
                {dv.aplicaBono && (
                  <label className="fld adm__money"><span>$</span>
                    <input inputMode="numeric" placeholder="300000" value={dv.bono} onChange={(e) => setV(i, 'bono', soloDigitos(e.target.value))} />
                  </label>
                )}
              </div>
              <div className="adm__opts">
                <label className="chk"><input type="checkbox" checked={dv.aplicaDesc} onChange={(e) => setV(i, 'aplicaDesc', e.target.checked)} /> Aplica descuento</label>
                {dv.aplicaDesc && (
                  <label className="fld adm__money"><span>%</span>
                    <input inputMode="numeric" placeholder="10" value={dv.descuento} onChange={(e) => setV(i, 'descuento', soloDigitos(e.target.value))} />
                  </label>
                )}
              </div>
              <div className="adm__opts">
                <label className="chk"><input type="checkbox" checked={dv.soat} onChange={(e) => setV(i, 'soat', e.target.checked)} /> SOAT gratis</label>
                <label className="chk"><input type="checkbox" checked={dv.matricula} onChange={(e) => setV(i, 'matricula', e.target.checked)} /> Matrícula gratis</label>
              </div>
            </div>
          )
        })}
        {msg && <p className={`msg ${msg.ok ? 'msg--ok' : 'msg--err'}`}>{msg.ok && <IconCheck width="15" />} {msg.t}</p>}
        <div className="adm__acc">
          <button className="btn btn--blue btn--sm" onClick={guardar} disabled={!!carg}>{carg === 'guardar' ? 'Guardando…' : 'Guardar cambios'}</button>
          <button className="btn btn--ghost btn--sm" onClick={restablecer} disabled={!!carg}>{carg === 'rest' ? 'Restableciendo…' : 'Restablecer'}</button>
        </div>
      </div>
    </article>
  )
}

export default function Panel() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const t = q.trim().toLowerCase()
  const lista = MOTOS.filter((m) => `${getMarca(m.marca).nombre} ${m.nombre}`.toLowerCase().includes(t))
  const salir = async () => { try { await apiLogout() } catch { /* sesión ya cerrada */ } nav('/actualizaciones/login', { replace: true }) }

  return (
    <>
      <section className="ph">
        <div className="wrap">
          <div className="ph__in">
            <div>
              <span className="kicker">Uso interno</span>
              <h1 className="t-h1">Precios y promociones</h1>
              <div className="ph__lead"><p>Los cambios se publican al instante en el sitio, sin recompilar. Precio vacío = «Consulta el precio».</p></div>
            </div>
            <div className="adm__top">
              <label className="sbox"><IconSearch width="18" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar modelo" aria-label="Buscar modelo" /></label>
              <Link to="/" className="btn btn--line-blue btn--sm">Ver sitio</Link>
              <button className="btn btn--red btn--sm" onClick={salir}>Cerrar sesión</button>
            </div>
          </div>
        </div>
      </section>
      <section className="sec sec--tight">
        <div className="wrap">
          <p className="adm__n"><IconTag width="15" /> {lista.length} {lista.length === 1 ? 'modelo' : 'modelos'}</p>
          <div className="adm__grid">
            {lista.map((m) => <AdminCard key={m.slug} moto={m} onSesionCaida={() => nav('/actualizaciones/login', { replace: true })} />)}
            {!lista.length && <div className="empty"><p>Sin resultados para “{q}”.</p></div>}
          </div>
        </div>
      </section>
    </>
  )
}
