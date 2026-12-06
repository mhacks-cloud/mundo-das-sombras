import { gravarJSON } from './gravar_seguro.js'
// TEMPORADAS E RANKING: !rank [nivel|xp|torre|masmorra] | !temporada | !temporadafim (admin)
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { todosJogadores, salvar } from './banco.js'
import { xpParaProximoNivel } from './config.js'
import { ehAdmin } from './admin.js'

const RAIZ = fileURLToPath(new URL('../', import.meta.url))
const ARQ = path.join(RAIZ, 'dados', 'temporada.json')
const ARQ_MAS = path.join(RAIZ, 'dados', 'masmorra.json')
const L = '━━━━━━━━━━━━━━'
const MED = ['🥇', '🥈', '🥉']

// ===== NÚMEROS DE AJUSTE =====
const DURACAO_MS = 30 * 24 * 60 * 60 * 1000 // 30 dias
const PREMIOS = [
  { ouro: 60000, frag: 300 },
  { ouro: 35000, frag: 150 },
  { ouro: 20000, frag: 80 },
]
const INFO = {
  nivel: { nome: 'Maiores níveis', emoji: '⭐', rotulo: '' },
  xp: { nome: 'XP da temporada', emoji: '✨', rotulo: 'XP' },
  torre: { nome: 'Torre', emoji: '🗼', rotulo: 'andares' },
  masmorra: { nome: 'Masmorras', emoji: '🌀', rotulo: 'masmorras' },
}
const PREMIADAS = ['xp', 'torre', 'masmorra']

const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function tempo(ms) {
  const t = Math.max(0, Math.floor(ms / 60000))
  const dias = Math.floor(t / 1440)
  const h = Math.floor((t % 1440) / 60)
  const m = t % 60
  if (dias > 0) return dias + 'd ' + h + 'h'
  if (h > 0) return h + 'h ' + m + 'min'
  return m + 'min'
}

function lerJson(arq, padrao) {
  try {
    const l = JSON.parse(fs.readFileSync(arq, 'utf8'))
    return l && typeof l === 'object' ? l : padrao
  } catch (e) {
    return padrao
  }
}

function gravar(d) {
  fs.mkdirSync(path.dirname(ARQ), { recursive: true })
  gravarJSON(ARQ, d, 2)
}

const placar = () => lerJson(ARQ_MAS, {}).placar || {}

function totalXp(j) {
  let t = Number(j.xp) || 0
  for (let n = 1; n < (j.nivel || 1); n++) t += xpParaProximoNivel(n)
  return t
}
const torreAndar = (j) => Number(j.torre && j.torre.andar) || 0

function vitoriasMasmorra() {
  const out = {}
  for (const [id, p] of Object.entries(placar())) out[id] = p.vitorias || 0
  return out
}

// guarda o ponto de partida de cada jogador (jogador novo entra no próximo minuto)
function atualizarBase(d) {
  let mudou = false
  for (const j of todosJogadores()) {
    if (!j || !j.id || d.base[j.id]) continue
    d.base[j.id] = { xp: totalXp(j), torre: torreAndar(j) }
    mudou = true
  }
  return mudou
}

function novaTemporada(numero, historico) {
  const agora = Date.now()
  const d = { numero, inicio: agora, fim: agora + DURACAO_MS, base: {}, mas: vitoriasMasmorra(), historico: historico || [] }
  atualizarBase(d)
  return d
}

function estado() {
  let d = lerJson(ARQ, null)
  if (!d || !d.numero || !d.base) {
    d = novaTemporada(1, [])
    gravar(d)
  }
  d.mas ??= {}
  d.historico ??= []
  return d
}

function ranking(d, cat) {
  const pl = placar()
  const lista = []
  for (const j of todosJogadores()) {
    if (!j || !j.id) continue
    if (cat === 'nivel') {
      lista.push({ j, v: j.nivel || 0, sub: totalXp(j) })
      continue
    }
    const b = d.base[j.id]
    let v = 0
    if (cat === 'xp') v = b ? totalXp(j) - b.xp : 0
    else if (cat === 'torre') v = b ? torreAndar(j) - b.torre : 0
    else if (cat === 'masmorra') v = ((pl[j.id] && pl[j.id].vitorias) || 0) - (d.mas[j.id] || 0)
    if (v > 0) lista.push({ j, v, sub: 0 })
  }
  return lista.sort((a, b) => b.v - a.v || b.sub - a.sub)
}

function linhaRank(i, e, cat) {
  const pos = MED[i] || i + 1 + '.'
  const val = cat === 'nivel' ? 'Nv ' + e.v : '+' + fmt(e.v) + ' ' + INFO[cat].rotulo
  return pos + ' *' + e.j.nome + '* | ' + val
}

async function encerrar(d) {
  const blocos = []
  const campeoes = []
  for (const cat of PREMIADAS) {
    const info = INFO[cat]
    const top = ranking(d, cat).slice(0, 3)
    if (!top.length) {
      blocos.push(info.emoji + ' *' + info.nome + '*: ninguém pontuou.')
      continue
    }
    const linhas = top.map((e, i) => {
      const p = PREMIOS[i]
      const j = e.j
      j.ouro = (j.ouro || 0) + p.ouro
      j.fragMasmorra = (j.fragMasmorra || 0) + p.frag
      if (i === 0) {
        const t = 'Campeão de ' + info.nome + ' (Temporada ' + d.numero + ')'
        j.titulosTemporada ??= []
        j.titulosTemporada.push(t)
        j.tituloTemporada = t
        campeoes.push({ cat, nome: j.nome, v: e.v })
      }
      return MED[i] + ' *' + j.nome + '* | ' + fmt(e.v) + ' ' + info.rotulo + ' | +' + fmt(p.ouro) + ' ouro, +' + p.frag + ' 🧩'
    })
    blocos.push(info.emoji + ' *' + info.nome + '*\n' + linhas.join('\n'))
  }
  const antiga = d.numero
  d.historico.push({ numero: antiga, fim: Date.now(), campeoes })
  d.historico = d.historico.slice(-5)
  await salvar()
  Object.assign(d, novaTemporada(antiga + 1, d.historico))
  return (
    '🏆 *FIM DA TEMPORADA ' + antiga + '!*\n' + L + '\n' +
    blocos.join('\n\n') + '\n' + L + '\n' +
    '🆕 *Temporada ' + d.numero + '* começou! Dura ' + Math.round(DURACAO_MS / 86400000) + ' dias.\n' +
    'Veja com *!rank* e *!temporada*.'
  )
}

// chamado pelo relógio dos anúncios (a cada minuto); devolve os avisos a mandar nos grupos
export async function verificarTemporada() {
  try {
    const d = estado()
    let mudou = atualizarBase(d)
    const msgs = []
    if (Date.now() >= d.fim) {
      msgs.push(await encerrar(d))
      mudou = true
    }
    if (mudou) gravar(d)
    return msgs
  } catch (e) {
    console.log('[temporada] erro', e.message)
    return []
  }
}

function topo(d, cat, n) {
  const lista = ranking(d, cat).slice(0, n)
  const linhas = lista.map((e, i) => linhaRank(i, e, cat))
  return INFO[cat].emoji + ' *' + INFO[cat].nome + '*\n' + (linhas.length ? linhas.join('\n') : 'Ninguém pontuou ainda.')
}

export async function cmdRank({ id, args }) {
  const d = estado()
  if (atualizarBase(d)) gravar(d)
  const mapa = { nivel: 'nivel', niveis: 'nivel', xp: 'xp', torre: 'torre', masmorra: 'masmorra', masmorras: 'masmorra' }
  const cat = mapa[semAcento((args || [])[0])]
  if (!cat) {
    return (
      '🏆 *RANKING | TEMPORADA ' + d.numero + '*\n' + L + '\n' +
      ['nivel', 'xp', 'torre', 'masmorra'].map((c) => topo(d, c, 3)).join('\n\n') + '\n' + L + '\n' +
      'Top 10: *!rank nivel*, *!rank xp*, *!rank torre*, *!rank masmorra*\nPrêmios e tempo: *!temporada*'
    )
  }
  const lista = ranking(d, cat)
  const linhas = lista.slice(0, 10).map((e, i) => linhaRank(i, e, cat))
  const idx = lista.findIndex((e) => String(e.j.id) === String(id))
  let eu = ''
  if (idx > 9) eu = '\nSua posição: ' + (idx + 1) + 'º (' + (cat === 'nivel' ? 'Nv ' + lista[idx].v : '+' + fmt(lista[idx].v)) + ')'
  else if (idx === -1) eu = '\nVocê ainda não pontuou nesta categoria.'
  return (
    INFO[cat].emoji + ' *' + INFO[cat].nome.toUpperCase() + '*' + (cat === 'nivel' ? '' : ' | Temporada ' + d.numero) + '\n' + L + '\n' +
    (linhas.length ? linhas.join('\n') : 'Ninguém pontuou ainda.') + '\n' + L + eu
  )
}

export async function cmdTemporada({ id }) {
  const d = estado()
  if (atualizarBase(d)) gravar(d)
  const premios = PREMIOS.map((p, i) => MED[i] + ' ' + fmt(p.ouro) + ' ouro + ' + p.frag + ' 🧩').join('\n')
  const minhas = PREMIADAS.map((cat) => {
    const lista = ranking(d, cat)
    const idx = lista.findIndex((e) => String(e.j.id) === String(id))
    const val = idx === -1 ? 'sem pontos ainda' : idx + 1 + 'º (+' + fmt(lista[idx].v) + ' ' + INFO[cat].rotulo + ')'
    return INFO[cat].emoji + ' ' + INFO[cat].nome + ': ' + val
  })
  const ult = d.historico[d.historico.length - 1]
  let anterior = ''
  if (ult && ult.campeoes && ult.campeoes.length) {
    anterior =
      '\n' + L + '\n👑 *Campeões da temporada ' + ult.numero + '*\n' +
      ult.campeoes.map((c) => INFO[c.cat].emoji + ' ' + INFO[c.cat].nome + ': *' + c.nome + '*').join('\n')
  }
  return (
    '🏆 *TEMPORADA ' + d.numero + '*\n' + L + '\n' +
    '⏳ Termina em ' + tempo(d.fim - Date.now()) + '\n' + L + '\n' +
    '🎁 *Prêmios* (XP, Torre e Masmorras)\n' + premios + '\n' +
    '🏅 O 1º de cada categoria ganha um título exclusivo.\n' + L + '\n' +
    '📍 *Sua posição*\n' + minhas.join('\n') + anterior + '\n' + L + '\nVeja os placares com *!rank*'
  )
}

// admin: encerra a temporada agora (entrega os prêmios de verdade; use !backup antes)
export async function cmdTemporadaFim({ id }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const d = estado()
  atualizarBase(d)
  const texto = await encerrar(d)
  gravar(d)
  return texto
}
