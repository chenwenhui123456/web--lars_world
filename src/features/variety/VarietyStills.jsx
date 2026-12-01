import { useState } from 'react'

export function VarietyStills({ stills, active }) {
  const [index, setIndex] = useState(0)
  const [loaded, setLoaded] = useState({})
  const [failed, setFailed] = useState({})
  const available = stills.filter(still => !failed[still.src])
  const current = available[index % Math.max(1, available.length)]
  const visible = Boolean(active && current && loaded[current.src])

  function step(direction) {
    setIndex((index % available.length + direction + available.length) % available.length)
  }

  return <div className="variety-stills" aria-hidden={!active}>
    {available.map(still => <img
      key={still.src}
      className={visible && still === current ? 'is-current' : ''}
      src={still.src}
      alt={still === current ? still.title : ''}
      aria-hidden={!visible || still !== current}
      decoding="async"
      onLoad={() => setLoaded(previous => ({ ...previous, [still.src]: true }))}
      onError={() => setFailed(previous => ({ ...previous, [still.src]: true }))}
    />)}
    {active && available.length > 1 && <div className="variety-still-controls" style={{
      '--still-ratio': current.width / current.height,
    }}>
      <button type="button" onClick={() => step(-1)} aria-label="上一张出演照">‹</button>
      <span aria-live="polite">{index % available.length + 1} / {available.length}</span>
      <button type="button" onClick={() => step(1)} aria-label="下一张出演照">›</button>
    </div>}
  </div>
}
