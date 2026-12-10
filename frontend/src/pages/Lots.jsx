import { useState, useEffect, useMemo } from 'react'
import { api, errorMessage } from '../services/api'
import { useToken } from '../services/useToken'
import { fmtDate } from '../utils/format'

const lotTag = (n) => (n ? `Lote ${String(n).padStart(2, '0')}` : '—')

// Inventario en bodega. Los lotes no se crean a mano: nacen al registrar una
// entrada y se descuentan con las salidas.
export default function Lots() {
  const getToken = useToken()
  const [lots, setLots] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState('product') // product | lot
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState({})

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const token = await getToken()
        const res = await api.getLots(token, true)
        if (vivo) setLots(res.data || [])
      } catch (e) {
        console.error(e)
        if (vivo) setError(errorMessage(e))
      } finally {
        if (vivo) setLoading(false)
      }
    })()
    return () => { vivo = false }
  }, [getToken])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return lots
    return lots.filter((l) =>
      [l.productBase?.name, l.classification?.name, l.farmer?.name, l.farmer?.lastName]
        .some((v) => (v || '').toLowerCase().includes(q)))
  }, [lots, search])

  // Agrupa: producto -> clasificacion -> lotes
  const groups = useMemo(() => {
    const map = new Map()
    for (const l of filtered) {
      const name = l.productBase?.name || 'Sin producto'
      if (!map.has(name)) map.set(name, { name, total: 0, classes: new Map() })
      const g = map.get(name)
      const qty = Number(l.quantity || 0)
      g.total += qty
      const cName = l.classification?.name || 'Sin clasificación'
      if (!g.classes.has(cName)) g.classes.set(cName, { name: cName, total: 0, lots: [] })
      const c = g.classes.get(cName)
      c.total += qty
      c.lots.push(l)
    }
    return [...map.values()].sort((a, b) => b.total - a.total)
  }, [filtered])

  const totalBultos = filtered.reduce((s, l) => s + Number(l.quantity || 0), 0)
  const maxTotal = Math.max(1, ...groups.map((g) => g.total))
  const toggle = (name) => setOpen((o) => ({ ...o, [name]: !o[name] }))

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Inventario en bodega</h1>
          <p>Lo que hay ahora mismo. Se actualiza solo con cada entrada y salida.</p>
        </div>
      </div>

      {error && <div className="alert alert-error" onClick={() => setError('')}>⚠ {error}</div>}

      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="kpi kpi-green"><div className="kpi-label">Total en bodega</div><div className="kpi-value">{totalBultos} bultos</div></div>
        <div className="kpi kpi-blue"><div className="kpi-label">Productos</div><div className="kpi-value">{groups.length}</div></div>
        <div className="kpi kpi-earth"><div className="kpi-label">Lotes con existencias</div><div className="kpi-value">{filtered.length}</div></div>
      </div>

      <div className="toolbar">
        <input type="search" className="search-input" placeholder="Buscar producto, clasificación o cosechero"
               value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="segmented">
          <button className={view === 'product' ? 'active' : ''} onClick={() => setView('product')}>Por producto</button>
          <button className={view === 'lot' ? 'active' : ''} onClick={() => setView('lot')}>Por lote</button>
        </div>
      </div>

      {loading ? (
        <div className="card"><div className="card-body"><div className="empty-state">
          <div className="loading-spinner" style={{ borderTopColor: '#38a15c', width: 32, height: 32 }} /></div></div></div>
      ) : filtered.length === 0 ? (
        <div className="card"><div className="card-body"><div className="empty-state">
          <h3>{lots.length ? 'Sin resultados' : 'No hay existencias en bodega'}</h3>
          <p>{lots.length ? 'Prueba con otra búsqueda.' : 'Registra una entrada y aparecerá aquí automáticamente.'}</p>
        </div></div></div>
      ) : view === 'product' ? (
        <div className="stock-list">
          {groups.map((g) => (
            <div key={g.name} className="card stock-card">
              <button className="stock-head" onClick={() => toggle(g.name)}>
                <div className="stock-title">
                  <strong>{g.name}</strong>
                  <span className="muted">{[...g.classes.values()].length} clasificación(es)</span>
                </div>
                <div className="stock-total"><strong>{g.total}</strong> bultos <span className="chev">{open[g.name] ? '▾' : '▸'}</span></div>
              </button>
              <div className="bar-track" style={{ margin: '0 20px 14px' }}>
                <div className="bar-fill" style={{ width: `${(g.total / maxTotal) * 100}%` }} />
              </div>
              {open[g.name] && (
                <div className="stock-detail">
                  {[...g.classes.values()].sort((a, b) => b.total - a.total).map((c) => (
                    <div key={c.name} className="class-block">
                      <div className="class-head"><span>{c.name}</span><strong>{c.total} bultos</strong></div>
                      {c.lots.map((l) => (
                        <div key={l.id} className="lot-row">
                          <span className="tag tag-green">{lotTag(l.lotNumber)}</span>
                          <span className="lot-farmer">{l.farmer ? `${l.farmer.name} ${l.farmer.lastName}` : '—'}</span>
                          <span className="muted">{fmtDate(l.entryDate)}</span>
                          <strong>{Number(l.quantity)}</strong>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr><th>Lote</th><th>Producto</th><th>Clasificación</th><th>Cosechero</th><th>Última entrada</th><th style={{ textAlign: 'right' }}>Disponible</th></tr>
              </thead>
              <tbody>
                {filtered.map((l) => (
                  <tr key={l.id}>
                    <td><span className="tag tag-green">{lotTag(l.lotNumber)}</span></td>
                    <td><strong>{l.productBase?.name || '—'}</strong></td>
                    <td>{l.classification?.name || '—'}</td>
                    <td>{l.farmer ? `${l.farmer.name} ${l.farmer.lastName}` : '—'}</td>
                    <td>{fmtDate(l.entryDate)}</td>
                    <td style={{ textAlign: 'right' }}><strong>{Number(l.quantity)} bultos</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
