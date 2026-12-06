import { gravarJSON } from './gravar_seguro.js'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

const ARQ = path.join(path.dirname(fileURLToPath(import.meta.url)), 'mercado.json')
let M = { prox: 1, lista: [] }
try { M = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch {}
const gravar = () => { try { gravarJSON(ARQ, M) } catch {} }

const TAXA = 0.05
const MAX_POR_JOGADOR = 5
const num = (v) => (/^\d{1,9}$/.test(v || '') ? Number(v) : null)
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji} ${ITENS[k].nome}` : k)
const attrs = (k) => {
  const i = ITENS[k]; if (!i) return ''
  const p = []
  if (i.tipo) p.push(i.tipo)
  if (i.bonus) p.push('+' + i.bonus)
  if (i.nivel) p.push('nív ' + i.nivel)
  return p.length ? ' [' + p.join(' · ') + ']' : ''
}

// AJUSTAR: copie daqui a conta de "tem" que o leilao.js usa antes da linha 150
const qtdLivre = (j, k) => {
  const total = j.inventario?.[k] || 0
  const eq = Object.values(j.equipado || j.equip || {}).filter((v) => v === k).length
  return total - eq
}

export async function cmdAnunciar({ id, args }) {
  const j = buscarJogador(id); if (j) j.inventario ??= {}
  if (!j) return '⚠️ Você ainda não tem personagem.'
  const chave = (args[0] || '').toLowerCase()
  const qtd = num(args[1])
  const preco = num(args[2])
  if (!ITENS[chave] || !qtd || !preco)
    return '⚠️ Use: *!anunciar id qtd preço*\nExemplo: *!anunciar coroa_quebrada 1 800*\n(o preço é o total do lote)'
  if (M.lista.filter((x) => x.vendedor === id).length >= MAX_POR_JOGADOR)
    return `⚠️ Você já tem ${MAX_POR_JOGADOR} anúncios ativos.`
  const tem = qtdLivre(j, chave)
  if (tem < qtd) return `⚠️ Você só tem ${tem} desse item livre (equipados não entram).`

  j.inventario[chave] -= qtd
  if (j.inventario[chave] <= 0) delete j.inventario[chave]
  const n = M.prox++
  M.lista.push({ n, item: chave, qtd, preco, vendedor: id, vendedorNome: j.nome || 'Herói' })
  await salvar()
  gravar()
  return `🏪 *ANÚNCIO #${n}*\n${nomeItem(chave)} x${qtd}\n💰 ${preco} ouro\nQuem quiser: *!comprarmercado ${n}*`
}

export async function cmdMercado() {
  if (!M.lista.length) return '🏪 O mercado está vazio. Use *!anunciar* pra vender.'
  const linhas = M.lista.map((l) => `#${l.n} ${nomeItem(l.item)}${attrs(l.item)} x${l.qtd} — 💰 ${l.preco} (${l.vendedorNome})`)
  return `🏪 *MERCADO*\n${linhas.join('\n')}\n\nComprar: *!comprarmercado N* | Cancelar o seu: *!cancelaranuncio N*`
}

export async function cmdComprarMercado({ id, args }) {
  const j = buscarJogador(id); if (j) j.inventario ??= {}
  if (!j) return '⚠️ Você ainda não tem personagem.'
  const n = num(args[0])
  if (!n) return '⚠️ Use: *!comprarmercado N* (veja os números em *!mercado*)'
  const l = M.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Esse anúncio não existe ou já foi vendido.'
  if (l.vendedor === id) return '⚠️ Você não pode comprar o próprio anúncio. Use *!cancelaranuncio*.'
  if ((j.ouro || 0) < l.preco) return `⚠️ Faltam ouro. Preço: ${l.preco}, você tem ${j.ouro || 0}.`

  const v = buscarJogador(l.vendedor)
  j.ouro -= l.preco
  j.inventario[l.item] = (j.inventario[l.item] || 0) + l.qtd
  if (v) v.ouro = (v.ouro || 0) + Math.floor(l.preco * (1 - TAXA))
  M.lista = M.lista.filter((x) => x.n !== n)
  await salvar()
  gravar()
  return `✅ *COMPRA FEITA!*\n${nomeItem(l.item)} x${l.qtd} por ${l.preco} ouro\n(${l.vendedorNome} recebeu ${Math.floor(l.preco * (1 - TAXA))}, taxa de ${TAXA * 100}%)`
}

export async function cmdCancelarAnuncio({ id, args }) {
  const j = buscarJogador(id); if (j) j.inventario ??= {}
  if (!j) return '⚠️ Você ainda não tem personagem.'
  const n = num(args[0])
  const l = M.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Esse anúncio não existe.'
  if (l.vendedor !== id) return '⚠️ Esse anúncio não é seu.'
  j.inventario[l.item] = (j.inventario[l.item] || 0) + l.qtd
  M.lista = M.lista.filter((x) => x.n !== n)
  await salvar()
  gravar()
  return `✅ Anúncio #${n} cancelado. ${nomeItem(l.item)} x${l.qtd} voltou pra mochila.`
}

export async function cmdVerAnuncio({ args }) {
  const n = num(args[0])
  const l = M.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Use: *!veranuncio N* (veja os números em *!mercado*)'
  const i = ITENS[l.item] || {}
  const linhas = [`🔎 *ANÚNCIO #${l.n}*`, nomeItem(l.item) + ' x' + l.qtd]
  if (i.tipo) linhas.push('📂 Tipo: ' + i.tipo)
  if (i.bonus) linhas.push('✨ Bônus: +' + i.bonus)
  if (i.nivel) linhas.push('📈 Nível necessário: ' + i.nivel)
  if (i.descricao) linhas.push('📝 ' + i.descricao)
  if (i.preco) linhas.push('🏷️ Valor base: ' + i.preco + ' ouro')
  linhas.push('💰 Preço do anúncio: ' + l.preco + ' ouro')
  linhas.push('👤 Vendedor: ' + l.vendedorNome)
  linhas.push('Comprar: *!comprarmercado ' + l.n + '*')
  return linhas.join('\n')
}
