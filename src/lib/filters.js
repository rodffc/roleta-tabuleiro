import { anoNum, categoriasDe, normalizarBusca } from './helpers.js'

export const filtrosIniciais = {
  categorias: [], tipo: 'Todos', jogadores: null, tempoMax: null, idadeMax: null,
  soFavoritos: false, partidas: 'qualquer',
}

export function temFiltros(f) {
  return f.categorias.length > 0 || f.tipo !== 'Todos' || f.jogadores != null || f.tempoMax != null ||
    f.idadeMax != null || f.soFavoritos || f.partidas !== 'qualquer'
}

const comparadores = {
  rank: (a, b) => (a.rank_ludopedia ?? Infinity) - (b.rank_ludopedia ?? Infinity),
  tempo: (a, b) => (a.tempo_min ?? a.tempo_max ?? Infinity) - (b.tempo_min ?? b.tempo_max ?? Infinity),
  preco: (a, b) => (a.preco ?? Infinity) - (b.preco ?? Infinity),
  ano: (a, b) => (anoNum(b.ano) ?? -Infinity) - (anoNum(a.ano) ?? -Infinity),
  nota: (a, b) => (b.nota_ludopedia ?? -1) - (a.nota_ludopedia ?? -1),
}

export function filtrarJogos(jogos, busca, filtros, ordem, favoritos, partidas) {
  const termo = normalizarBusca(busca.trim())
  const comparar = comparadores[ordem]
  return jogos.filter((g) => {
    if (termo && !normalizarBusca([g.nome, g.estilo, g.editora, ...g.busca].join(' ')).includes(termo)) return false
    if (filtros.categorias.length) {
      const categorias = categoriasDe(g.estilo)
      if (!filtros.categorias.every((c) => categorias.includes(c))) return false
    }
    if (filtros.tipo !== 'Todos' && /expans/i.test(g.tipo) !== (filtros.tipo === 'Expansão')) return false
    if (filtros.jogadores != null) {
      const min = g.jogadores_min ?? g.jogadores_max
      const max = g.jogadores_max ?? g.jogadores_min
      if (min == null || filtros.jogadores < min || filtros.jogadores > max) return false
    }
    if (filtros.tempoMax != null && (g.tempo_max ?? g.tempo_min ?? Infinity) > filtros.tempoMax) return false
    if (filtros.idadeMax != null && (g.idade_min ?? Infinity) > filtros.idadeMax) return false
    if (filtros.soFavoritos && !favoritos.has(g.id)) return false
    const n = partidas.get(g.id) || 0
    if (filtros.partidas === 'nunca') return n === 0
    return filtros.partidas === 'qualquer' || n >= Number(filtros.partidas)
  }).sort((a, b) => comparar?.(a, b) || a.nome.localeCompare(b.nome, 'pt-BR'))
}
