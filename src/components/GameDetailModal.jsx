import Modal from './Modal.jsx'
import Cover from './Cover.jsx'
import Icon from './Icon.jsx'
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
    ['Ano', game.ano],
    ['Editora', game.editora],
    ['Nota Ludopedia', game.nota_ludopedia != null ? Number(game.nota_ludopedia).toFixed(1) : null],
    ['Ranking Ludopedia', game.rank_ludopedia != null ? `#${game.rank_ludopedia}` : null],
    ['Preço médio', formatPreco(game.preco)],
    ...(ehDesejo
      ? [['Adicionado em', game.dataInclusao ? formatData(game.dataInclusao) : null]]
      : [['Vezes jogado', vezesJogado > 0 ? `${vezesJogado}×` : 'nunca']]),
  ].filter(([, v]) => v != null && v !== '')

  return (
    <Modal wide title={game.nome} onClose={onClose}>
      <div className="modal-body detail-body">
        <div className="detail-top">
          <div className="detail-cover" style={{ '--cover-color': corPlaceholder(game.nome) }}>
            <Cover game={game} lazy={false} />
          </div>
          <div className="detail-info">
            <div className="detail-quick">
              <span><Icon name="group" /> <b>{formatJogadores(game)}</b><small>Jogadores</small></span>
              <span><Icon name="schedule" /> <b>{formatTempo(game)}</b><small>Duração</small></span>
              {game.idade && <span><b>{game.idade}</b><small>Idade</small></span>}
            </div>
            <button className={'btn btn-sm ' + (fav ? 'btn-soft' : 'btn-outline')}
              aria-pressed={fav} onClick={() => onToggleFav(game.id)}>
              <Icon name="star" filled={fav} /> {fav ? 'Favorito' : 'Favoritar'}
            </button>
          </div>
        </div>

        <dl className="detail-table">
          {linhas.map(([k, v]) => (
            <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
          ))}
        </dl>

        {game.descricao && (
          <>
            <h3 className="detail-section">Descrição</h3>
            <p className="detail-desc">{game.descricao}</p>
          </>
        )}

        {game.busca?.length > 0 && (
          <>
            <h3 className="detail-section">Também conhecido por</h3>
            <div className="chips">
              {game.busca.map((b) => (
                <span className="chip" key={b}>{b}</span>
              ))}
            </div>
          </>
        )}

        {ludopediaUrl && (
          <p className="detail-external">
            <a href={ludopediaUrl} target="_blank" rel="noreferrer" className="lp-link">
              Ver na Ludopedia <Icon name="open_in_new" />
            </a>
          </p>
        )}
      </div>

      <div className="modal-foot detail-foot">
        <button className="btn btn-danger btn-sm" onClick={() => onDelete(game)}>
          <Icon name="delete" /> {ehDesejo ? 'Remover' : 'Excluir'}
        </button>
        <div className="action-row">
          <button className="btn btn-outline btn-sm" onClick={() => onEdit(game)}><Icon name="edit" /> Editar</button>
          {ehDesejo ? (
            <button className="btn btn-primary btn-sm" onClick={() => onComprar(game)}><Icon name="check" /> Comprei</button>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={() => onPlay(game)}><Icon name="casino" /> Joguei</button>
          )}
        </div>
      </div>
    </Modal>
  )
}
