import { MOTOS } from './catalogo.js'

/**
 * ACTUALIZACIONES – overrides de precios y promociones.
 * El panel interno (/actualizaciones) guarda cambios en /data/motos.json vía
 * /api/index.php (PHP en el hosting). Al cargar el sitio se fusionan sobre el
 * catálogo base, sin recompilar. Si el fetch falla, se usan los precios base.
 */

// Copia congelada del catálogo base (para "Restablecer" en el panel).
const BASE = {}
MOTOS.forEach((m) => {
  BASE[m.slug] = {
    nombre: m.nombre,
    versiones: m.versiones.map((v) => ({ precio: v.precio ?? null, bono: v.bono || 0, descuento: v.descuento || 0, promo: v.promo || null })),
  }
})
export const copiaBase = (slug) => BASE[slug]

/** Aplica un override {nombre, versiones:{i:{precio,bono,descuento,promo}}} sobre MOTOS. */
export function aplicarOverride(slug, ov) {
  const m = MOTOS.find((x) => x.slug === slug)
  if (!m || !ov) return
  if (typeof ov.nombre === 'string' && ov.nombre.trim()) m.nombre = ov.nombre
  Object.entries(ov.versiones || {}).forEach(([i, o]) => {
    const v = m.versiones[+i]
    if (!v || !o) return
    if ('precio' in o) v.precio = o.precio
    if ('bono' in o) v.bono = o.bono
    if ('descuento' in o) v.descuento = o.descuento
    if ('promo' in o) v.promo = o.promo
  })
}

/** Devuelve la moto a los valores base del catálogo. */
export function restablecerMoto(slug) {
  const m = MOTOS.find((x) => x.slug === slug)
  const b = BASE[slug]
  if (!m || !b) return
  m.nombre = b.nombre
  b.versiones.forEach((o, i) => {
    const v = m.versiones[i]
    if (v) { v.precio = o.precio; v.bono = o.bono; v.descuento = o.descuento; v.promo = o.promo }
  })
}

/** Carga /data/motos.json y fusiona los overrides. Llamar antes del render. */
export async function cargarActualizaciones() {
  try {
    const r = await fetch('/data/motos.json', { cache: 'no-store' })
    if (!r.ok) return
    const d = await r.json()
    if (d && typeof d === 'object') Object.entries(d).forEach(([slug, ov]) => aplicarOverride(slug, ov))
  } catch { /* sin overrides: el sitio usa los precios base */ }
}

/* ---- Cliente del API (mismo origen + token CSRF) ---- */
let csrf = ''
export const getCsrf = () => csrf

async function req(action, body) {
  let r
  try {
    r = await fetch(`/api/index.php?action=${action}`, {
      method: body ? 'POST' : 'GET',
      credentials: 'same-origin',
      headers: { 'X-CSRF-Token': csrf, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor.')
  }
  let d
  try {
    d = await r.json()
  } catch {
    throw new Error('El servidor no devolvió JSON. Revisa que PHP esté habilitado en el hosting.')
  }
  if (d && d.csrf) csrf = d.csrf
  if (!r.ok) {
    const e = new Error((d && d.error) || `Error ${r.status}`)
    e.status = r.status
    throw e
  }
  return d
}

export const apiSession = () => req('session')
export const apiLogin = (usuario, clave) => req('login', { usuario, clave })
export const apiLogout = () => req('logout', {})
export const apiGuardar = (slug, nombre, versiones) => req('guardar', { slug, nombre, versiones })
export const apiRestablecer = (slug) => req('restablecer', { slug })
