// Busca de jogos na Ludopedia, usada pelo formulário "Adicionar jogo".
//
// - No app Android (Capacitor) o fetch é feito nativamente (CapacitorHttp),
//   sem restrição de CORS.
// - No navegador (dev), usa o proxy "/lp" configurado no vite.config.js.
// - No Node (scripts/testes) usa a URL completa.

import { Capacitor, CapacitorHttp } from '@capacitor/core'
import { normalizarBusca } from './helpers.js'

const SITE = 'https://ludopedia.com.br'
const HTTP_TIMEOUT = 10000
const NAVEGADOR = typeof window !== 'undefined'
const PROXY = import.meta.env?.VITE_LUDOPEDIA_PROXY || (import.meta.env?.DEV ? '/lp' : '')

function isNative() {
  try {
    return Capacitor?.isNativePlatform?.() === true
  } catch {
    return false
  }
}

export const ludopediaDisponivel = !NAVEGADOR || isNative() || Boolean(PROXY)

async function getText(path) {
  const headers = { 'Accept-Language': 'pt-BR,pt;q=0.9' }
  if (isNative()) {
    const res = await CapacitorHttp.get({ url: SITE + path, headers, connectTimeout: HTTP_TIMEOUT, readTimeout: HTTP_TIMEOUT })
    if (res.status < 200 || res.status >= 300 || typeof res.data !== 'string') throw new Error('Resposta inválida da Ludopedia.')
    return res.data
  }
  if (!ludopediaDisponivel) throw new Error('A consulta está disponível no Android ou no servidor local.')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), HTTP_TIMEOUT)
  try {
    const url = (NAVEGADOR ? PROXY : SITE) + path
    const res = await fetch(url, { headers, signal: controller.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.text()
  } finally {
    clearTimeout(timer)
  }
}

function meta(raw, prop) {
  const m = raw.match(new RegExp(`<meta property="${prop}" content="([^"]+)"`, 'i'))
  return m ? decode(m[1]) : null
}

function decode(s) {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(x[\da-f]+|\d+);/gi, (entity, n) => {
      const code = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n)
      return code <= 0x10ffff ? String.fromCodePoint(code) : entity
    })
    .replace(/&amp;/g, '&')
}

function numAposRotulo(h, rotulo) {
  const m = h.match(new RegExp(rotulo + '\\s*:?\\s*((?:<[^>]*>\\s*)+)([\\d.,]+)', 'i'))
  return m ? parseFloat(m[2].replace(',', '.')) : null
}

function textoHtml(html) {
  return decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

function valoresDaFicha(h) {
  const re = /<div[^>]+class=["'][^"']*\bludo-fh-(?:dado__val|nota__n)\b[^"']*["'][^>]*>(.*?)<\/div>\s*<div[^>]+class=["'][^"']*\bludo-fh-(?:dado__rot|nota__d)\b[^"']*["'][^>]*>(.*?)<\/div>/gi
  return Object.fromEntries([...h.matchAll(re)].map(([, valor, rotulo]) => [
    normalizarBusca(textoHtml(rotulo).split('·')[0].trim()), textoHtml(valor),
  ]))
}

// Extrai os campos da ficha técnica da página do jogo.
function parse(raw, slug) {
  const h = raw.replace(/\s+/g, ' ')
  const valores = valoresDaFicha(h)

  const ogImg = meta(raw, 'og:image')
  const imageUrl = ogImg ? ogImg.replace(/_t(\.[a-z]+)(\?|$)/i, '$1$2') : null

  // Formato anterior da ficha.
  const i = h.search(/>Idade\b/i)
  const ficha = i >= 0 ? h.slice(i, i + 240).replace(/<[^>]+>/g, ' ') : ''

  const idadeM = (valores.idade || ficha).match(/(\d+)\s*\+/)
  const tempoM = (valores.duracao || ficha).match(/(\d+)(?:\s*(?:a|–|—|-)\s*(\d+))?\s*min/i)
  const textoJogadores = valores.jogadores ? `${valores.jogadores} jogadores` : ficha
  const jogM = textoJogadores.match(/(\d+)(?:\s*(?:a|–|—|-)\s*(\d+))?\s*jogador/i)
  const nota = valores['nota media']?.match(/\d+(?:[.,]\d+)?/)?.[0]
  const rank = valores['rank bg']?.match(/\d[\d.]*/)?.[0]

  const tempo_min = tempoM ? Number(tempoM[1]) : null
  const tempo_max = tempoM ? Number(tempoM[2] ?? tempoM[1]) : null
  const jogadores_min = jogM ? Number(jogM[1]) : null
  const jogadores_max = jogM ? Number(jogM[2] ?? jogM[1]) : null

  // Descrição (textarea oculto id="jogo_desc")
  const descM = raw.match(/id="jogo_desc"[^>]*>([\s\S]*?)<\/textarea>/i)
  let descricao = ''
  if (descM) {
    descricao = textoHtml(descM[1])
    if (descricao.length > 800) descricao = descricao.slice(0, 797).trimEnd() + '…'
  }

  return {
    slug,
    nome: meta(raw, 'og:title'),
    imageUrl,
    nota_ludopedia: nota ? Number(nota.replace(',', '.')) : numAposRotulo(h, 'Nota M[eé]dia'),
    rank_ludopedia: rank ? Number(rank.replace(/\./g, '')) : numAposRotulo(h, 'Rank BG'),
    idade: idadeM ? `${idadeM[1]}+` : null,
    tempo_min,
    tempo_max,
    jogadores_min,
    jogadores_max,
    descricao,
    ludopediaUrl: `${SITE}/jogo/${slug}`,
  }
}

// ---------------- Descobrir jogos (sem token, via páginas do site) ----------------
const SINGULAR = { categorias: 'categoria', temas: 'tema', mecanicas: 'mecanica' }
const PARAM = { categorias: 'id_categoria', temas: 'id_tema', mecanicas: 'id_mecanica' }
const MAX_PAGINAS = 4 // ranking traz 50 por página

// Caches em memória (somem ao recarregar) para acelerar buscas repetidas.
const cacheTaxonomia = new Map() // tipo -> [{id,nome}]
const cachePagina = new Map() // `${tipo}:${id}:${pag}` -> jogos[]

// Lista as opções de um filtro (categorias / temas / mecanicas) -> [{id, nome}].
export async function listarFiltro(tipo) {
  if (cacheTaxonomia.has(tipo)) return cacheTaxonomia.get(tipo)
  const singular = SINGULAR[tipo]
  const html = await getText(`/${tipo}`)
  const re = new RegExp(`/${singular}/(\\d+)">([^<]{1,60})<`, 'gi')
  const out = []
  const seen = new Set()
  for (const m of html.matchAll(re)) {
    if (seen.has(m[1])) continue
    seen.add(m[1])
    out.push({ id: m[1], nome: decode(m[2].trim()) })
  }
  out.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  if (!out.length) throw new Error('A lista de filtros está indisponível.')
  cacheTaxonomia.set(tipo, out)
  return out
}

// Extrai os jogos (capa + nome) de uma página de listagem do site.
function parseListaJogos(html) {
  const itens = []
  const seen = new Set()
  // tolera tanto o ranking (div-capa + img-capa) quanto a busca por nome (img-capa-md)
  const reCapa = /\/jogo\/([a-z0-9-]+)"[^>]*>\s*(?:<div[^>]*>\s*)?<img[^>]*class="[^"]*img-capa[^"]*"[^>]*src="([^"]+)"/gi
  let m
  while ((m = reCapa.exec(html))) {
    if (seen.has(m[1])) continue
    seen.add(m[1])
    itens.push({ slug: m[1], cover: m[2] })
  }
  const nomes = {}
  // busca por nome: <a .../jogo/slug" class="full-link"> <h4>Nome <label>(ano)</label>
  for (const n of html.matchAll(/\/jogo\/([a-z0-9-]+)"[^>]*class="full-link"[^>]*>\s*<h4[^>]*>\s*([^<]{1,70})/gi)) {
    const txt = decode(n[2].trim())
    if (txt && !nomes[n[1]]) nomes[n[1]] = txt
  }
  // ranking/categoria: o nome vem logo após o link
  for (const n of html.matchAll(/\/jogo\/([a-z0-9-]+)"[^>]*>\s*([^<]{2,70})/gi)) {
    const txt = decode(n[2].trim())
    if (txt && !nomes[n[1]] && /[a-zA-ZÀ-ÿ]/.test(txt)) nomes[n[1]] = txt
  }
  return itens.map((it) => ({
    slug: it.slug,
    nome: nomes[it.slug] || it.slug,
    tipo: 'Base',
    estilo: '',
    jogadores_min: null,
    jogadores_max: null,
    idade: null,
    idade_min: null,
    tempo_min: null,
    tempo_max: null,
    ano: null,
    nota_ludopedia: null,
    rank_ludopedia: null,
    descricao: '',
    preco: null,
    imageUrl: it.cover.replace(/_[a-z]\.(jpg|jpeg|png|webp)/i, '.$1'),
    ludopediaUrl: `${SITE}/jogo/${it.slug}`,
    bggId: null,
  }))
}

// Uma página (50 jogos) do ranking filtrado por um critério. Com cache.
async function rankingPagina(tipo, id, pag) {
  const chave = `${tipo}:${id}:${pag}`
  if (cachePagina.has(chave)) return cachePagina.get(chave)
  const html = await getText(`/ranking?${PARAM[tipo]}=${id}&pagina=${pag}`)
  const jogos = parseListaJogos(html)
  cachePagina.set(chave, jogos)
  return jogos
}

// Junta as primeiras páginas de um filtro (dedup, mantém a ordem do ranking).
async function poolDoFiltro(tipo, id) {
  const reqs = []
  for (let p = 1; p <= MAX_PAGINAS; p++) reqs.push(rankingPagina(tipo, id, p))
  const paginas = await Promise.all(reqs)
  const out = []
  const seen = new Set()
  for (const pg of paginas) {
    for (const g of pg) {
      if (!seen.has(g.slug)) {
        seen.add(g.slug)
        out.push(g)
      }
    }
  }
  return out
}

// Descobre jogos por 1+ filtros. Com vários filtros, faz interseção (E lógico).
// filtros = [{ tipo, id, nome }]
export async function descobrirJogos(filtros) {
  if (!filtros.length) return []
  const [primeiro, ...resto] = filtros
  const base = await poolDoFiltro(primeiro.tipo, primeiro.id)
  const estilo = filtros.map((f) => f.nome).join(' / ')
  if (!resto.length) return base.map((g) => ({ ...g, estilo: g.estilo || primeiro.nome }))
  const conjuntos = await Promise.all(
    resto.map((f) => poolDoFiltro(f.tipo, f.id).then((l) => new Set(l.map((g) => g.slug)))),
  )
  return base
    .filter((g) => conjuntos.every((s) => s.has(g.slug)))
    .map((g) => ({ ...g, estilo: g.estilo || estilo }))
}

// Busca jogos por NOME (página /search). Com cache.
export async function buscarPorNome(nome) {
  const q = nome.trim()
  if (!q) return []
  const chave = `nome:${q.toLowerCase()}`
  if (cachePagina.has(chave)) return cachePagina.get(chave)
  const reqs = [1, 2].map((p) =>
    getText(`/search?search=${encodeURIComponent(q)}&pagina=${p}`).then(parseListaJogos),
  )
  const resultados = await Promise.allSettled(reqs)
  const paginas = resultados.flatMap((resultado) => resultado.status === 'fulfilled' ? [resultado.value] : [])
  const out = []
  const seen = new Set()
  for (const pg of paginas) {
    for (const g of pg) {
      if (!seen.has(g.slug)) {
        seen.add(g.slug)
        out.push(g)
      }
    }
  }
  if (!out.length && paginas.length < reqs.length) throw new Error('A busca na Ludopedia está indisponível.')
  if (paginas.length === reqs.length) cachePagina.set(chave, out)
  return out
}

// Busca os dados completos de um jogo pela sua slug (para enriquecer ao adicionar).
export async function dadosPorSlug(slug) {
  const raw = await getText(`/jogo/${validarSlug(slug)}`)
  const jogo = parse(raw, slug)
  if (!jogo.nome) throw new Error('A ficha do jogo está indisponível.')
  return jogo
}

function validarSlug(slug) {
  if (!/^[a-z0-9-]+$/i.test(slug)) throw new Error('Identificador de jogo inválido.')
  return slug
}

function mediana(arr) {
  if (!arr.length) return null
  const s = [...arr].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

function anunciosDoJogo(html) {
  const secoes = [...html.matchAll(/<div\b[^>]*\sdata-jm-secao(?=[\s=>])[^>]*>/gi)]
  if (!secoes.length) return null
  const indice = secoes.findIndex(([tag]) => /\bid=["']ludo-jm-jogo["']/i.test(tag))
  if (indice < 0) return []
  const secao = html.slice(secoes[indice].index, secoes[indice + 1]?.index)
  return [...secao.matchAll(/<a\b[^>]*\sdata-jm-item(?=[\s=>])[^>]*>/gi)].flatMap(([tag]) => {
    if (/\bdata-leilao=["']1["']/i.test(tag)) return []
    return [{
      preco: Number(tag.match(/\bdata-preco=["']([\d.]+)["']/i)?.[1]),
      novo: /\bdata-cond=["']N["']/i.test(tag),
    }]
  })
}

function anunciosDaTabela(html) {
  return [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].flatMap(([, row]) => {
    const valor = row.match(/R\$\s*([\d.]+,\d{2})/)
    if (!valor) return []
    return [{
      preco: Number(valor[1].replace(/\./g, '').replace(',', '.')),
      novo: /<td[^>]*>\s*Novo\s*<\/td>/i.test(row),
    }]
  })
}

// Estima o preço do JOGO a partir dos anúncios da loja.
// Prioriza condição "Novo" e descarta acessórios/itens baratos (outliers baixos),
// que costumam puxar a média para baixo. null se houver poucos anúncios.
export async function precoPorSlug(slug) {
  const html = await getText(`/jogo/${validarSlug(slug)}?v=anuncios`)
  const anuncios = (anunciosDoJogo(html) ?? anunciosDaTabela(html)).filter(({ preco }) => preco >= 10 && preco <= 10000)
  const novos = anuncios.filter(({ novo }) => novo).map(({ preco }) => preco)
  // usa os "Novo" se houver o suficiente; senão cai para todos os anúncios
  const base = novos.length >= 3 ? novos : anuncios.map(({ preco }) => preco)
  if (base.length < 3) return null
  const m0 = mediana(base)
  // remove itens muito abaixo da mediana (acessórios, peças avulsas)
  const limpo = base.filter((v) => v >= m0 * 0.5)
  return Math.round(mediana(limpo) * 100) / 100
}
