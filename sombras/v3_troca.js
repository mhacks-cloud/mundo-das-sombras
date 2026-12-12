// MDS TROCAS - troca segura entre dois jogadores (itens + ouro), os dois precisam confirmar.
//  !troca NOME            abre a troca com NOME        !troca ver            mostra as ofertas
//  !troca add ITEM [qtd]  coloca item na oferta        !troca tirar ITEM     tira item
//  !troca ouro N          define o ouro oferecido      !troca confirmar      confirma (os dois)
//  !troca cancelar        cancela
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, salvar, todosJogadores } from './banco.js'
import { ITENS } from './loja.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados'), LOG = join(DADOS, 'trocas_log.json')
const L = '━━━━━━━━━━━━━━━━━━'
const CFG = { nivelMin: 10, expira: 10 * 60000, porDia: 8, ouroDia: 2000000, taxaOuro: 0.05, maxItens: 12 }
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const norm = (t) => String(t || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const hoje = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)
const sessoes = new Map()   // idJogador -> sessao (a mesma sessao fica nos dois ids)

function achar(nome, exceto) {
  const k = norm(nome); if (!k) return null
  const todos = todosJogadores().filter((x) => x.id !== exceto)
  const ex = todos.find((x) => norm(x.nome) === k); if (ex) return ex
  const p = todos.filter((x) => norm(x.nome).includes(k)); return p.length === 1 ? p[0] : null
}
function ativa(id) { const s = sessoes.get(id); if (!s) return null; if (s.fim < Date.now()) { sessoes.delete(s.a.id); sessoes.delete(s.b.id); return null } return s }
const lado = (s, id) => (s.a.id === id ? s.a : s.b)
const outro = (s, id) => (s.a.id === id ? s.b : s.a)
function achaItem(j, txt) {
  const inv = j.inventario || {}, k = String(txt || '').toLowerCase()
  if (Object.hasOwn(inv, k) && ITENS[k]) return k
  const n = norm(txt); if (!n) return null
  const c = Object.keys(inv).filter((x) => inv[x] > 0 && ITENS[x] && (norm(x) === n || norm(ITENS[x].nome) === n))
  if (c.length === 1) return c[0]
  const p = Object.keys(inv).filter((x) => inv[x] > 0 && ITENS[x] && (norm(ITENS[x].nome).includes(n) || norm(x).includes(n)))
  return p.length === 1 ? p[0] : null
}
function resumoLado(l, j) {
  const it = Object.entries(l.itens).map(([k, q]) => `   ${ITENS[k]?.emoji || '📦'} ${ITENS[k]?.nome || k} x${q}`)
  if (l.ouro) it.push(`   💰 ${fmt(l.ouro)} ouro`)
  return `${l.ok ? '✅' : '⏳'} *${j.nome}* oferece:\n${it.join('\n') || '   _nada ainda_'}`
}
function texto(s) {
  const ja = buscarJogador(s.a.id), jb = buscarJogador(s.b.id)
  return `🤝 *TROCA*\n${L}\n${resumoLado(s.a, ja)}\n${L}\n${resumoLado(s.b, jb)}\n${L}\n*!troca add ITEM [qtd]* · *!troca ouro N* · *!troca confirmar* · *!troca cancelar*\n💸 Taxa de ${CFG.taxaOuro * 100}% sobre o ouro recebido.`
}
function limpaOk(s) { s.a.ok = false; s.b.ok = false }
function log(reg) { try { let l = []; try { l = JSON.parse(fs.readFileSync(LOG, 'utf8')) } catch {} l.push(reg); l = l.slice(-300); fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(LOG, JSON.stringify(l)) } catch {} }
const uso = (j) => { j.trocas ??= {}; if (j.trocas.dia !== hoje()) j.trocas = { dia: hoje(), n: 0, ouro: 0 }; return j.trocas }

async function cmdTroca({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.id ??= id
  const sub = String(args?.[0] || '').toLowerCase()
  let s = ativa(id)
  if (!sub) return s ? texto(s) : `🤝 *TROCAS*\n${L}\nTroque itens e ouro com segurança:\n1) *!troca NomeDoJogador*\n2) cada um usa *!troca add ITEM qtd* e/ou *!troca ouro N*\n3) os dois usam *!troca confirmar*\nNível mínimo ${CFG.nivelMin}. Limite de ${CFG.porDia} trocas por dia.`
  if (sub === 'cancelar' || sub === 'cancel') { if (!s) return '⚠️ Você não está em nenhuma troca.'; sessoes.delete(s.a.id); sessoes.delete(s.b.id); return '❌ Troca cancelada.' }
  if (sub === 'ver') return s ? texto(s) : '⚠️ Você não está em nenhuma troca.'

  if (['add', 'adicionar', 'tirar', 'remover', 'ouro', 'confirmar', 'ok'].includes(sub)) {
    if (!s) return '⚠️ Você não está em nenhuma troca. Comece com *!troca NomeDoJogador*'
    const eu = lado(s, id), ele = outro(s, id), je = buscarJogador(ele.id)
    if (sub === 'add' || sub === 'adicionar') {
      const rest = args.slice(1); let q = 1
      if (rest.length > 1 && /^\d{1,5}$/.test(rest[rest.length - 1])) q = Number(rest.pop())
      const k = achaItem(j, rest.join(' ')); if (!k) return '⚠️ Item não encontrado na sua mochila. Veja *!inventario*.'
      if (!Number.isInteger(q) || q < 1) return '⚠️ Quantidade inválida.'
      const novo = (eu.itens[k] || 0) + q
      if ((j.inventario[k] || 0) < novo) return `⚠️ Você só tem ${j.inventario[k] || 0}x ${ITENS[k].nome}.`
      if (!(k in eu.itens) && Object.keys(eu.itens).length >= CFG.maxItens) return `⚠️ Máximo de ${CFG.maxItens} tipos de item por troca.`
      eu.itens[k] = novo; limpaOk(s); return texto(s)
    }
    if (sub === 'tirar' || sub === 'remover') { const k = achaItem({ inventario: Object.fromEntries(Object.keys(eu.itens).map((x) => [x, 1])) }, args.slice(1).join(' ')); if (!k) return '⚠️ Esse item não está na sua oferta.'; delete eu.itens[k]; limpaOk(s); return texto(s) }
    if (sub === 'ouro') {
      const v = Number(String(args[1] || '').replace(/[.,]/g, '')); if (!Number.isInteger(v) || v < 0) return 'Use: *!troca ouro 5000* (0 tira o ouro)'
      if ((j.ouro || 0) < v) return `⚠️ Você só tem ${fmt(j.ouro)} de ouro.`
      eu.ouro = v; limpaOk(s); return texto(s)
    }
    // confirmar
    if (!Object.keys(eu.itens).length && !eu.ouro && !Object.keys(ele.itens).length && !ele.ouro) return '⚠️ A troca está vazia.'
    eu.ok = true
    if (!ele.ok) return `${texto(s)}\n✅ Você confirmou. Falta *${je?.nome}* confirmar com *!troca confirmar*.`
    return await executar(s)
  }

  // abrir troca
  if (s) return `⚠️ Você já está numa troca. Use *!troca ver* ou *!troca cancelar*.\n${texto(s)}`
  if ((j.nivel || 0) < CFG.nivelMin) return `🔒 Trocas a partir do nível ${CFG.nivelMin}.`
  const alvo = achar(args.join(' '), id)
  if (!alvo) return '⚠️ Jogador não encontrado (ou mais de um com esse nome). Use o nome do personagem.'
  if ((alvo.nivel || 0) < CFG.nivelMin) return `⚠️ ${alvo.nome} ainda não pode trocar (nível ${CFG.nivelMin}).`
  if (ativa(alvo.id)) return `⚠️ ${alvo.nome} já está numa troca.`
  if (uso(j).n >= CFG.porDia) return `⚠️ Você já fez ${CFG.porDia} trocas hoje.`
  s = { a: { id, itens: {}, ouro: 0, ok: false }, b: { id: alvo.id, itens: {}, ouro: 0, ok: false }, fim: Date.now() + CFG.expira }
  sessoes.set(id, s); sessoes.set(alvo.id, s)
  return `🤝 *TROCA ABERTA* entre *${j.nome}* e *${alvo.nome}*!\n${L}\n👉 *${alvo.nome}*: use *!troca ver* e depois *!troca add ITEM qtd* / *!troca ouro N*.\nCada um confirma com *!troca confirmar*. Expira em 10 minutos.`
}

async function executar(s) {
  const ja = buscarJogador(s.a.id), jb = buscarJogador(s.b.id)
  const falha = (m) => { limpaOk(s); return `⚠️ Troca NÃO realizada: ${m}\nAjuste as ofertas e confirmem de novo.` }
  if (!ja || !jb) { sessoes.delete(s.a.id); sessoes.delete(s.b.id); return '⚠️ Jogador não existe mais. Troca cancelada.' }
  for (const [l, jj] of [[s.a, ja], [s.b, jb]]) {
    for (const [k, q] of Object.entries(l.itens)) if ((jj.inventario?.[k] || 0) < q) return falha(`${jj.nome} não tem mais ${q}x ${ITENS[k]?.nome || k}.`)
    if ((jj.ouro || 0) < l.ouro) return falha(`${jj.nome} não tem mais ${fmt(l.ouro)} de ouro.`)
    const u = uso(jj); if (u.n >= CFG.porDia) return falha(`${jj.nome} atingiu o limite de ${CFG.porDia} trocas hoje.`)
    if (u.ouro + l.ouro > CFG.ouroDia) return falha(`${jj.nome} passaria do limite diário de ${fmt(CFG.ouroDia)} de ouro enviado.`)
  }
  for (const [l, de, para] of [[s.a, ja, jb], [s.b, jb, ja]]) {
    para.inventario ??= {}
    for (const [k, q] of Object.entries(l.itens)) { de.inventario[k] -= q; if (de.inventario[k] <= 0) delete de.inventario[k]; para.inventario[k] = (para.inventario[k] || 0) + q }
    if (l.ouro) { de.ouro -= l.ouro; para.ouro = (para.ouro || 0) + Math.floor(l.ouro * (1 - CFG.taxaOuro)); uso(de).ouro += l.ouro }
  }
  uso(ja).n++; uso(jb).n++
  sessoes.delete(s.a.id); sessoes.delete(s.b.id)
  await salvar()
  log({ t: Date.now(), a: { id: ja.id, nome: ja.nome, itens: s.a.itens, ouro: s.a.ouro }, b: { id: jb.id, nome: jb.nome, itens: s.b.itens, ouro: s.b.ouro } })
  return `🤝 *TROCA CONCLUÍDA!*\n${L}\n${resumoLado({ ...s.a, ok: true }, ja)}\n${L}\n${resumoLado({ ...s.b, ok: true }, jb)}\n${L}\nBoa negociação! 🎉`
}
export function instalarTroca(COMANDOS) { COMANDOS['!troca'] = cmdTroca; COMANDOS['!trocar'] ??= cmdTroca }
export const _t = { sessoes, cmdTroca, CFG }
