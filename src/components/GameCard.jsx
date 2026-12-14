import Cover from './Cover.jsx'
import Icon from './Icon.jsx'
import {
  corPlaceholder,
  formatJogadores,
  formatTempo,
  formatPreco,
  formatData,
} from '../lib/helpers.js'

export default function GameCard({ game, modo = 'colecao', fav, onToggleFav, onPlay, onComprar, onEdit, onDelete, onOpen }) {
  const ehDesejo = modo === 'desejos'
  const ehExpansao = /expans/i.test(game.tipo || '')
  const preco = formatPreco(game.preco)

  return (
    <article className="card">
      <div className="thumb" style={{ '--cover-color': corPlaceholder(game.nome) }}>
        {game.nota_ludopedia != null && (
          <span className="nota" title="Nota Ludopedia">
            <Icon name="star" filled /> {Number(game.nota_ludopedia).toFixed(1)}
          </span>
        )}
        <button
          className="fav-star"
          aria-label={'Favoritar ' + game.nome}
          aria-pressed={fav}
          onClick={() => onToggleFav(game.id)}
        >
          <Icon name="star" filled={fav} />
        </button>
        <Cover game={game} />
      </div>

      <div className="card-body">
        <h3 className="card-title">
          <button className="card-open" onClick={() => onOpen(game)}>{game.nome}</button>
          {ehExpansao && <span className="exp-tag">Expansão</span>}
        </h3>
        {game.estilo && <div className="estilo">{game.estilo}</div>}

        <div className="meta">
          <span title="Jogadores"><Icon name="group" /> {formatJogadores(game)}</span>
          <span title="Duração"><Icon name="schedule" /> {formatTempo(game)}</span>
          {game.idade && <span title="Idade recomendada">{game.idade}</span>}
          {game.ano && <span title="Ano"><Icon name="calendar_today" /> {game.ano}</span>}
          {preco && (
            <span title="Preço médio" className="preco">{preco}</span>
          )}
          {ehDesejo && game.dataInclusao && (
            <span title="Adicionado à lista de desejos">{formatData(game.dataInclusao)}</span>
          )}
        </div>

        {game.descricao && <p className="desc">{game.descricao}</p>}

        <div className="card-foot">
          {game.rank_ludopedia != null && <span className="rank" title="Ranking Ludopedia">#{game.rank_ludopedia}</span>}
          {ehDesejo ? (
            <button className="btn btn-sm btn-soft card-main-action" onClick={() => onComprar(game)} title="Marcar como comprado">
              <Icon name="check" /> Comprei
            </button>
          ) : (
            <button className="btn btn-sm btn-soft card-main-action" onClick={() => onPlay(game)} title="Registrar partida">
              <Icon name="casino" /> Joguei
            </button>
          )}
          <button className="icon-btn" onClick={() => onEdit(game)} title="Editar jogo" aria-label={'Editar ' + game.nome}>
            <Icon name="edit" />
          </button>
          <button className="icon-btn del" onClick={() => onDelete(game)} title={ehDesejo ? 'Remover dos desejos' : 'Excluir'} aria-label={(ehDesejo ? 'Remover ' : 'Excluir ') + game.nome}>
            <Icon name="delete" />
          </button>
        </div>
      </div>
    </article>
  )
}
