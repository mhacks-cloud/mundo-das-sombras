import { gravarJSON } from './gravar_seguro.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO } from './config.js'
import { ITENS } from './loja.js'

const L = '——————————————'
const MIN = 60000
const HORA = 3600000
const ARQ = fileURLToPath(new URL('./estado_leilao.json', import.meta.url))

// ===== AJUSTES =====
const TAXA = 0.05
const MAX_POR_JOGADOR = 3
const MAX_GERAL = 30
const HORAS_PADRAO = 6
const HORAS_MAX = 24

let E = { prox: 1, lista: [], hist: [] }
try { E = { ...E, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch {}
const gravar = () => { try { gravarJSON(ARQ, E) } catch {} }

const semPersonagem = `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const acharItem = (e) => {
  if (!e) return null
  const k = semAcento(e).replace(/-/g, '_')
  return Object.hasOwn(ITENS, k) ? k : null
}
const num = (v) => (/^\d{1,9}$/.test(v || '') ? Number(v) : null)
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji} ${ITENS[k].nome}` : k)
const fmtTempo = (ms) => {
  const m = Math.max(1, Math.ceil(ms / MIN))
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}min` : `${m}min`
}

function darItem(j, k, q) {
  j.inventario ??= {}
  j.inventario[k] = (j.inventario[k] || 0) + q
}

const fila = []
export async function verificarLeilao() {
  return [] // LEILAO DESATIVADO
  await encerrar()
  return fila.splice(0)
}

function log(txt) {
  fila.push(txt)
  if (fila.length > 10) fila.shift()
  E.hist.unshift(txt)
  E.hist = E.hist.slice(0, 6)
}

// fecha os leilões que acabaram
async function encerrar() {
  const t = Date.now()
  let mudou = npcSpawn()
  for (const l of [...E.lista]) {
    if (t < l.fim) continue
    mudou = true
    const vend = buscarJogador(l.vendedor)
    if (l.lancador) {
      const comp = buscarJogador(l.lancador)
      const taxa = Math.floor(l.lance * TAXA)
      if (vend) vend.ouro = (vend.ouro || 0) + l.lance - taxa
      if (comp) darItem(comp, l.item, l.qtd)
      log(`🔨 ${nomeItem(l.item)} x${l.qtd}: ${l.lancadorNome} comprou de ${l.vendedorNome} por ${l.lance} ouro`)
    } else {
      if (vend) darItem(vend, l.item, l.qtd)
      log(`⌛ ${nomeItem(l.item)} x${l.qtd} de ${l.vendedorNome} não vendeu e voltou pro dono`)
    }
    E.lista = E.lista.filter((x) => x !== l)
  }
  if (mudou) { await salvar(); gravar() }
}

const rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1))

Object.assign(ITENS, {
  adaga_crepusculo:    { nome: 'Adaga do Crepúsculo', emoji: '🗡️', tipo: 'arma',     bonus: 35, preco: 1000, nivel: 12, exclusivo: true },
  machado_trovao:      { nome: 'Machado do Trovão',   emoji: '⚡',  tipo: 'arma',     bonus: 70, preco: 1000, nivel: 22, exclusivo: true },
  cajado_aurora:       { nome: 'Cajado da Aurora',    emoji: '🌅', tipo: 'arma',     bonus: 95, preco: 1000, nivel: 28, exclusivo: true },
  armadura_draconiana: { nome: 'Armadura Draconiana', emoji: '🐲', tipo: 'armadura', bonus: 20, preco: 1000, nivel: 20, exclusivo: true },
  manto_eclipse:       { nome: 'Manto do Eclipse',    emoji: '🌑', tipo: 'armadura', bonus: 30, preco: 1000, nivel: 30, exclusivo: true },
  egide_celestial:     { nome: 'Égide Celestial',     emoji: '🛡️', tipo: 'armadura', bonus: 45, preco: 1000, nivel: 35, exclusivo: true },
})

// inicio = lance inicial | compra = compra direta | raro = só aparece 25% das vezes
const POOL_NPC = [
  { item: 'gema_rubi',           qtd: 5, inicio: 600,   compra: 1800 },
  { item: 'gema_safira',         qtd: 3, inicio: 700,   compra: 2100 },
  { item: 'cristal_sombrio',     qtd: 2, inicio: 1000,  compra: 3000 },
  { item: 'diamante_negro',      qtd: 1, inicio: 1500,  compra: 4500 },
  { item: 'estrela_caida',       qtd: 1, inicio: 4000,  compra: 12000, raro: true },
  { item: 'adaga_crepusculo',    qtd: 1, inicio: 4000,  compra: 12000, raro: true },
  { item: 'armadura_draconiana', qtd: 1, inicio: 6000,  compra: 18000, raro: true },
  { item: 'machado_trovao',      qtd: 1, inicio: 12000, compra: 36000, raro: true },
  { item: 'manto_eclipse',       qtd: 1, inicio: 15000, compra: 45000, raro: true },
  { item: 'cajado_aurora',       qtd: 1, inicio: 25000, compra: 75000, raro: true },
  { item: 'egide_celestial',     qtd: 1, inicio: 30000, compra: 90000, raro: true },
]

function npcSpawn() {
  const t = Date.now()
  E.proxNpc ??= 0
  if (t < E.proxNpc) return false
  E.proxNpc = t + rnd(2 * HORA, 5 * HORA)
  const ativos = E.lista.filter((l) => l.vendedor === 'npc').length
  if (ativos >= 3 || E.lista.length >= MAX_GERAL) return false
  const pool = POOL_NPC.filter((p) => ITENS[p.item])
  const raros = pool.filter((p) => p.raro)
  const comuns = pool.filter((p) => !p.raro)
  const lista = (Math.random() < 0.25 && raros.length) || !comuns.length ? raros : comuns
  if (!lista.length) return false
  const p = lista[rnd(0, lista.length - 1)]
  const n = E.prox++
  E.lista.push({ n, item: p.item, qtd: p.qtd, vendedor: 'npc', vendedorNome: '🧙 Mercador das Sombras', lance: p.inicio, compra: p.compra, lancador: null, lancadorNome: null, fim: t + 3 * HORA })
  log(`🧙 O Mercador das Sombras trouxe ${nomeItem(p.item)} x${p.qtd} (#${n})`)
  return true
}

export async function cmdLeilao({ id }) {
  return '🔨 O leilão foi *desativado*. Use o *!mercado* para vender e comprar.' // LEILAO DESATIVADO
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  await encerrar()
  const t = Date.now()
  const itens = E.lista.map((l) =>
    `*#${l.n}* ${nomeItem(l.item)} x${l.qtd}\n   👤 ${l.vendedorNome}\n   💰 ${l.lancador ? `Lance: ${l.lance} (${l.lancadorNome})` : `Preço inicial: ${l.lance}`}${l.compra ? `\n   🛒 Compra direta: ${l.compra}` : ''}\n   ⏳ ${fmtTempo(l.fim - t)}`
  ).join('\n\n') || 'Nenhum item em leilão agora.'
  const hist = E.hist.length ? `\n${L}\n📜 *Últimos resultados*\n${E.hist.join('\n')}` : ''
  return `🏷️ *LEILÃO*\n${L}\n${itens}${hist}\n${L}\nDar lance: *!lance N valor* | Comprar já: *!comprarleilao N*\nVender: *!leiloar item preco*`
}

export async function cmdLeiloar({ id, args }) {
  return '🔨 O leilão foi *desativado*. Use o *!mercado* para vender e comprar.' // LEILAO DESATIVADO
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  await encerrar()
  const uso = '⚠️ Use: *!leiloar item preco [qtd] [horas]*\nExemplo: *!leiloar gema_rubi 500*\nVeja os ids em *!inventario*'
  const chave = acharItem(args[0])
  const preco = num(args[1])
  const qtd = args[2] === undefined ? 1 : num(args[2])
  const horas = args[3] === undefined ? HORAS_PADRAO : num(args[3])
  if (!chave || !preco || !qtd || !horas) return uso
  const compra = args[4] === undefined ? null : num(args[4])
  if (args[4] !== undefined && (!compra || compra <= preco)) return '⚠️ O preço de compra direta tem que ser maior que o preço inicial.'
  if (horas < 1 || horas > HORAS_MAX) return `⚠️ A duração tem que ser de 1 a ${HORAS_MAX} horas.`
  j.inventario ??= {}
  const tem = j.inventario[chave] || 0
  if (tem < qtd) return `⚠️ Você só tem ${tem} desse item na mochila (itens equipados não podem ser leiloados).`
  if (E.lista.filter((l) => l.vendedor === id).length >= MAX_POR_JOGADOR) return `⚠️ Você já tem ${MAX_POR_JOGADOR} leilões ativos.`
  if (E.lista.length >= MAX_GERAL) return '⚠️ O leilão está lotado. Tente mais tarde.'

  j.inventario[chave] -= qtd
  if (j.inventario[chave] <= 0) delete j.inventario[chave]
  const n = E.prox++
  E.lista.push({ n, item: chave, qtd, vendedor: id, vendedorNome: j.nome || 'Herói', lance: preco, compra, lancador: null, lancadorNome: null, fim: Date.now() + horas * HORA })
  await salvar()
  gravar()
  return `🏷️ *ITEM NO LEILÃO!*\n${L}\n*#${n}* ${nomeItem(chave)} x${qtd}\n💰 Preço inicial: ${preco}\n⏳ Dura ${horas}h\n${compra ? `🛒 Compra direta: ${compra}\n` : ''}Quem quiser: *!lance ${n} valor*`
}

export async function cmdLance({ id, args }) {
  return '🔨 O leilão foi *desativado*. Use o *!mercado* para vender e comprar.' // LEILAO DESATIVADO
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  await encerrar()
  const n = num(args[0])
  const valor = num(args[1])
  if (!n || !valor) return '⚠️ Use: *!lance N valor*\nExemplo: *!lance 3 800*\nVeja os números em *!leilao*'
  const l = E.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Esse leilão não existe ou já acabou.'
  if (l.vendedor === id) return '⚠️ Você não pode dar lance no seu próprio leilão.'
  const minimo = l.lancador ? Math.max(l.lance + 1, Math.ceil(l.lance * 1.05)) : l.lance
  if (valor < minimo) return `⚠️ O lance mínimo agora é *${minimo}* ouro.`
  if (l.compra && valor >= l.compra) return `⚠️ Esse valor já cobre a compra direta. Use *!comprarleilao ${l.n}* pra levar agora.`
  const ehMesmo = l.lancador === id
  const custo = ehMesmo ? valor - l.lance : valor
  if ((j.ouro || 0) < custo) return `⚠️ Você não tem ouro suficiente. Precisa de ${custo}, tem ${j.ouro || 0}.`

  if (l.lancador && !ehMesmo) {
    const prev = buscarJogador(l.lancador)
    if (prev) prev.ouro = (prev.ouro || 0) + l.lance
  }
  j.ouro -= custo
  l.lance = valor
  l.lancador = id
  l.lancadorNome = j.nome || 'Herói'
  if (l.fim - Date.now() < 2 * MIN) l.fim += 2 * MIN
  await salvar()
  gravar()
  return `🔨 *LANCE ACEITO!*\n${L}\n*#${l.n}* ${nomeItem(l.item)} x${l.qtd}\n💰 Seu lance: ${valor}\n⏳ ${fmtTempo(l.fim - Date.now())}\n(Se alguém cobrir, o ouro volta pra você.)`
}

export async function cmdCancelarLeilao({ id, args }) {
  return '🔨 O leilão foi *desativado*. Use o *!mercado* para vender e comprar.' // LEILAO DESATIVADO
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  await encerrar()
  const n = num(args[0])
  if (!n) return '⚠️ Use: *!cancelarleilao N*'
  const l = E.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Esse leilão não existe ou já acabou.'
  if (l.vendedor !== id) return '⚠️ Esse leilão não é seu.'
  if (l.lancador) return '⚠️ Já tem lance nesse leilão, não dá pra cancelar.'
  darItem(j, l.item, l.qtd)
  E.lista = E.lista.filter((x) => x !== l)
  await salvar()
  gravar()
  return `✅ Leilão #${n} cancelado. ${nomeItem(l.item)} x${l.qtd} voltou pra sua mochila.`
}

export async function cmdComprarLeilao({ id, args }) {
  return '🔨 O leilão foi *desativado*. Use o *!mercado* para vender e comprar.' // LEILAO DESATIVADO
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  await encerrar()
  const n = num(args[0])
  if (!n) return '⚠️ Use: *!comprarleilao N*\nVeja os números em *!leilao*'
  const l = E.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Esse leilão não existe ou já acabou.'
  if (!l.compra) return '⚠️ Esse leilão não tem compra direta.'
  if (l.vendedor === id) return '⚠️ Você não pode comprar o seu próprio leilão.'
  if (l.lance >= l.compra) return '⚠️ Os lances já chegaram no preço de compra direta.'
  const jaPago = l.lancador === id ? l.lance : 0
  const custo = l.compra - jaPago
  if ((j.ouro || 0) < custo) return `⚠️ Você não tem ouro suficiente. Precisa de ${custo}, tem ${j.ouro || 0}.`

  if (l.lancador && l.lancador !== id) {
    const prev = buscarJogador(l.lancador)
    if (prev) prev.ouro = (prev.ouro || 0) + l.lance
  }
  j.ouro -= custo
  const vend = buscarJogador(l.vendedor)
  const taxa = Math.floor(l.compra * TAXA)
  if (vend) vend.ouro = (vend.ouro || 0) + l.compra - taxa
  darItem(j, l.item, l.qtd)
  log(`🛒 ${nomeItem(l.item)} x${l.qtd}: ${j.nome || 'Herói'} comprou de ${l.vendedorNome} por ${l.compra} ouro (compra direta)`)
  E.lista = E.lista.filter((x) => x !== l)
  await salvar()
  gravar()
  return `🛒 *COMPRA DIRETA!*\n${L}\n${nomeItem(l.item)} x${l.qtd}\n💰 Você pagou ${l.compra} ouro\nO item já está na sua mochila.`
}
