// MDS MERCADO v2 - numeracao sempre compacta (1,2,3...) + imagem no !mercado
// Quando um anuncio sai (vendido ou cancelado) os numeros sao refeitos: 1..N. Vazio = volta pro 1.
import fs from 'node:fs'
import path from 'node:path'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

const AQUI = dirname(fileURLToPath(import.meta.url))
const ARQ = path.resolve(AQUI, 'mercado.json')                       // o instalador acerta este caminho
const IMG = join(AQUI, '..', 'imagens', 'mercado.jpg')
let imgBuf = null
const imagem = () => { if (imgBuf) return imgBuf; try { imgBuf = fs.readFileSync(IMG) } catch {} return imgBuf }

const TAXA = 0.05, MAX_POR_JOGADOR = 5, POR_PAGINA = 10
const num = (v) => (/^\d{1,9}$/.test(v || '') ? Number(v) : null)
const fmt = (n) => Number(n || 0).toLocaleString('pt-BR')
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji} ${ITENS[k].nome}` : k)
const attrs = (k) => { const i = ITENS[k]; if (!i) return ''; const p = []; if (i.tipo) p.push(i.tipo); if (i.bonus) p.push('+' + i.bonus); if (i.nivel) p.push('nív ' + i.nivel); return p.length ? ' [' + p.join(' · ') + ']' : '' }
const L = '━━━━━━━━━━━━━━━━━━'

// le sempre do disco (nunca fica desatualizado) e grava de forma atomica
function ler() {
  let M = { prox: 1, lista: [] }
  try { M = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch {}
  if (!Array.isArray(M.lista)) M.lista = []
  return M
}
function compactar(M) { M.lista.forEach((l, i) => { l.n = i + 1 }); M.prox = M.lista.length + 1 }
function gravar(M) {
  compactar(M)
  const tmp = ARQ + '.tmp'
  try { fs.writeFileSync(tmp, JSON.stringify(M)); fs.renameSync(tmp, ARQ) } catch (e) { console.log('[mercado] erro ao gravar:', e?.message) }
}

const qtdLivre = (j, k) => {
  const total = j.inventario?.[k] || 0
  const eq = Object.values(j.equipado || j.equip || {}).filter((v) => v === k).length
  return total - eq
}
// trava simples: um comando de mercado por vez (evita duas compras do mesmo anuncio)
let fila = Promise.resolve()
const serial = (fn) => (a) => { const r = fila.then(() => fn(a)); fila = r.catch(() => {}); return r }

async function anunciar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  const chave = (args[0] || '').toLowerCase(), qtd = num(args[1]), preco = num(args[2])
  if (!ITENS[chave] || !qtd || !preco) return '⚠️ Use: *!anunciar id qtd preço*\nExemplo: *!anunciar coroa_quebrada 1 800*\n(o preço é o total do lote)'
  const M = ler()
  if (M.lista.filter((x) => x.vendedor === id).length >= MAX_POR_JOGADOR) return `⚠️ Você já tem ${MAX_POR_JOGADOR} anúncios ativos.`
  const tem = qtdLivre(j, chave)
  if (tem < qtd) return `⚠️ Você só tem ${tem} desse item livre (equipados não entram).`
  j.inventario[chave] -= qtd
  if (j.inventario[chave] <= 0) delete j.inventario[chave]
  M.lista.push({ n: 0, item: chave, qtd, preco, vendedor: id, vendedorNome: j.nome || 'Herói' })
  gravar(M)
  await salvar()
  const n = M.lista.length
  return `🏪 *ANÚNCIO #${n}*\n${nomeItem(chave)} x${qtd}\n💰 ${fmt(preco)} ouro\nQuem quiser: *!comprarmercado ${n}*`
}

async function mercado({ args }) {
  const M = ler(); compactar(M)
  const img = imagem()
  if (!M.lista.length) { const t = `🏪 *MERCADO DAS SOMBRAS*\n${L}\nNenhum anúncio no momento.\nUse *!anunciar id qtd preço* pra vender.`; return img ? { imagem: img, legenda: t } : t }
  const pags = Math.ceil(M.lista.length / POR_PAGINA)
  const p = Math.min(pags, Math.max(1, num(args?.[0]) || 1))
  const fatia = M.lista.slice((p - 1) * POR_PAGINA, p * POR_PAGINA)
  const linhas = fatia.map((l) => `*#${l.n}* ${nomeItem(l.item)}${attrs(l.item)} x${l.qtd}\n     💰 ${fmt(l.preco)} · 👤 ${l.vendedorNome}`)
  const t = `🏪 *MERCADO DAS SOMBRAS*\n${L}\n${linhas.join('\n')}\n${L}\n📄 Página ${p}/${pags}${pags > 1 ? ` (*!mercado ${p < pags ? p + 1 : 1}*)` : ''}\n🛒 *!comprarmercado N* · 🔎 *!veranuncio N* · ❌ *!cancelaranuncio N*\n⚠️ Os números se refazem quando algo sai: confira o # antes de comprar.`
  return img ? { imagem: img, legenda: t } : t
}

async function comprar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  const n = num(args[0])
  if (!n) return '⚠️ Use: *!comprarmercado N* (veja os números em *!mercado*)'
  const M = ler(); compactar(M)
  const l = M.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Esse anúncio não existe ou já foi vendido.'
  if (l.vendedor === id) return '⚠️ Você não pode comprar o próprio anúncio. Use *!cancelaranuncio*.'
  if ((j.ouro || 0) < l.preco) return `⚠️ Falta ouro. Preço: ${fmt(l.preco)}, você tem ${fmt(j.ouro)}.`
  const v = buscarJogador(l.vendedor), recebe = Math.floor(l.preco * (1 - TAXA))
  j.ouro -= l.preco
  j.inventario[l.item] = (j.inventario[l.item] || 0) + l.qtd
  if (v) v.ouro = (v.ouro || 0) + recebe
  M.lista = M.lista.filter((x) => x !== l)
  gravar(M)
  await salvar()
  return `✅ *COMPRA FEITA!*\n${nomeItem(l.item)} x${l.qtd} por ${fmt(l.preco)} ouro\n(${l.vendedorNome} recebeu ${fmt(recebe)}, taxa de ${TAXA * 100}%)`
}

async function cancelar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  const n = num(args[0])
  const M = ler(); compactar(M)
  const l = M.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Esse anúncio não existe.'
  if (l.vendedor !== id) return '⚠️ Esse anúncio não é seu.'
  j.inventario[l.item] = (j.inventario[l.item] || 0) + l.qtd
  M.lista = M.lista.filter((x) => x !== l)
  gravar(M)
  await salvar()
  return `✅ Anúncio #${n} cancelado. ${nomeItem(l.item)} x${l.qtd} voltou pra mochila.`
}

async function ver({ args }) {
  const n = num(args[0])
  const M = ler(); compactar(M)
  const l = M.lista.find((x) => x.n === n)
  if (!l) return '⚠️ Use: *!veranuncio N* (veja os números em *!mercado*)'
  const i = ITENS[l.item] || {}
  const t = [`🔎 *ANÚNCIO #${l.n}*`, nomeItem(l.item) + ' x' + l.qtd]
  if (i.tipo) t.push('📂 Tipo: ' + i.tipo)
  if (i.bonus) t.push('✨ Bônus: +' + i.bonus)
  if (i.nivel) t.push('📈 Nível necessário: ' + i.nivel)
  if (i.descricao) t.push('📝 ' + i.descricao)
  if (i.preco) t.push('🏷️ Valor base: ' + fmt(i.preco) + ' ouro')
  t.push('💰 Preço do anúncio: ' + fmt(l.preco) + ' ouro', '👤 Vendedor: ' + l.vendedorNome, 'Comprar: *!comprarmercado ' + l.n + '*')
  return t.join('\n')
}

export function instalarMercado(COMANDOS) {
  COMANDOS['!mercado'] = mercado
  COMANDOS['!anunciar'] = serial(anunciar)
  COMANDOS['!comprarmercado'] = serial(comprar)
  COMANDOS['!cancelaranuncio'] = serial(cancelar)
  COMANDOS['!veranuncio'] = ver
  try { const M = ler(); compactar(M); gravar(M) } catch {}   // arruma os numeros que ja existem
}
export const _t = { ler, compactar }
