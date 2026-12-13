import assert from 'node:assert/strict'
import { test } from 'node:test'
import { exportData, idsDoArquivo, loadData, saveData, syncFromSeed, validarBackup } from '../src/lib/storage.js'
import { filtrosIniciais, filtrarJogos } from '../src/lib/filters.js'
import { buscarPorNome } from '../src/lib/ludopedia.js'

function prepararStorage(t, campos = {}) {
  const storage = new Map(Object.entries(campos).map(([key, value]) => [key, JSON.stringify(value)]))
  const anterior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  })
  t.after(() => {
    if (anterior) Object.defineProperty(globalThis, 'localStorage', anterior)
    else delete globalThis.localStorage
  })
  return storage
}

test('migra uma coleção vazia e impede que os jogos apagados voltem', (t) => {
  prepararStorage(t, { rt_games_v1: [], rt_deleted_v1: idsDoArquivo() })
  const dados = loadData()
  assert.deepEqual(dados.games, [])
  saveData(dados)
  assert.deepEqual(loadData().games, [])
  assert.deepEqual(syncFromSeed(loadData()).games, [])
})

test('restaura backup v1 vazio e ignora o antigo token', (t) => {
  prepararStorage(t)
  const backup = validarBackup({ app: 'roleta-tabuleiro', version: 1, games: [], token: 'legado' })
  saveData(backup)
  const exportado = exportData(loadData())
  assert.deepEqual(exportado.games, [])
  assert.equal('token' in exportado, false)
})

test('rejeita IDs duplicados e partidas inválidas antes de mudar o armazenamento', (t) => {
  const storage = prepararStorage(t)
  const dados = loadData()
  saveData(dados)
  const antes = [...storage]
  const backup = exportData(dados)
  assert.throws(() => validarBackup({ ...backup, wishlist: [backup.games[0]] }), /duplicados/)
  assert.throws(() => validarBackup({ ...backup, history: [{ gameId: 'teste', date: 'inválida' }] }), /inválidos/)
  assert.deepEqual([...storage], antes)
})

test('aceita notas antigas em texto e neutraliza valores que quebravam o histórico', (t) => {
  prepararStorage(t, {
    rt_history_v1: [{ gameId: '__proto__', date: '2026-06-01T12:00:00Z', nota: 9 }],
  })
  const backup = exportData(loadData())
  assert.equal(backup.history[0].nota, null)
  const jogo = { id: '__proto__', nome: 'Jogo', nota_ludopedia: '8.7', ludopediaUrl: 'javascript:void(0)' }
  const normalizado = validarBackup({ ...backup, games: [jogo] }).games[0]
  assert.equal(normalizado.nota_ludopedia, 8.7)
  assert.equal(normalizado.ludopediaUrl, null)
})

test('falha ao gravar sem substituir o estado salvo', (t) => {
  const storage = prepararStorage(t)
  saveData(loadData())
  const antes = [...storage]
  t.mock.method(globalThis.localStorage, 'setItem', () => { throw new Error('quota') })
  assert.throws(() => saveData({ games: [] }), /quota/)
  assert.deepEqual([...storage], antes)
})

test('filtra busca sem acentos e respeita o máximo de 60 minutos e a idade de 16 anos', () => {
  const jogo = { nome: 'Música', busca: [], tipo: 'Base', tempo_max: 60, idade_min: 16, jogadores_min: 2, jogadores_max: 4 }
  const jogos = [jogo, { ...jogo, tempo_max: 90 }, { ...jogo, idade_min: 18 }, { ...jogo, idade_min: null }]
  const filtros = { ...filtrosIniciais, tempoMax: 60, idadeMax: 16, jogadores: 4 }
  assert.deepEqual(filtrarJogos(jogos, 'musica', filtros, 'nome', new Set(), new Map()), [jogo])
})

test('reconhece o tipo original das expansões', () => {
  const jogo = { nome: 'Dixit Quest', busca: [], tipo: 'Expansão (de Dixit)' }
  const filtros = { ...filtrosIniciais, tipo: 'Expansão' }
  assert.deepEqual(filtrarJogos([jogo], '', filtros, 'nota', new Set(), new Map()), [jogo])
})

test('distingue falha de rede de busca vazia e permite uma nova tentativa', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async () => { throw new Error('falha de rede') })
  await assert.rejects(buscarPorNome('Wingspan'), /indisponível/)
  mock.mock.mockImplementation(async () => new Response('<a href="/jogo/wingspan"><img class="img-capa" src="https://ludopedia.com.br/w.jpg"></a>'))
  const jogos = await buscarPorNome('Wingspan')
  assert.deepEqual(jogos.map((jogo) => jogo.slug), ['wingspan'])
})
