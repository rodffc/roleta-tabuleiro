import { useEffect, useRef, useState } from 'react'
import { listarFiltro, descobrirJogos, buscarPorNome, dadosPorSlug, precoPorSlug, ludopediaDisponivel } from '../lib/ludopedia.js'
import Modal from './Modal.jsx'
import Cover from './Cover.jsx'
import Icon from './Icon.jsx'

const DIMS = [
  { tipo: 'categorias', label: 'Categoria / estilo' },
  { tipo: 'temas', label: 'Tema' },
  { tipo: 'mecanicas', label: 'Mecânica' },
]
const PAGE_SIZE = 24

// cache da última busca (persiste enquanto o app está aberto) — reabrir é instantâneo
let ultima = null

export default function DiscoverModal({ ondeEsta, onAddColecao, onAddDesejo, onClose }) {
  const [opcoes, setOpcoes] = useState({ categorias: [], temas: [], mecanicas: [] })
  const [nome, setNome] = useState(ultima?.nome || '')
  const [sel, setSel] = useState(ultima?.sel || { categorias: '', temas: '', mecanicas: '' })
  const [pool, setPool] = useState(ultima?.pool || null)
  const [page, setPage] = useState(ultima?.page || 0)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(null)
  const [falhaFiltros, setFalhaFiltros] = useState(false)
  const [addingKey, setAddingKey] = useState(null)
  const aberto = useRef(false)

  // carrega as opções dos três filtros (cacheadas na lib)
  useEffect(() => {
    aberto.current = true
    let vivo = true
    if (ludopediaDisponivel) {
      Promise.allSettled(DIMS.map((d) => listarFiltro(d.tipo))).then((res) => {
        if (!vivo) return
        setOpcoes(Object.fromEntries(res.map((r, i) => [DIMS[i].tipo, r.value || []])))
        setFalhaFiltros(res.some((r) => r.status === 'rejected'))
      })
    }
    return () => { vivo = false; aberto.current = false }
  }, [])

  const nomeDe = (tipo, id) => opcoes[tipo].find((o) => String(o.id) === String(id))?.nome || ''

  async function buscar() {
    if (carregando || addingKey) return
    const temNome = nome.trim().length > 0
    const filtros = DIMS.filter((d) => sel[d.tipo]).map((d) => ({
      tipo: d.tipo,
      id: sel[d.tipo],
      nome: nomeDe(d.tipo, sel[d.tipo]),
    }))
    if (!temNome && !filtros.length) {
      setErro('Digite o nome de um jogo ou escolha pelo menos um filtro.')
      return
    }
    setCarregando(true)
    setErro(null)
    setPool(null)
    try {
      // busca por nome tem prioridade quando preenchido
      const lista = temNome ? await buscarPorNome(nome) : await descobrirJogos(filtros)
      if (!aberto.current) return
      setPool(lista)
      setPage(0)
      ultima = { nome, sel, pool: lista, page: 0 }
    } catch {
      setErro('A Ludopedia não respondeu. Verifique a conexão e tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  // mantém a página no cache ao navegar
  useEffect(() => {
    if (ultima && pool) ultima.page = page
  }, [page, pool])

  async function adicionar(g, destino) {
    if (addingKey) return
    const add = destino === 'desejos' ? onAddDesejo : onAddColecao
    setAddingKey(g.slug + destino)
    try {
      // busca detalhes e preço em paralelo
      const [ex, preco] = await Promise.all([
        dadosPorSlug(g.slug),
        precoPorSlug(g.slug).catch(() => null),
      ])
      if (!aberto.current) return
      const idadeMin = ex.idade ? Number(String(ex.idade).match(/\d+/)?.[0]) : null
      add({
        ...g,
        nome: ex.nome || g.nome,
        imageUrl: ex.imageUrl || g.imageUrl,
        idade: ex.idade ?? g.idade,
        idade_min: idadeMin,
        tempo_min: ex.tempo_min ?? null,
        tempo_max: ex.tempo_max ?? null,
        jogadores_min: ex.jogadores_min ?? null,
        jogadores_max: ex.jogadores_max ?? null,
        nota_ludopedia: ex.nota_ludopedia ?? null,
        rank_ludopedia: ex.rank_ludopedia ?? null,
        descricao: ex.descricao || g.descricao || '',
        preco: preco ?? null,
        ludopediaUrl: ex.ludopediaUrl || g.ludopediaUrl,
      })
    } catch {
      if (aberto.current) {
        add(g)
        setErro('Jogo adicionado com os dados disponíveis. A ficha completa não carregou.')
      }
    } finally {
      setAddingKey(null)
    }
  }

  const totalPaginas = pool ? Math.max(1, Math.ceil(pool.length / PAGE_SIZE)) : 0
  const itens = pool ? pool.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) : []

  if (!ludopediaDisponivel) return (
    <Modal title="Descobrir jogos" icon="explore" onClose={onClose}>
      <div className="modal-body">
        <p>A busca integrada está disponível no Android e no servidor local.</p>
        <a className="lp-link" href="https://ludopedia.com.br" target="_blank" rel="noreferrer">Abrir a Ludopedia</a>
      </div>
    </Modal>
  )

  return (
    <Modal wide title="Descobrir jogos" icon="explore" onClose={onClose}>
      <div className="modal-body">
        <div className="discover-search">
          <div className="form-row">
            <label htmlFor="descobrir-nome">Nome do jogo</label>
            <form
              className="busca-row"
              onSubmit={(e) => {
                e.preventDefault()
                buscar()
              }}
            >
              <input
                id="descobrir-nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="ex: Wingspan, Catan…"
                enterKeyHint="search"
              />
              {nome && (
                <button type="button" className="icon-btn" onClick={() => setNome('')} aria-label="Limpar nome">
                  <Icon name="close" />
                </button>
              )}
              <button type="submit" className="btn btn-primary" disabled={carregando || Boolean(addingKey)}>
                <Icon name={carregando ? 'refresh' : 'search'} className={carregando ? 'spinning' : ''} />
                {carregando ? 'Buscando…' : 'Buscar'}
              </button>
            </form>
            {nome && Object.values(sel).some(Boolean) && <small>A busca pelo nome tem prioridade sobre os filtros.</small>}
          </div>

          <div className="discover-filtros">
            {DIMS.map((d) => (
              <label key={d.tipo}>
                {d.label}
                <select
                  value={sel[d.tipo]}
                  onChange={(e) => setSel((s) => ({ ...s, [d.tipo]: e.target.value }))}
                >
                  <option value="">Qualquer</option>
                  {opcoes[d.tipo].map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
                </select>
              </label>
            ))}
          </div>
        </div>

        {falhaFiltros && !erro && <p role="status" className="busca-erro">Alguns filtros estão indisponíveis. Você pode buscar pelo nome.</p>}
        {erro && <p role="status" className="busca-erro" style={{ marginTop: 10 }}>{erro}</p>}

        {pool && (
          <>
            <div className="discover-head">
              <h3 className="detail-section">{pool.length} {pool.length === 1 ? 'jogo encontrado' : 'jogos encontrados'}</h3>
              {totalPaginas > 1 && (
                <div className="pager">
                  <button className="icon-btn" aria-label="Página anterior" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><Icon name="chevron_left" /></button>
                  <span>Pág. {page + 1}/{totalPaginas}</span>
                  <button className="icon-btn" aria-label="Próxima página" disabled={page >= totalPaginas - 1} onClick={() => setPage((p) => p + 1)}><Icon name="chevron_right" /></button>
                </div>
              )}
            </div>

            <div className="discover-list">
              {itens.map((g) => {
                const onde = ondeEsta(g)
                return (
                  <div className="discover-item" key={g.slug}>
                    <Cover game={g} />
                    <div className="discover-info">
                      <a href={g.ludopediaUrl} target="_blank" rel="noreferrer" className="discover-nome">
                        {g.nome}
                      </a>
                      <span>{g.estilo}</span>
                    </div>
                    {onde ? (
                      <span className="discover-status">
                        <Icon name={onde === 'desejos' ? 'favorite' : 'check'} /> {onde === 'desejos' ? 'Nos desejos' : 'Na coleção'}
                      </span>
                    ) : (
                      <div className="discover-acoes">
                        <button className="btn btn-sm btn-soft" disabled={Boolean(addingKey)} onClick={() => adicionar(g, 'colecao')} title="Adicionar à coleção">
                          <Icon name={addingKey === g.slug + 'colecao' ? 'refresh' : 'add'} /> Coleção
                        </button>
                        <button className="btn btn-sm btn-outline" disabled={Boolean(addingKey)} onClick={() => adicionar(g, 'desejos')} title="Adicionar à lista de desejos">
                          <Icon name={addingKey === g.slug + 'desejos' ? 'refresh' : 'favorite'} /> Desejo
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
              {pool.length === 0 && (
                <p style={{ color: 'var(--text-soft)' }}>
                  Nenhum jogo encontrado com esses filtros combinados. Tente menos filtros.
                </p>
              )}
            </div>

            {totalPaginas > 1 && (
            <div className="pager pager-bottom">
              <button className="btn btn-sm btn-outline" disabled={page === 0} onClick={() => setPage((p) => p - 1)}><Icon name="chevron_left" /> Anterior</button>
                <span>Pág. {page + 1}/{totalPaginas}</span>
              <button className="btn btn-sm btn-outline" disabled={page >= totalPaginas - 1} onClick={() => setPage((p) => p + 1)}>Próxima <Icon name="chevron_right" /></button>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
