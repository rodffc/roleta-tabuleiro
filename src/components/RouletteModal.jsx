import { useEffect, useState } from 'react'
import { corPlaceholder, formatJogadores, formatTempo } from '../lib/helpers.js'
import Modal from './Modal.jsx'
import Cover from './Cover.jsx'
import Icon, { AppMark } from './Icon.jsx'

export default function RouletteModal({ pool, onClose, onSelect, ehDesejo }) {
  const [rodada, setRodada] = useState(0)

  return (
    <Modal title="Roleta de jogos" icon="shuffle" onClose={onClose}>
      <Sorteio
        key={rodada}
        pool={pool}
        onSelect={onSelect}
        ehDesejo={ehDesejo}
        onRepetir={() => setRodada((n) => n + 1)}
      />
    </Modal>
  )
}

function Sorteio({ pool, onSelect, ehDesejo, onRepetir }) {
  const [atual, setAtual] = useState(pool[0])
  const [vencedor, setVencedor] = useState(null)

  useEffect(() => {
    const aleatorio = () => pool[Math.floor(Math.random() * pool.length)]
    const escolhido = aleatorio()
    if (pool.length === 1 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVencedor(escolhido)
      return
    }
    let timer
    let delay = 60
    let elapsed = 0
    function tick() {
      elapsed += delay
      if (elapsed >= 2200) {
        setVencedor(escolhido)
        return
      }
      setAtual(aleatorio())
      delay *= 1.12
      timer = setTimeout(tick, delay)
    }
    timer = setTimeout(tick, delay)
    return () => clearTimeout(timer)
  }, [pool])

  return (
    <div className="modal-body roulette-stage">
      {vencedor ? (
        <>
          <div className="winner-card" role="status">
            <div className="winner-cover" style={{ '--cover-color': corPlaceholder(vencedor.nome) }}>
              <Cover game={vencedor} lazy={false} />
            </div>
            <div>
              <h3>{vencedor.nome}</h3>
              {vencedor.estilo && <p>{vencedor.estilo}</p>}
              <div className="meta winner-meta">
                <span title="Jogadores"><Icon name="group" /> {formatJogadores(vencedor)}</span>
                <span title="Duração"><Icon name="schedule" /> {formatTempo(vencedor)}</span>
                {vencedor.nota_ludopedia != null && <span title="Nota Ludopedia"><Icon name="star" filled /> {vencedor.nota_ludopedia.toFixed(1)}</span>}
              </div>
            </div>
          </div>
          <div className="roulette-actions">
            <button className="btn btn-primary" onClick={() => onSelect(vencedor)}>
              <Icon name={ehDesejo ? 'favorite' : 'casino'} />
              {ehDesejo ? 'Ver jogo sorteado' : 'Registrar partida'}
            </button>
            {pool.length > 1 && <button className="btn btn-outline" onClick={onRepetir}><Icon name="shuffle" /> Girar de novo</button>}
          </div>
        </>
      ) : (
        <>
          <AppMark className="rolling-mark" />
          <div className="reel" aria-hidden="true"><div className="reel-name">{atual.nome}</div></div>
          <p className="roulette-status" role="status">Sorteando entre {pool.length} jogos…</p>
        </>
      )}
    </div>
  )
}
