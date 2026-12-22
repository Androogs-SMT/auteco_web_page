import { pesos, finalDe } from '../utils/catalogo.js'

/** Bloque de precio: lista tachada + precio final con bono/descuento. */
export default function Precio({ v, desde = false, grande = false }) {
  const f = finalDe(v)
  return (
    <div className={`precio ${grande ? 'precio--xl' : ''}`}>
      {f != null && v.precio > f && <s>{pesos(v.precio)}</s>}
      <strong>{desde && <small>Desde </small>}{pesos(f)}{f ? '*' : ''}</strong>
    </div>
  )
}
