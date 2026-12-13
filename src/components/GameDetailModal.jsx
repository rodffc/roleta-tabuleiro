import Modal from './Modal.jsx'
import Cover from './Cover.jsx'
import {
  corPlaceholder,
  httpUrl,
  formatJogadores,
  formatTempo,
  formatPreco,
  formatData,
} from '../lib/helpers.js'

export default function GameDetailModal({ game, modo = 'colecao', fav, vezesJogado, onClose, onToggleFav, onPlay, onComprar, onEdit, onDelete }) {
  const ehDesejo = modo === 'desejos'
  const ludopediaUrl = httpUrl(game.ludopediaUrl)

  const linhas = [
    ['Tipo', game.tipo],
    ['Estilo', game.estilo],
    ['Jogadores', formatJogadores(game)],
    ['Duração', formatTempo(game)],
    ['Idade', game.idade],
    ['Ano', game.ano],
    ['Editora', game.editora],
    ['Nota Ludopedia', game.nota_ludopedia != null ? `★ ${Number(game.nota_ludopedia).toFixed(1)}` : null],
    ['Ranking Ludopedia', game.rank_ludopedia != null ? `#${game.rank_ludopedia}` : null],
    ['Preço médio', formatPreco(game.preco)],
    ...(ehDesejo
      ? [['Adicionado em', game.dataInclusao ? formatData(game.dataInclusao) : null]]
      : [['Vezes jogado', vezesJogado > 0 ? `${vezesJogado}×` : 'nunca']]),
  ].filter(([, v]) => v != null && v !== '')

  return (
    <Modal wide title={game.nome} onClose={onClose}>
      <div className="modal-body">
        <div className="detail-top">
          <div className="detail-cover" style={{ '--cover-color': corPlaceholder(game.nome) }}>
            <Cover game={game} lazy={false} />
          </div>
          <div className="detail-info">
            <button
              className={'btn btn-sm ' + (fav ? 'btn-orange' : 'btn-outline')}
              aria-pressed={fav}
              onClick={() => onToggleFav(game.id)}
              style={{ marginBottom: 10 }}
            >
              {fav ? '⭐ Favorito' : '☆ Favoritar'}
            </button>
            <table className="detail-table">
              <tbody>
                {linhas.map(([k, v]) => (
                  <tr key={k}>
                    <th>{k}</th>
                    <td>{v}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {game.descricao && (
          <>
            <h4 className="detail-section">Descrição</h4>
            <p className="detail-desc">{game.descricao}</p>
          </>
        )}

        {game.busca?.length > 0 && (
          <>
            <h4 className="detail-section">Também conhecido por</h4>
            <div className="chips">
              {game.busca.map((b) => (
                <span className="chip" key={b}>{b}</span>
              ))}
            </div>
          </>
        )}

        {ludopediaUrl && (
          <p style={{ marginTop: 14 }}>
            <a href={ludopediaUrl} target="_blank" rel="noreferrer" className="lp-link">
              🔗 Ver na Ludopedia
            </a>
          </p>
        )}
      </div>

      <div className="modal-foot" style={{ justifyContent: 'space-between' }}>
        <button className="btn btn-danger btn-sm" onClick={() => onDelete(game)}>
          {ehDesejo ? '🗑 Remover' : '🗑 Excluir'}
        </button>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-outline btn-sm" onClick={() => onEdit(game)}>✎ Editar</button>
          {ehDesejo ? (
            <button className="btn btn-green btn-sm" onClick={() => onComprar(game)}>✓ Comprei</button>
          ) : (
            <button className="btn btn-green btn-sm" onClick={() => onPlay(game)}>🎲 Joguei</button>
          )}
        </div>
      </div>
    </Modal>
  )
}
