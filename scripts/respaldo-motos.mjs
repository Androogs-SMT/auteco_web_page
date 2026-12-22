/**
 * Respalda los overrides de precios del sitio en producción.
 * Corre ANTES de desplegar: así tienes copia de los bonos/descuentos
 * guardados desde el panel /actualizaciones.
 *
 * Uso:   npm run respaldo:precios -- https://tudominio.com
 *        SITE_URL=https://tudominio.com npm run respaldo:precios
 *
 * Guarda el archivo en backups/motos-<fecha>.json
 * Para restaurar: sube ese archivo como data/motos.json en el servidor.
 */
import { mkdirSync, writeFileSync } from 'node:fs'

const base = (process.argv[2] || process.env.SITE_URL || '').replace(/\/+$/, '')
if (!base) {
  console.error('Falta la URL del sitio.\nUso: npm run respaldo:precios -- https://tudominio.com')
  process.exit(1)
}

const url = `${base}/data/motos.json`
const r = await fetch(url, { cache: 'no-store' })
if (r.status === 404) {
  console.log('El sitio aún no tiene overrides (data/motos.json no existe). Nada que respaldar.')
  process.exit(0)
}
if (!r.ok) {
  console.error(`Error ${r.status} descargando ${url}`)
  process.exit(1)
}
const d = await r.json()
const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')
mkdirSync('backups', { recursive: true })
const f = `backups/motos-${stamp}.json`
writeFileSync(f, JSON.stringify(d, null, 2) + '\n')
console.log(`Respaldo guardado en ${f} — ${Object.keys(d).length} modelo(s) con overrides.`)
