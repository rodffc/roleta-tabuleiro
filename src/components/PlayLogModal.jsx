import { useState } from 'react'
import { corPlaceholder, formatJogadores } from '../lib/helpers.js'
import Modal from './Modal.jsx'
import Icon from './Icon.jsx'
import Cover from './Cover.jsx'

export default function PlayLogModal({ game, onClose, onConfirm }) {
  const sugestao = Math.min(game.jogadores_min || game.jogadores_max || 2, 99)
  const [qtd, setQtd] = useState(sugestao)
  const [nota, setNota] = useState(0) // avaliação 0-5
  const [hover, setHover] = useState(0)

  const min = game.jogadores_min || game.jogadores_max || 1
  const max = game.jogadores_max || game.jogadores_min || 8
  const opcoes = []
  for (let n = min; n <= Math.min(max, min + 11, 99); n++) opcoes.push(n)

  function confirmar(e) {
    e.preventDefault()
    const n = Number(qtd)
    if (Number.isInteger(n) && n >= 1 && n <= 99) onConfirm(game, n, nota || null)
  }

  return (
    <Modal title="Registrar partida" icon="casino" onClose={onClose}>
      <form className="modal-form" onSubmit={confirmar}>
        <div className="modal-body">
          <div className="play-summary">
            <div className="winner-cover" style={{ '--cover-color': corPlaceholder(game.nome) }}>
              <Cover game={game} lazy={false} />
            </div>
            <div><b>{game.nome}</b><span><Icon name="group" /> {formatJogadores(game)} jogadores</span></div>
          </div>
          <div className="form-row">
            <label htmlFor="partida-jogadores">Com quantas pessoas você jogou? (incluindo você)</label>
            <div className="chips player-options">
              {opcoes.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={'chip' + (Number(qtd) === n ? ' active' : '')}
                  aria-pressed={Number(qtd) === n}
                  onClick={() => setQtd(n)}
                >
                  {n}
                </button>
              ))}
            </div>
            <input
              id="partida-jogadores"
              required
              type="number"
              min="1"
              max="99"
              value={qtd}
              onChange={(e) => setQtd(e.target.value)}
            />
          </div>

          <div className="form-row">
            <span id="partida-nota" className="field-label">Sua avaliação (opcional)</span>
            <div className="star-rate" role="group" aria-labelledby="partida-nota" onMouseLeave={() => setHover(0)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={'star' + ((hover || nota) >= n ? ' on' : '')}
                  onMouseEnter={() => setHover(n)}
                  onClick={() => setNota(nota === n ? 0 : n)}
                  aria-label={`${n} estrela(s)`}
                  aria-pressed={nota === n}
                >
                  <Icon name="star" filled={(hover || nota) >= n} />
                </button>
              ))}
              <span className="star-val">{nota ? `${nota}/5` : '—'}</span>
            </div>
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary">
            <Icon name="check" /> Registrar
          </button>
        </div>
      </form>
    </Modal>
  )
}
