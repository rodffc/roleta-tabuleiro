import { useEffect, useMemo, useRef, useState } from 'react'
import GameCard from './components/GameCard.jsx'
import Filters from './components/Filters.jsx'
import RouletteModal from './components/RouletteModal.jsx'
import GameFormModal from './components/GameFormModal.jsx'
import HistoryModal from './components/HistoryModal.jsx'
import GameDetailModal from './components/GameDetailModal.jsx'
import PlayLogModal from './components/PlayLogModal.jsx'
import BackupModal from './components/BackupModal.jsx'
import DiscoverModal from './components/DiscoverModal.jsx'
import Icon, { AppMark } from './components/Icon.jsx'
import { todasCategorias, normalizarBusca, ludopediaSlug, slug } from './lib/helpers.js'
import { filtrosIniciais, filtrarJogos, temFiltros } from './lib/filters.js'
import { precoPorSlug, ludopediaDisponivel } from './lib/ludopedia.js'
import { loadData, saveData, syncFromSeed, idsDoArquivo } from './lib/storage.js'

function ehMesmoJogo(a, b) {
  const slugA = ludopediaSlug(a.ludopediaUrl)
  const slugB = ludopediaSlug(b.ludopediaUrl)
  return slugA && slugB ? slugA === slugB : normalizarBusca(a.nome) === normalizarBusca(b.nome)
}

function ondeEsta(dados, game) {
  if (dados.games.some((g) => ehMesmoJogo(g, game))) return 'colecao'
  if (dados.wishlist.some((g) => ehMesmoJogo(g, game))) return 'desejos'
  return null
}

function novoComId(dados, game) {
  const base = slug(game.nome) || 'jogo'
  const ocupados = new Set([
    ...idsDoArquivo(),
    ...dados.games.map((g) => g.id),
    ...dados.wishlist.map((g) => g.id),
    ...dados.history.map((h) => h.gameId),
    ...dados.deleted,
  ])
  let id = base
  for (let i = 2; ocupados.has(id); i++) id = base + '-' + i
  return { ...game, id, busca: game.busca || [] }
}

export default function App() {
  const [dados, setDados] = useState(loadData)
  const { games, favs, history, wishlist } = dados
  const [aba, setAba] = useState('colecao')
  const [busca, setBusca] = useState('')
  const [ordem, setOrdem] = useState('nota')
  const [filtros, setFiltros] = useState(filtrosIniciais)
  const [mostraFiltros, setMostraFiltros] = useState(false)

  const [roleta, setRoleta] = useState(null)
  const [formGame, setFormGame] = useState(undefined)
  const [detailGame, setDetailGame] = useState(null)
  const [playGame, setPlayGame] = useState(null)
  const [mostraHist, setMostraHist] = useState(false)
  const [mostraBackup, setMostraBackup] = useState(false)
  const [mostraDescobrir, setMostraDescobrir] = useState(false)
  const [atualizando, setAtualizando] = useState(false)
  const [status, setStatus] = useState('')
  const [erroAoSalvar, setErroAoSalvar] = useState(false)
  const revisaoRestauro = useRef(0)

  useEffect(() => {
    try {
      saveData(dados)
      setErroAoSalvar(false)
    } catch {
      setErroAoSalvar(true)
    }
  }, [dados])

  const ehDesejo = aba === 'desejos'
  const listaBase = ehDesejo ? wishlist : games
  const categorias = useMemo(() => todasCategorias(listaBase), [listaBase])
  const favorites = useMemo(() => new Set(favs), [favs])
  const vezesPorJogo = useMemo(() => {
    const contagem = new Map()
    for (const h of history) contagem.set(h.gameId, (contagem.get(h.gameId) || 0) + 1)
    return contagem
  }, [history])
  const filtrados = useMemo(
    () => filtrarJogos(listaBase, busca, filtros, ordem, favorites, vezesPorJogo),
    [listaBase, busca, filtros, ordem, favorites, vezesPorJogo],
  )
  const filtrosAtivos = temFiltros(filtros)

  const toggleFav = (id) => setDados((d) => ({
    ...d,
    favs: d.favs.includes(id) ? d.favs.filter((x) => x !== id) : [...d.favs, id],
  }))

  const abrirRegistro = (game) => {
    setDetailGame(null)
    setRoleta(null)
    setPlayGame(game)
  }
  const confirmarPartida = (game, players, nota) => {
    const partida = { gameId: game.id, nome: game.nome, players, nota, date: new Date().toISOString() }
    setDados((d) => ({ ...d, history: [...d.history, partida] }))
    setPlayGame(null)
    setStatus('Partida registrada.')
  }

  const excluirJogo = (game) => {
    const destino = wishlist.some((g) => g.id === game.id) ? 'wishlist' : 'games'
    if (!confirm(destino === 'wishlist'
      ? 'Remover “' + game.nome + '” da lista de desejos?'
      : 'Excluir “' + game.nome + '” da sua coleção?')) return

    setDados((d) => ({
      ...d,
      [destino]: d[destino].filter((g) => g.id !== game.id),
      favs: d.favs.filter((id) => id !== game.id),
      deleted: [...new Set([...d.deleted, game.id])],
    }))
    setDetailGame(null)
  }

  function incluir(dadosAtuais, game, destino, dataInclusao) {
    const novo = novoComId(dadosAtuais, game)
    return {
      ...dadosAtuais,
      [destino]: [...dadosAtuais[destino], destino === 'wishlist' ? { ...novo, dataInclusao } : novo],
    }
  }

  const salvarJogo = (jogo, editando) => {
    const dataInclusao = new Date().toISOString()
    setDados((d) => {
      if (!editando) return incluir(d, jogo, ehDesejo ? 'wishlist' : 'games', dataInclusao)
      const destino = d.wishlist.some((g) => g.id === jogo.id) ? 'wishlist' : 'games'
      return { ...d, [destino]: d[destino].map((g) => g.id === jogo.id ? { ...g, ...jogo } : g) }
    })
    setFormGame(undefined)
    setStatus(editando ? 'Jogo atualizado.' : 'Jogo adicionado.')
  }

  const editarJogo = (game) => {
    setDetailGame(null)
    setFormGame(game)
  }

  const adicionarDescoberto = (g, destino) => {
    const dataInclusao = new Date().toISOString()
    setDados((d) => ondeEsta(d, g) ? d : incluir(d, g, destino, dataInclusao))
  }

  const comprar = (game) => {
    setDados((d) => {
      const item = d.wishlist.find((g) => g.id === game.id)
      if (!item) return d
      const { dataInclusao, ...adquirido } = item
      return { ...d, wishlist: d.wishlist.filter((g) => g.id !== item.id), games: [...d.games, adquirido] }
    })
    setDetailGame(null)
    setStatus('Jogo movido para a coleção.')
  }

  const excluirTodos = () => {
    const destino = ehDesejo ? 'wishlist' : 'games'
    if (!listaBase.length || !confirm(ehDesejo
      ? 'Excluir todos os jogos da lista de desejos?'
      : 'Excluir todos os jogos da sua coleção? Faça um backup antes se quiser recuperá-los.')) return

    setDados((d) => {
      const ids = new Set(d[destino].map((g) => g.id))
      return {
        ...d,
        [destino]: [],
        favs: d.favs.filter((id) => !ids.has(id)),
        deleted: [...new Set([...d.deleted, ...ids, ...(ehDesejo ? [] : idsDoArquivo())])],
      }
    })
  }

  const atualizarDados = async () => {
    if (atualizando || !confirm('Atualizar capas, notas e ranking da coleção e consultar preços dos desejos na Ludopedia?')) return
    setAtualizando(true)
    setStatus('Atualizando dados…')
    setDados(syncFromSeed)

    const revisao = revisaoRestauro.current
    const alvos = wishlist.flatMap((g) => {
      const slug = ludopediaSlug(g.ludopediaUrl)
      return slug ? [{ id: g.id, slug, preco: g.preco }] : []
    })

    try {
      if (!alvos.length || !ludopediaDisponivel) {
        setStatus(alvos.length
          ? 'Coleção atualizada. A consulta de preços está disponível no Android e no servidor local.'
          : 'Coleção atualizada.')
        return
      }

      const alteracoes = new Map()
      let falhas = 0
      for (let i = 0; i < alvos.length && revisao === revisaoRestauro.current; i += 4) {
        await Promise.all(alvos.slice(i, i + 4).map(async (alvo) => {
          try {
            const valor = await precoPorSlug(alvo.slug)
            if (valor != null) alteracoes.set(alvo.id, { ...alvo, valor })
          } catch {
            falhas++
          }
        }))
      }
      if (revisao !== revisaoRestauro.current) return
      setDados((d) => ({
        ...d,
        wishlist: d.wishlist.map((g) => {
          const a = alteracoes.get(g.id)
          return a && a.slug === ludopediaSlug(g.ludopediaUrl) && a.preco === g.preco ? { ...g, preco: a.valor } : g
        }),
      }))
      const resumo = alteracoes.size ? alteracoes.size + ' preço(s) consultado(s).' : 'Nenhum novo preço encontrado.'
      setStatus('Coleção atualizada. ' + resumo + (falhas ? ' Falha ao consultar ' + falhas + ' jogo(s).' : ''))
    } finally {
      setAtualizando(false)
    }
  }

  const restaurar = (backup) => {
    saveData(backup)
    revisaoRestauro.current++
    setDados(backup)
    setStatus('Backup restaurado.')
  }

  const limparBusca = () => {
    setBusca('')
    setFiltros(filtrosIniciais)
  }

  const trocarAba = (nova) => {
    if (nova === aba) return
    setAba(nova)
    limparBusca()
    setMostraFiltros(false)
  }

  const abrirRoleta = () => {
    if (filtrados.length) setRoleta({ pool: filtrados, ehDesejo })
  }
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <div className="brand">
            <div className="brand-mark"><AppMark /></div>
            <h1 className="brand-name">Roleta dos Jogos</h1>
          </div>
          <div className="search-box" role="search">
            <Icon name="search" />
            <input
              type="search"
              aria-label="Buscar na lista atual"
              placeholder={ehDesejo ? 'Buscar nos desejos…' : 'Buscar na coleção…'}
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <nav className="action-nav" aria-label="Ações de jogos">
            <button onClick={() => setFormGame(null)}>
              <Icon name="add" /> <span>Adicionar</span>
            </button>
            <button onClick={() => setMostraDescobrir(true)}>
              <Icon name="explore" /> <span>Descobrir</span>
            </button>
            <button className="nav-spin" onClick={abrirRoleta} disabled={!filtrados.length}>
              <AppMark className="nav-mark" /> <span>Roleta</span>
            </button>
            <button onClick={() => setMostraHist(true)}>
              <Icon name="history" /> <span>Histórico</span>
            </button>
            <button onClick={atualizarDados} disabled={atualizando} title="Atualizar dados e preços dos desejos">
              <Icon name="refresh" className={atualizando ? 'spinning' : ''} /> <span>Atualizar</span>
            </button>
          </nav>
          <button className="btn btn-sm btn-outline backup-button" onClick={() => setMostraBackup(true)}>
            <Icon name="archive" /> Backup
          </button>
        </div>
      </header>

      <main className="container has-bottom-nav">
        <section className="roulette-banner" aria-labelledby="roulette-heading">
          <div className="roulette-banner-body">
            <h2 id="roulette-heading">O que vai pra mesa?</h2>
            <button className="btn btn-primary" onClick={abrirRoleta} disabled={!filtrados.length}>
              <Icon name="shuffle" /> Girar a roleta
            </button>
          </div>
          <div className="roulette-banner-art" aria-hidden="true"><AppMark /></div>
        </section>

        <div className="list-controls">
          <div className="tabs" aria-label="Listas de jogos">
            <button className="tab" aria-pressed={!ehDesejo} onClick={() => trocarAba('colecao')}>
              <Icon name="inventory_2" /> Minha coleção <span className="tab-count">{games.length}</span>
            </button>
            <button className="tab" aria-pressed={ehDesejo} onClick={() => trocarAba('desejos')}>
              <Icon name="favorite" /> Lista de desejos <span className="tab-count">{wishlist.length}</span>
            </button>
          </div>
          <div className="toolbar">
            <span className="count" role="status">
              {filtrados.length === listaBase.length
                ? `${listaBase.length} ${listaBase.length === 1 ? 'jogo' : 'jogos'}`
                : `${filtrados.length} de ${listaBase.length} jogos`}
            </span>
            <button
              className={'btn btn-sm ' + (mostraFiltros || filtrosAtivos ? 'btn-soft' : 'btn-outline')}
              aria-expanded={mostraFiltros}
              onClick={() => setMostraFiltros((v) => !v)}
            >
              <Icon name="tune" /> Filtros{filtrosAtivos && <span className="active-dot" aria-label="Filtros ativos" />}
            </button>
            <label className="sort-control">
              <span className="sr-only">Ordenar por</span>
              <select value={ordem} onChange={(e) => setOrdem(e.target.value)}>
                <option value="nota">Maior nota</option>
                <option value="rank">Ranking Ludopedia</option>
                <option value="nome">Nome (A–Z)</option>
                <option value="tempo">Menor duração</option>
                <option value="preco">Menor preço</option>
                <option value="ano">Mais recentes</option>
              </select>
            </label>
          </div>
        </div>
        {erroAoSalvar && (
          <p className="persistence-error" role="alert">
            O armazenamento do aparelho está indisponível ou cheio. Exporte um backup antes de fechar o app.
          </p>
        )}

        {mostraFiltros && (
          <Filters
            filtros={filtros}
            setFiltros={setFiltros}
            categorias={categorias}
            onReset={() => setFiltros(filtrosIniciais)}
          />
        )}

        {filtrados.length === 0 ? (
          <section className="empty">
            <div className="empty-icon"><Icon name={listaBase.length ? 'search' : ehDesejo ? 'favorite' : 'casino'} /></div>
            <h2>{listaBase.length ? 'Nenhum jogo encontrado' : ehDesejo ? 'Sua lista de desejos está vazia' : 'Sua coleção está vazia'}</h2>
            {listaBase.length ? (
              <button className="btn btn-outline" onClick={limparBusca}>Limpar busca e filtros</button>
            ) : (
              <div className="empty-actions">
                <button className="btn btn-primary" onClick={() => setFormGame(null)}><Icon name="add" /> Adicionar jogo</button>
                <button className="btn btn-outline" onClick={() => setMostraDescobrir(true)}><Icon name="explore" /> Descobrir</button>
              </div>
            )}
          </section>
        ) : (
          <div className="grid">
            {filtrados.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                modo={aba}
                fav={favorites.has(g.id)}
                onOpen={setDetailGame}
                onToggleFav={toggleFav}
                onPlay={abrirRegistro}
                onComprar={comprar}
                onEdit={(game) => setFormGame(game)}
                onDelete={excluirJogo}
              />
            ))}
          </div>
        )}

        <footer className="collection-footer">
          <span>Dados e capas da Ludopedia · Feito por Rodrigo de Campos</span>
          {listaBase.length > 0 && <button className="icon-btn del" onClick={excluirTodos}>
            {ehDesejo ? 'Esvaziar lista de desejos' : 'Esvaziar coleção'}
          </button>}
        </footer>
      </main>

      <div className="status-banner" role="status">
        {status && <div className="status-message">
          <span>{status}</span>
          <button className="icon-btn" aria-label="Fechar mensagem" onClick={() => setStatus('')}><Icon name="close" /></button>
        </div>}
      </div>
      {roleta && (
        <RouletteModal
          pool={roleta.pool}
          onClose={() => setRoleta(null)}
          onSelect={roleta.ehDesejo ? (game) => { setRoleta(null); setDetailGame(game) } : abrirRegistro}
          ehDesejo={roleta.ehDesejo}
        />
      )}
      {detailGame && (
        <GameDetailModal
          game={detailGame}
          modo={wishlist.some((w) => w.id === detailGame.id) ? 'desejos' : 'colecao'}
          fav={favorites.has(detailGame.id)}
          vezesJogado={vezesPorJogo.get(detailGame.id) || 0}
          onClose={() => setDetailGame(null)}
          onToggleFav={toggleFav}
          onPlay={abrirRegistro}
          onComprar={comprar}
          onEdit={editarJogo}
          onDelete={excluirJogo}
        />
      )}
      {playGame && (
        <PlayLogModal game={playGame} onClose={() => setPlayGame(null)} onConfirm={confirmarPartida} />
      )}
      {formGame !== undefined && (
        <GameFormModal game={formGame} onClose={() => setFormGame(undefined)} onSave={salvarJogo} />
      )}
      {mostraHist && (
        <HistoryModal
          history={history}
          games={games}
          onClose={() => setMostraHist(false)}
          onClear={() => { if (confirm('Limpar todo o histórico?')) setDados((d) => ({ ...d, history: [] })) }}
        />
      )}
      {mostraDescobrir && (
        <DiscoverModal
          ondeEsta={(g) => ondeEsta(dados, g)}
          onAddColecao={(g) => adicionarDescoberto(g, 'games')}
          onAddDesejo={(g) => adicionarDescoberto(g, 'wishlist')}
          onClose={() => setMostraDescobrir(false)}
        />
      )}
      {mostraBackup && (
        <BackupModal
          dados={dados}
          onClose={() => setMostraBackup(false)}
          onImported={restaurar}
        />
      )}
    </>
  )
}
