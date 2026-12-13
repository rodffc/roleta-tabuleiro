// Coleção, desejos, favoritos e partidas são gravados juntos para que uma
// restauração ou transferência entre listas não possa ficar pela metade.
import seed from '../data/games.json' with { type: 'json' }
import { httpUrl, ludopediaSlug } from './helpers.js'

const KEY = 'rt_data_v2'
const APP = 'roleta-tabuleiro'
const base = new Map(seed.jogos.map((game) => [game.id, game]))

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

const texto = (value) => (typeof value === 'string' ? value.trim() : '')
const dataValida = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value))
const registro = (value) => value && typeof value === 'object' && !Array.isArray(value)

function numero(value, min, max = Infinity, inteiro = true) {
  if (typeof value !== 'number' && !texto(value)) return null
  const n = Number(value)
  return Number.isFinite(n) && n >= min && n <= max && (!inteiro || Number.isInteger(n)) ? n : null
}

function normalizarJogo(game) {
  if (!registro(game) || !texto(game.id) || !texto(game.nome)) return null
  return {
    ...game,
    id: texto(game.id),
    nome: texto(game.nome),
    busca: lista(game.busca, texto),
    tipo: texto(game.tipo) || 'Base',
    estilo: texto(game.estilo),
    descricao: texto(game.descricao),
    editora: texto(game.editora) || null,
    idade: texto(game.idade) || null,
    idade_min: numero(game.idade_min, 0) ?? numero(texto(game.idade).match(/^\d+/)?.[0], 0),
    jogadores_min: numero(game.jogadores_min, 1),
    jogadores_max: numero(game.jogadores_max, 1),
    tempo_min: numero(game.tempo_min, 0),
    tempo_max: numero(game.tempo_max, 0),
    ano: texto(game.ano) || numero(game.ano, 0),
    nota_ludopedia: numero(game.nota_ludopedia, 0, 10, false),
    rank_ludopedia: numero(game.rank_ludopedia, 1),
    preco: numero(game.preco, 0, Infinity, false),
    ludopediaUrl: httpUrl(game.ludopediaUrl),
    imageUrl: texto(game.imageUrl) || null,
    dataInclusao: dataValida(game.dataInclusao) ? game.dataInclusao : undefined,
  }
}

function normalizarPartida(partida) {
  if (!registro(partida) || !texto(partida.gameId) || !dataValida(partida.date)) return null
  return {
    gameId: texto(partida.gameId),
    nome: texto(partida.nome),
    date: partida.date,
    players: numero(partida.players, 1, 99),
    nota: numero(partida.nota, 1, 5),
  }
}

function lista(value, normalize) {
  return Array.isArray(value) ? value.map(normalize).filter(Boolean) : []
}

function normalizar(dados) {
  const ids = new Set()
  function jogos(value) {
    return lista(value, normalizarJogo).filter((game) => {
      if (ids.has(game.id)) return false
      ids.add(game.id)
      return true
    })
  }
  return {
    games: jogos(dados.games),
    wishlist: jogos(dados.wishlist),
    favs: [...new Set(lista(dados.favs, texto))],
    history: lista(dados.history, normalizarPartida),
    deleted: [...new Set(lista(dados.deleted, texto))],
  }
}

function preservarAusentes(dados) {
  const presentes = new Set(dados.games.map((game) => game.id))
  return {
    ...dados,
    deleted: [...new Set([...dados.deleted, ...[...base.keys()].filter((id) => !presentes.has(id))])],
  }
}

function mesmaEdicao(game, original) {
  if (!game.ludopediaUrl || !original.ludopediaUrl) return true
  const slug = ludopediaSlug(game.ludopediaUrl)
  return slug ? slug === ludopediaSlug(original.ludopediaUrl) : game.ludopediaUrl === original.ludopediaUrl
}

export function syncFromSeed(dados, atualizar = true) {
  const games = dados.games.map((game) => {
    const original = base.get(game.id)
    if (!original || !mesmaEdicao(game, original)) return game
    if (!atualizar && game.imageUrl) return game
    const ficha = atualizar ? {
      nota_ludopedia: original.nota_ludopedia ?? game.nota_ludopedia,
      rank_ludopedia: original.rank_ludopedia ?? game.rank_ludopedia,
      preco: game.preco ?? original.preco,
    } : {}
    return {
      ...game,
      ...ficha,
      imageUrl: original.imageUrl || game.imageUrl,
      ludopediaUrl: game.ludopediaUrl || original.ludopediaUrl,
    }
  })
  const ocupados = new Set([...games, ...dados.wishlist].map((game) => game.id))
  const excluidos = new Set(dados.deleted)
  for (const [id, game] of base) {
    if (!ocupados.has(id) && !excluidos.has(id)) games.push(game)
  }
  return { ...dados, games }
}

export function loadData() {
  const saved = read(KEY)
  if (Array.isArray(saved?.games)) return syncFromSeed(normalizar(saved), false)

  const games = read('rt_games_v1')
  const legacy = normalizar({
    games: Array.isArray(games) ? games : seed.jogos,
    wishlist: read('rt_wishlist_v1'),
    favs: read('rt_favs_v1'),
    history: read('rt_history_v1'),
    deleted: read('rt_deleted_v1'),
  })
  return syncFromSeed(Array.isArray(games) && games.length === 0 ? preservarAusentes(legacy) : legacy, false)
}

export function saveData(dados) {
  localStorage.setItem(KEY, JSON.stringify(dados))
}

export const idsDoArquivo = () => [...base.keys()]

export function exportData(dados) {
  return { app: APP, version: 2, exportedAt: new Date().toISOString(), ...dados }
}

export function validarBackup(dados) {
  if (!registro(dados) || dados.app !== APP || ![1, 2].includes(dados.version) || !Array.isArray(dados.games)) {
    throw new Error('Escolha um arquivo de backup da Roleta dos Jogos (versão 1 ou 2).')
  }
  const campos = ['wishlist', 'favs', 'history', 'deleted']
  if (campos.some((campo) => campo in dados && !Array.isArray(dados[campo]))) {
    throw new Error('O backup tem listas inválidas.')
  }
  const normalizado = normalizar(dados)
  if (['games', 'wishlist', 'history'].some((campo) => normalizado[campo].length !== (dados[campo]?.length ?? 0))) {
    throw new Error('O backup tem jogos ou partidas inválidos ou jogos com IDs duplicados.')
  }
  return preservarAusentes(normalizado)
}
