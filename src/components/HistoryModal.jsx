import { useState } from 'react'
import { formatData } from '../lib/helpers.js'
import Modal from './Modal.jsx'
import Icon from './Icon.jsx'

export default function HistoryModal({ history, games, onClose, onClear }) {
  const [abertoNaoJogados, setAbertoNaoJogados] = useState(false)
  const [limite, setLimite] = useState(40)
  const byId = new Map(games.map((g) => [g.id, g]))
  const recentes = [...history].sort((a, b) => Date.parse(b.date) - Date.parse(a.date))

  const contagem = new Map()
  for (const h of history) contagem.set(h.gameId, (contagem.get(h.gameId) || 0) + 1)

  const naoJogados = games.filter((g) => !contagem.has(g.id))

  return (
    <Modal wide title="Histórico de partidas" icon="history" onClose={onClose}>
      <div className="modal-body">
        {history.length === 0 ? (
          <div className="history-empty">
            <div className="empty-icon"><Icon name="history" /></div>
            <h3>Nenhuma partida registrada</h3>
            <p>Use <b>Joguei</b> no cartão do jogo para registrar a primeira.</p>
          </div>
        ) : (
          <>
            <h3 className="detail-section">Últimas partidas ({history.length})</h3>
            {recentes.slice(0, limite).map((h, i) => (
              <div className="hist-item" key={i}>
                <div className="hist-top">
                  <b>{byId.get(h.gameId)?.nome || h.nome || 'Jogo removido'}</b>
                  <time dateTime={h.date}>{formatData(h.date)}</time>
                </div>
                <div className="hist-meta">
                  <span className="hist-badge" title="Total de partidas deste jogo">{contagem.get(h.gameId)}×</span>
                  {h.players ? <span className="hist-players" title="Jogadores nesta partida"><Icon name="group" /> {h.players}</span> : null}
                  {h.nota ? <span className="hist-stars" aria-label={`Sua avaliação: ${h.nota}/5`} role="img">
                    {[1, 2, 3, 4, 5].map((n) => <Icon key={n} name="star" filled={n <= h.nota} className={n > h.nota ? 'off' : ''} />)}
                  </span> : null}
                </div>
              </div>
            ))}
            {history.length > limite && <button className="btn btn-outline btn-sm" onClick={() => setLimite(limite + 40)}>Ver mais partidas</button>}
          </>
        )}

        {naoJogados.length > 0 && (
          <div className="collapsible">
            <button
              className="collapsible-head"
              aria-expanded={abertoNaoJogados}
              onClick={() => setAbertoNaoJogados((v) => !v)}
            >
              <Icon name="expand_more" className={abertoNaoJogados ? 'caret open' : 'caret'} />
              Ainda não jogados ({naoJogados.length})
            </button>
            {abertoNaoJogados && (
              <div className="chips">
                {naoJogados.map((g) => (
                  <span className="chip" key={g.id}>{g.nome}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {history.length > 0 && (
        <div className="modal-foot">
          <button className="btn btn-danger btn-sm" onClick={onClear}>
            <Icon name="delete" /> Limpar histórico
          </button>
        </div>
      )}
    </Modal>
  )
}
