import { useState } from 'react'
import { imgSrc } from '../lib/helpers.js'
import { buscarPorNome, dadosPorSlug, precoPorSlug, ludopediaDisponivel } from '../lib/ludopedia.js'
import Modal from './Modal.jsx'
import Cover from './Cover.jsx'
import Icon from './Icon.jsx'

const vazio = {
  nome: '',
  estilo: '',
  tipo: 'Base',
  jogadores_min: '',
  jogadores_max: '',
  idade: '',
  tempo_min: '',
  tempo_max: '',
  ano: '',
  editora: '',
  nota_ludopedia: '',
  rank_ludopedia: '',
  descricao: '',
  imageUrl: '',
  ludopediaUrl: '',
  preco: '',
}

export default function GameFormModal({ game, onClose, onSave }) {
  const editando = !!game
  const [f, setF] = useState(() => (game ? { ...vazio, ...sanitiza(game) } : vazio))
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }))

  const [buscando, setBuscando] = useState(false)
  const [statusBusca, setStatusBusca] = useState(null) // {ok, msg}
  const [candidatos, setCandidatos] = useState(null) // lista p/ seleção
  const [erroForm, setErroForm] = useState(null)

  // 1º passo: busca e mostra a lista de candidatos
  async function buscarLudopedia() {
    if (buscando) return
    const q = f.nome.trim()
    if (!q) {
      setStatusBusca({ ok: false, msg: 'Digite o nome do jogo primeiro.' })
      return
    }
    setBuscando(true)
    setStatusBusca(null)
    setCandidatos(null)
    try {
      const lista = await buscarPorNome(q)
      if (!lista.length) {
        setStatusBusca({ ok: false, msg: 'Nenhum jogo encontrado na Ludopedia.' })
        return
      }
      setCandidatos(lista)
    } catch {
      setStatusBusca({
        ok: false,
        msg: 'A Ludopedia não respondeu. Verifique a conexão e tente novamente.',
      })
    } finally {
      setBuscando(false)
    }
  }

  // 2º passo: ao escolher um jogo da lista, busca detalhes e preenche os campos
  async function escolher(c) {
    setBuscando(true)
    setStatusBusca(null)
    setCandidatos(null)
    try {
      const [r, preco] = await Promise.all([
        dadosPorSlug(c.slug),
        precoPorSlug(c.slug).catch(() => null),
      ])
      setF((s) => ({
        ...s,
        nome: r.nome || c.nome || s.nome,
        idade: r.idade || s.idade || '',
        jogadores_min: r.jogadores_min ?? s.jogadores_min ?? '',
        jogadores_max: r.jogadores_max ?? s.jogadores_max ?? '',
        tempo_min: r.tempo_min ?? s.tempo_min ?? '',
        tempo_max: r.tempo_max ?? s.tempo_max ?? '',
        nota_ludopedia: r.nota_ludopedia ?? s.nota_ludopedia ?? '',
        rank_ludopedia: r.rank_ludopedia ?? s.rank_ludopedia ?? '',
        descricao: r.descricao || s.descricao || '',
        preco: preco ?? s.preco ?? '',
        imageUrl: r.imageUrl || c.imageUrl || s.imageUrl,
        ludopediaUrl: r.ludopediaUrl || c.ludopediaUrl || s.ludopediaUrl,
      }))
      setStatusBusca({
        ok: true,
        msg: `Dados de “${r.nome || c.nome}” preenchidos.`,
      })
    } catch {
      setStatusBusca({ ok: false, msg: 'Erro ao carregar os dados do jogo.' })
    } finally {
      setBuscando(false)
    }
  }

  function submit(e) {
    e.preventDefault()
    if (buscando) return
    const num = (v) => (v === '' || v == null ? null : Number(v))
    if (!f.nome.trim()) return setErroForm('Digite o nome do jogo.')
    if (f.jogadores_max !== '' && num(f.jogadores_min) > num(f.jogadores_max)) {
      return setErroForm('O máximo de jogadores precisa ser igual ou maior que o mínimo.')
    }
    if (f.tempo_max !== '' && num(f.tempo_min) > num(f.tempo_max)) {
      return setErroForm('O tempo máximo precisa ser igual ou maior que o mínimo.')
    }
    if (f.imageUrl.trim() && !imgSrc(f.imageUrl.trim())) return setErroForm('Use uma URL de imagem válida.')
    const ageMatch = f.idade.trim().match(/^(\d+)/)
    const salvo = {
      id: game?.id,
      nome: f.nome.trim(),
      busca: game?.busca || [],
      tipo: f.tipo === 'Expansão' && /expans/i.test(game?.tipo) ? game.tipo : f.tipo,
      estilo: f.estilo.trim(),
      jogadores_min: num(f.jogadores_min),
      jogadores_max: num(f.jogadores_max),
      idade: f.idade.trim() || null,
      idade_min: ageMatch ? Number(ageMatch[1]) : null,
      tempo_min: num(f.tempo_min),
      tempo_max: num(f.tempo_max),
      ano: String(f.ano).trim() || null,
      editora: f.editora.trim() || null,
      nota_ludopedia: num(f.nota_ludopedia),
      rank_ludopedia: num(f.rank_ludopedia),
      descricao: f.descricao.trim(),
      imageUrl: f.imageUrl.trim() || null,
      ludopediaUrl: f.ludopediaUrl.trim() || game?.ludopediaUrl || null,
      preco: num(f.preco),
      bggId: game?.bggId || null,
    }
    onSave(salvo, editando)
  }

  return (
    <Modal wide title={editando ? 'Editar jogo' : 'Adicionar jogo'} icon={editando ? 'edit' : 'add'} onClose={onClose}>
      <form className="modal-form" onSubmit={submit}>
        <div className="modal-body">
          <fieldset disabled={buscando} className="game-fields">
            <div className="form-row game-name-field">
              <label htmlFor="jogo-nome">Nome *</label>
              <div className="busca-row">
                <input
                  id="jogo-nome"
                  value={f.nome}
                  onChange={(e) => { set('nome')(e); setStatusBusca(null); setCandidatos(null) }}
                  onKeyDown={(e) => {
                    if (ludopediaDisponivel && e.key === 'Enter' && !e.nativeEvent.isComposing) {
                      e.preventDefault()
                      buscarLudopedia()
                    }
                  }}
                  required
                  placeholder="Ex: Wingspan"
                  enterKeyHint={ludopediaDisponivel ? 'search' : 'next'}
                />
                {ludopediaDisponivel && <button className="btn btn-soft" type="button" onClick={buscarLudopedia}>
                  <Icon name="search" />
                  {buscando ? 'Consultando…' : 'Buscar na Ludopedia'}
                </button>}
              </div>
              {statusBusca && (
                <small role="status" className={statusBusca.ok ? 'busca-ok' : 'busca-erro'}>
                  {statusBusca.msg}
                </small>
              )}
              {candidatos && (
                <div className="cand-box">
                  <div className="cand-head">
                    Selecione o jogo:
                    <button type="button" className="icon-btn" aria-label="Fechar resultados" onClick={() => setCandidatos(null)}><Icon name="close" /></button>
                  </div>
                  {candidatos.map((c) => (
                    <button type="button" className="cand-item" key={c.slug} onClick={() => escolher(c)}>
                      <Cover game={c} />
                      <span>{c.nome}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="form-row">
              <label htmlFor="jogo-estilo">Estilo / categorias (separe por “/”)</label>
              <input id="jogo-estilo" value={f.estilo} onChange={set('estilo')} placeholder="Party / Cartas" />
            </div>
            <div className="form-two">
              <div className="form-row">
                <label htmlFor="jogo-tipo">Tipo</label>
                <select id="jogo-tipo" value={f.tipo} onChange={set('tipo')}>
                  <option>Base</option>
                  <option>Expansão</option>
                </select>
              </div>
              <div className="form-row">
                <label htmlFor="jogo-idade">Idade (ex: 8+)</label>
                <input id="jogo-idade" value={f.idade} onChange={set('idade')} placeholder="8+" />
              </div>
            </div>
            <div className="form-two">
              <div className="form-row">
                <label htmlFor="jogo-jogadores_min">Jogadores mín.</label>
                <input id="jogo-jogadores_min" type="number" min="1" value={f.jogadores_min} onChange={set('jogadores_min')} />
              </div>
              <div className="form-row">
                <label htmlFor="jogo-jogadores_max">Jogadores máx.</label>
                <input id="jogo-jogadores_max" type="number" min="1" value={f.jogadores_max} onChange={set('jogadores_max')} />
              </div>
            </div>
            <div className="form-two">
              <div className="form-row">
                <label htmlFor="jogo-tempo_min">Tempo mín. (min)</label>
                <input id="jogo-tempo_min" type="number" min="0" value={f.tempo_min} onChange={set('tempo_min')} />
              </div>
              <div className="form-row">
                <label htmlFor="jogo-tempo_max">Tempo máx. (min)</label>
                <input id="jogo-tempo_max" type="number" min="0" value={f.tempo_max} onChange={set('tempo_max')} />
              </div>
            </div>
            <div className="form-two">
              <div className="form-row">
                <label htmlFor="jogo-ano">Ano</label>
                <input id="jogo-ano" value={f.ano} onChange={set('ano')} />
              </div>
              <div className="form-row">
                <label htmlFor="jogo-editora">Editora</label>
                <input id="jogo-editora" value={f.editora} onChange={set('editora')} />
              </div>
            </div>
            <div className="form-two">
              <div className="form-row">
                <label htmlFor="jogo-nota_ludopedia">Nota Ludopedia</label>
                <input id="jogo-nota_ludopedia" type="number" step="any" min="0" max="10" value={f.nota_ludopedia} onChange={set('nota_ludopedia')} />
              </div>
              <div className="form-row">
                <label htmlFor="jogo-rank_ludopedia">Rank Ludopedia</label>
                <input id="jogo-rank_ludopedia" type="number" min="1" value={f.rank_ludopedia} onChange={set('rank_ludopedia')} />
              </div>
            </div>
            <div className="form-row">
              <label htmlFor="jogo-preco">Preço médio (R$)</label>
              <input id="jogo-preco"
                type="number"
                step="0.01"
                min="0"
                value={f.preco}
                onChange={set('preco')}
                placeholder="ex: 199.90"
              />
            </div>
            <div className="form-row">
              <label htmlFor="jogo-imageUrl">URL da imagem (opcional)</label>
              <input id="jogo-imageUrl" value={f.imageUrl} onChange={set('imageUrl')} placeholder="https://…" />
            </div>
            <div className="form-row">
              <label htmlFor="jogo-descricao">Descrição</label>
              <textarea id="jogo-descricao" value={f.descricao} onChange={set('descricao')} />
            </div>
          </fieldset>
        </div>
        {erroForm && <p role="alert" className="busca-erro form-error">{erroForm}</p>}
        <div className="modal-foot">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Cancelar
          </button>
          <button type="submit" className="btn btn-primary" disabled={buscando}>
            <Icon name={editando ? 'check' : 'add'} />
            {editando ? 'Salvar' : 'Adicionar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

// Converte valores nulos em '' para os inputs controlados.
function sanitiza(g) {
  const out = {}
  for (const k of Object.keys(vazio)) out[k] = g[k] == null ? '' : g[k]
  out.tipo = /expans/i.test(g.tipo) ? 'Expansão' : 'Base'
  return out
}
