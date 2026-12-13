import Cover from './Cover.jsx'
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
        <button
          className="fav-star"
          aria-label={'Favoritar ' + game.nome}
          aria-pressed={fav}
          onClick={() => onToggleFav(game.id)}
        >
          {fav ? '★' : '☆'}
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
          <span title="Jogadores">👥 {formatJogadores(game)}</span>
          <span title="Duração">⏱ {formatTempo(game)}</span>
          {game.idade && <span title="Idade recomendada">{game.idade}</span>}
          {game.ano && <span title="Ano">📅 {game.ano}</span>}
          {preco && (
            <span title="Preço médio" className="preco">{preco}</span>
          )}
          {ehDesejo && game.dataInclusao && (
            <span title="Adicionado à lista de desejos">📌 {formatData(game.dataInclusao)}</span>
          )}
        </div>

        {game.descricao && <p className="desc">{game.descricao}</p>}

        <div className="card-foot">
          {game.nota_ludopedia != null && (
            <span className="nota" title="Nota Ludopedia">
              ★ {Number(game.nota_ludopedia).toFixed(1)}
            </span>
          )}
          {game.rank_ludopedia != null && <span className="rank">#{game.rank_ludopedia}</span>}
          <span className="spacer" />
          {ehDesejo ? (
            <button className="icon-btn comprar" onClick={() => onComprar(game)} title="Marcar como comprado">
              ✓ Comprei
            </button>
          ) : (
            <button className="icon-btn play-action" onClick={() => onPlay(game)} title="Registrar partida">
              Joguei
            </button>
          )}
          <button className="icon-btn" onClick={() => onEdit(game)} title="Editar jogo" aria-label={'Editar ' + game.nome}>
            ✎
          </button>
          <button className="icon-btn del" onClick={() => onDelete(game)} title={ehDesejo ? 'Remover dos desejos' : 'Excluir'} aria-label={(ehDesejo ? 'Remover ' : 'Excluir ') + game.nome}>
            🗑
          </button>
        </div>
      </div>
    </article>
  )
}
