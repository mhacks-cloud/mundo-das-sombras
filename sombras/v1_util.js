// MDS V1 - FERRAMENTAS COMPARTILHADAS
// Tudo que os módulos v1_*.js usam em comum fica aqui.
// Os dados novos de cada jogador ficam em j.v1 (dentro da própria ficha, então
// entram no mesmo save e nos mesmos backups que o resto do jogo).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomInt } from 'node:crypto'
import { todosJogadores, buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { NOME_JOGO } from './config.js'
import { subirNiveis, ehAdmin } from './admin.js'

export { buscarJogador, todosJogadores, salvar, subirNiveis, ehAdmin, NOME_JOGO }

export const LINHA = '━━━━━━━━━━━━━━━━━━'
export const VERSAO = 'MDS V2.1'
import { aplicarPassivaAtributos } from './passivas.js'
import { calcularPoder } from './poder.js'
const FUSO = 'America/Sao_Paulo'
const DADOS = fileURLToPath(new URL('../dados/', import.meta.url))

// ---------- formatação ----------
export const fmt = (n) =>
  String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export const semAcento = (t) =>
  String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function tempo(ms) {
  const t = Math.max(0, Math.ceil(ms / 1000))
  const d = Math.floor(t / 86400)
  const h = Math.floor((t % 86400) / 3600)
  const m = Math.floor((t % 3600) / 60)
  const s = t % 60
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}min`
  if (m > 0) return `${m}min ${s}s`
  return `${s}s`
}

export function barra(atual, maximo, tamanho = 10) {
  const frac = maximo > 0 ? atual / maximo : 0
  const cheio = Math.max(0, Math.min(tamanho, Math.round(frac * tamanho)))
  return '█'.repeat(cheio) + '░'.repeat(tamanho - cheio)
}

export const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: FUSO })

// dias entre duas datas 'AAAA-MM-DD'
export function diasEntre(a, b) {
  if (!a || !b) return 0
  const x = Date.parse(a + 'T00:00:00Z')
  const y = Date.parse(b + 'T00:00:00Z')
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 0
  return Math.round((y - x) / 86400000)
}

export function msAteMeiaNoite() {
  const [h, mi, s] = new Date().toLocaleTimeString('sv-SE', { timeZone: FUSO }).split(':').map(Number)
  return (24 * 3600 - (h * 3600 + mi * 60 + s)) * 1000
}

export function semPersonagem() {
  return (
    `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\n` +
    'Crie o seu com: *!criar SeuNome*'
  )
}

// ---------- sorteio seguro ----------
export const sorteio = (min, max) => randomInt(min, max + 1) // inclusivo
export const chance = (p) => randomInt(0, 1_000_000) < p * 1_000_000

// gerador determinístico (mesma semente => mesma sequência)
export function rngSemente(texto) {
  let h = 2166136261
  for (const c of String(texto)) {
    h ^= c.codePointAt(0)
    h = Math.imul(h, 16777619)
  }
  let s = h >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

// ---------- estado do jogador (j.v1) ----------
export function estado(j) {
  const e = (j.v1 && typeof j.v1 === 'object') ? j.v1 : (j.v1 = {})
  e.banco ??= { saldo: 0, ultimo: '', juros: 0, enviadoDia: '', enviadoValor: 0 }
  e.gloria ??= { pontos: 0, total: 0, nivelPago: 0, bencaos: {} }
  e.bestiario ??= {}
  e.marcos ??= 0
  e.contratos ??= { dia: '', lista: [], bonus: false, streak: 0, ultimoCompleto: '' }
  e.elixires ??= {}
  e.buffs ??= {}
  e.alquimia ??= { feitos: 0 }
  e.stats ??= { cacadas: 0, vitorias: 0, elites: 0, lendarios: 0, criticos: 0 }
  return e
}

// ---------- inventário ----------
export const existeItem = (k) => Object.hasOwn(ITENS, k)
export const nomeItem = (k) => (existeItem(k) ? `${ITENS[k].emoji || ''} ${ITENS[k].nome}`.trim() : k)

export function qtdItem(j, k) {
  const inv = j.inventario || {}
  return Object.hasOwn(inv, k) ? Number(inv[k]) || 0 : 0
}

export function darItem(j, k, q = 1) {
  if (!existeItem(k) || !(q > 0)) return false
  j.inventario ??= {}
  j.inventario[k] = qtdItem(j, k) + q
  return true
}

export function tirarItem(j, k, q = 1) {
  if (qtdItem(j, k) < q) return false
  j.inventario[k] -= q
  if (j.inventario[k] <= 0) delete j.inventario[k]
  return true
}

// o que falta para pagar um custo { ouro, mats }
export function faltas(j, ouro = 0, mats = {}) {
  const f = []
  if ((Number(j.ouro) || 0) < ouro) f.push(`💰 faltam ${fmt(ouro - (Number(j.ouro) || 0))} ouro`)
  for (const [k, q] of Object.entries(mats)) {
    const tem = qtdItem(j, k)
    if (tem < q) f.push(`${nomeItem(k)} (${tem}/${q})`)
  }
  return f
}

export function pagar(j, ouro = 0, mats = {}) {
  if (faltas(j, ouro, mats).length) return false
  j.ouro -= ouro
  for (const [k, q] of Object.entries(mats)) tirarItem(j, k, q)
  return true
}

export function custoTexto(ouro = 0, mats = {}) {
  const p = []
  if (ouro) p.push(`💰 ${fmt(ouro)}`)
  for (const [k, q] of Object.entries(mats)) p.push(`${q}x ${nomeItem(k)}`)
  return p.join(' + ') || 'grátis'
}

// ---------- números digitados pelo jogador ----------
// aceita: 500 | 1.500 | 1,5k | 2k | 3mil | 1m | tudo | metade
export function parseValor(txt, referencia = 0) {
  if (txt === undefined || txt === null) return null
  let t = semAcento(txt).trim()
  if (!t) return null
  if (['tudo', 'all', 'max', 'allin'].includes(t)) return referencia > 0 ? Math.floor(referencia) : null
  if (t === 'metade') return referencia > 1 ? Math.floor(referencia / 2) : null
  if (/^\d{1,3}(\.\d{3})+(k|mil|m)?$/.test(t)) t = t.replace(/\./g, '')
  t = t.replace(',', '.')
  const m = /^(\d+(?:\.\d+)?)(k|mil|m)?$/.exec(t)
  if (!m) return null
  const mult = m[2] === 'm' ? 1_000_000 : m[2] ? 1000 : 1
  const v = Math.floor(Number(m[1]) * mult)
  return Number.isSafeInteger(v) && v > 0 ? v : null
}

export function inteiro(txt, min = 1, max = 999) {
  if (!/^\d{1,6}$/.test(String(txt ?? ''))) return null
  const v = Number(txt)
  return v >= min && v <= max ? v : null
}

// ---------- achar jogador pelo nome ----------
export function acharPorNome(nome) {
  const alvo = semAcento(nome).replace(/\s+/g, ' ').trim()
  if (!alvo) return { erro: 'Informe o nome do jogador.' }
  const todos = todosJogadores()
  const exato = todos.find((x) => semAcento(x.nome) === alvo)
  if (exato) return { j: exato }
  const parecidos = todos.filter((x) => semAcento(x.nome).includes(alvo))
  if (parecidos.length === 1) return { j: parecidos[0] }
  if (parecidos.length > 1) {
    return { erro: 'Mais de um jogador com esse nome: ' + parecidos.slice(0, 5).map((x) => x.nome).join(', ') }
  }
  return { erro: `Não achei nenhum jogador chamado *${nome}*.` }
}

// ---------- dados globais (jackpot etc.) ----------
const ARQ_GLOBAL = path.join(DADOS, 'v1_global.json')

export function lerGlobal() {
  try {
    const x = JSON.parse(fs.readFileSync(ARQ_GLOBAL, 'utf8'))
    return x && typeof x === 'object' ? x : {}
  } catch {
    return {}
  }
}

export function gravarGlobal(obj) {
  try {
    fs.mkdirSync(DADOS, { recursive: true })
    const tmp = ARQ_GLOBAL + '.tmp'
    fs.writeFileSync(tmp, JSON.stringify(obj, null, 2))
    fs.renameSync(tmp, ARQ_GLOBAL)
  } catch (e) {
    console.log('[MDS V1] erro ao gravar dados globais:', e.message)
  }
}

// registro de auditoria (transferências, jackpots...). Nunca derruba o bot.
export function registrar(linha) {
  try {
    fs.mkdirSync(DADOS, { recursive: true })
    fs.appendFileSync(path.join(DADOS, 'v1_log.txt'), `${new Date().toISOString()} ${linha}\n`)
  } catch {}
}

// executa um comando sem nunca derrubar o bot
export function seguro(nome, fn) {
  return async (ctx) => {
    try {
      return await fn(ctx)
    } catch (e) {
      console.log(`[MDS V1] erro em ${nome}:`, e)
      return '❌ Algo deu errado nesse comando. Tente de novo.'
    }
  }
}

export function atributosPoder(j) {
  const base = { atk: Number(j.ataque)||0, def: Number(j.defesa)||0, agi: Number(j.agilidade)||0 }
  return aplicarPassivaAtributos(j, base)
}
export function poder(j) { return calcularPoder(j) }
