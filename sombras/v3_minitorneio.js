// MDS MINI TORNEIO - o admin monta, o jogo sorteia a chave e luta tudo (mata-mata) usando o motor do !duelar.
//  Admin:  !mt criar NOME [vagas=16] [nivel=0] · !mt premio 1|2|3 ouro N | item CHAVE QTD | vip DIAS | titulo TEXTO
//          !mt abrir · !mt iniciar · !mt cancelar · !mt limpar
//  Jogador: !mt (situacao) · !mt entrar · !mt sair · !mt chave
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, salvar, todosJogadores } from './banco.js'
import { ITENS } from './loja.js'
import { ehAdmin } from './admin.js'
import { simularDuelo } from './pvp.js'
import { darVip } from './v3_vip.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'minitorneio.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json')
const L = '━━━━━━━━━━━━━━━━━━'
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const dorme = (ms) => new Promise((r) => setTimeout(r, ms))
const MEDALHA = { 1: '🥇', 2: '🥈', 3: '🥉' }
let T = null, SOCK = null, rodando = false
const novo = () => ({ estado: 'nenhum', nome: '', vagas: 16, nivel: 0, inscritos: [], premios: { 1: [], 2: [], 3: [] }, rodadas: [], campeao: null })
const ler = () => { if (T) return T; try { T = { ...novo(), ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch { T = novo() } return T }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(T, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[mt] gravar:', e?.message) } }
const grupoAlvo = () => { try { const g = JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')); return g.principal || g.chefes || null } catch { return null } }
async function enviar(texto) { const g = grupoAlvo(); if (!g || !SOCK) return false; try { await SOCK.sendMessage(g, { text: texto }); return true } catch { return false } }
const nomeDe = (id) => buscarJogador(id)?.nome || '???'

function descPremio(p) {
  if (p.t === 'ouro') return `💰 ${fmt(p.n)} ouro`
  if (p.t === 'item') return `${ITENS[p.k]?.emoji || '🎁'} ${ITENS[p.k]?.nome || p.k} x${p.n}`
  if (p.t === 'vip') return `👑 ${p.n} dia(s) de VIP`
  if (p.t === 'titulo') return `🏅 Título “${p.s}”`
  return '?'
}
const listaPremios = (t, pos) => (t.premios[pos] || []).map(descPremio).join(' + ') || '—'
function pagar(j, p) {
  if (p.t === 'ouro') j.ouro = (j.ouro || 0) + p.n
  else if (p.t === 'item') { j.inventario ??= {}; j.inventario[p.k] = (j.inventario[p.k] || 0) + p.n }
  else if (p.t === 'vip') darVip(j, p.n)
  else if (p.t === 'titulo') { j.titulosExtra ??= []; if (!j.titulosExtra.includes(p.s)) j.titulosExtra.push(p.s) }
}
function situacao(t) {
  if (t.estado === 'nenhum') return '🏟️ Não há mini torneio no momento.'
  const topo = `🏟️ *${t.nome.toUpperCase()}*\n${L}\n`
  const prem = `\n🏆 Prêmios:\n🥇 ${listaPremios(t, 1)}\n🥈 ${listaPremios(t, 2)}\n🥉 ${listaPremios(t, 3)}`
  if (t.estado === 'aberto') return `${topo}📝 *INSCRIÇÕES ABERTAS*\n👥 ${t.inscritos.length}/${t.vagas}${t.nivel ? ` · nível mínimo ${t.nivel}` : ''}${prem}\n${L}\n➡️ *!mt entrar* · *!mt sair*\n${t.inscritos.length ? '\n' + t.inscritos.map((i) => '• ' + nomeDe(i)).join('\n') : ''}`
  if (t.estado === 'montando') return `${topo}🛠️ O admin está montando o torneio (prêmios/inscrições).${prem}`
  if (t.estado === 'encerrado') return `${topo}🏁 *ENCERRADO*\n👑 Campeão: *${nomeDe(t.campeao)}*${prem}\n\n*!mt chave* para rever as lutas.`
  return topo + '⚔️ Em andamento...'
}
const nomeRodada = (n, total) => (n === total - 1 ? 'FINAL' : n === total - 2 ? 'SEMIFINAL' : n === total - 3 ? 'QUARTAS' : `RODADA ${n + 1}`)
function textoRodada(t, n) {
  const r = t.rodadas[n]; if (!r) return ''
  return `⚔️ *${nomeRodada(n, t.rodadas.length)}*\n` + r.map((m) => m.b ? `• ${nomeDe(m.a)} ${m.v === m.a ? '✅' : '❌'} x ${m.v === m.b ? '✅' : '❌'} ${nomeDe(m.b)}` : `• ${nomeDe(m.a)} avança (sem adversário) ✅`).join('\n')
}
function jogar(ia, ib) {
  const a = buscarJogador(ia), b = buscarJogador(ib)
  if (!a || !b) return a ? ia : ib
  try { return simularDuelo(a, b) === 'a' ? ia : ib } catch { return Math.random() < 0.5 ? ia : ib }
}
function montarChave(ids) {
  const emb = [...ids].sort(() => Math.random() - 0.5)
  let tam = 2; while (tam < emb.length) tam *= 2
  const byes = tam - emb.length, rodadas = []; let atuais = emb, pri = true
  for (;;) {
    const pares = [], next = []; let k = 0
    // na 1a rodada os byes (quem avanca direto) vem primeiro
    const lista = [...atuais]
    if (pri) { for (let i = 0; i < byes; i++) pares.push({ a: lista.shift(), b: null }) }
    while (lista.length) { const a = lista.shift(), b = lista.shift(); pares.push({ a, b: b ?? null }) }
    rodadas.push(pares); pri = false
    for (const m of pares) { m.v = m.b ? jogar(m.a, m.b) : m.a; next.push(m.v) }
    if (next.length === 1) return rodadas
    atuais = next
  }
}
async function executar(t) {
  rodando = true
  try {
    await enviar(`🔔 *${t.nome.toUpperCase()}* vai começar! ${t.inscritos.length} lutadores. Boa sorte!`)
    t.estado = 'rodando'; t.rodadas = montarChave(t.inscritos); gravar()
    for (let n = 0; n < t.rodadas.length; n++) { await dorme(6000); await enviar(textoRodada(t, n)) }
    const final = t.rodadas[t.rodadas.length - 1][0], campeao = final.v, vice = final.b === campeao ? final.a : final.b
    const semi = t.rodadas.length >= 2 ? t.rodadas[t.rodadas.length - 2].map((m) => (m.v === m.a ? m.b : m.a)).filter(Boolean) : []
    const terceiro = semi.length ? semi[Math.floor(Math.random() * semi.length)] : null
    // 3o lugar: lutam os dois semifinalistas derrotados, se houver dois
    let terc = terceiro; if (semi.length === 2) terc = jogar(semi[0], semi[1])
    t.campeao = campeao; t.podio = { 1: campeao, 2: vice, 3: terc }
    const linhas = []
    for (const pos of [1, 2, 3]) { const id = t.podio[pos]; if (!id) continue; const j = buscarJogador(id); if (!j) continue; for (const p of t.premios[pos] || []) pagar(j, p); if (pos === 1) { j.titulosExtra ??= []; const ti = `🏟️ Campeão: ${t.nome}`; if (!j.titulosExtra.includes(ti)) j.titulosExtra.push(ti) } linhas.push(`${MEDALHA[pos]} *${j.nome}* — ${listaPremios(t, pos)}`) }
    t.estado = 'encerrado'; gravar(); await salvar()
    await dorme(4000)
    await enviar(`🏆 *${t.nome.toUpperCase()} — RESULTADO*\n${L}\n${linhas.join('\n')}\n${L}\nParabéns aos campeões! 🎉`)
  } catch (e) { console.log('[mt] erro:', e?.message); t.estado = 'aberto'; gravar() } finally { rodando = false }
}
const lutadorOk = (j, t) => (j.nivel || 1) >= (t.nivel || 0)

async function cmdMt({ id, args }) {
  const t = ler(), sub = String(args?.[0] || '').toLowerCase(), adm = ehAdmin(id), a = (args || []).map(String)
  const resto = a.slice(1)
  if (['criar', 'premio', 'prêmio', 'abrir', 'iniciar', 'cancelar', 'limpar'].includes(sub) && !adm) return '⛔ Só administradores podem usar isso.'
  if (sub === 'criar') {
    if (rodando || t.estado === 'rodando') return '⚠️ Há um torneio rodando agora.'
    const novoT = novo(), nome = []
    for (const p of resto) { const m = p.match(/^(vagas|nivel|nível)=(\d+)$/i); if (m) { if (m[1].toLowerCase() === 'vagas') novoT.vagas = Math.min(64, Math.max(2, +m[2])); else novoT.nivel = +m[2] } else nome.push(p) }
    novoT.nome = nome.join(' ').slice(0, 30) || 'Mini Torneio'; novoT.estado = 'montando'; T = novoT; gravar()
    return `✅ Torneio *${novoT.nome}* criado (${novoT.vagas} vagas${novoT.nivel ? `, nível ${novoT.nivel}+` : ''}).\nAgora defina os prêmios:\n*!mt premio 1 ouro 50000*\n*!mt premio 1 item ovo_pet_raro 1*\n*!mt premio 1 vip 7*\n*!mt premio 1 titulo Lenda*\nDepois: *!mt abrir* e, quando lotar, *!mt iniciar*.`
  }
  if (sub === 'premio' || sub === 'prêmio') {
    if (!['montando', 'aberto'].includes(t.estado)) return '⚠️ Crie um torneio primeiro: *!mt criar NOME*'
    const pos = parseInt(resto[0]), tipo = String(resto[1] || '').toLowerCase()
    if (![1, 2, 3].includes(pos)) return 'Use: *!mt premio 1|2|3 ouro N* · *item CHAVE QTD* · *vip DIAS* · *titulo TEXTO* · *limpar*'
    if (tipo === 'limpar') { t.premios[pos] = []; gravar(); return `✅ Prêmios do ${pos}º lugar limpos.` }
    let p = null
    if (tipo === 'ouro') { const n = parseInt(resto[2]); if (n > 0) p = { t: 'ouro', n: Math.min(n, 50000000) } }
    else if (tipo === 'item') { const k = resto[2], n = parseInt(resto[3]) || 1; if (!ITENS[k]) return `⚠️ Item "${k}" não existe. Veja *!itens*.`; p = { t: 'item', k, n: Math.min(n, 999) } }
    else if (tipo === 'vip') { const n = parseInt(resto[2]); if (n > 0 && n <= 365) p = { t: 'vip', n } }
    else if (tipo === 'titulo' || tipo === 'título') { const s = resto.slice(2).join(' ').replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 24); if (s) p = { t: 'titulo', s: '🏅 ' + s } }
    if (!p) return 'Use: *!mt premio 1|2|3 ouro N* · *item CHAVE QTD* · *vip DIAS* · *titulo TEXTO*'
    t.premios[pos].push(p); gravar(); return `✅ ${pos}º lugar: ${listaPremios(t, pos)}`
  }
  if (sub === 'abrir') {
    if (t.estado !== 'montando') return '⚠️ Crie um torneio antes (*!mt criar NOME*).'
    t.estado = 'aberto'; gravar()
    await enviar(`📣 *${t.nome.toUpperCase()}* — INSCRIÇÕES ABERTAS!\n🏆 🥇 ${listaPremios(t, 1)}\n🥈 ${listaPremios(t, 2)}\n🥉 ${listaPremios(t, 3)}\n👥 ${t.vagas} vagas${t.nivel ? ` · nível ${t.nivel}+` : ''}\n➡️ *!mt entrar*`)
    return '✅ Inscrições abertas e anunciadas no grupo principal.'
  }
  if (sub === 'iniciar') {
    if (t.estado !== 'aberto') return '⚠️ O torneio não está com inscrições abertas.'
    if (rodando) return '⚠️ Já está rodando.'
    t.inscritos = t.inscritos.filter((i) => buscarJogador(i))
    if (t.inscritos.length < 2) return '⚠️ Precisa de pelo menos 2 inscritos.'
    executar(t); return `🚀 Torneio iniciado com ${t.inscritos.length} lutadores. O resultado sai no grupo em instantes.`
  }
  if (sub === 'cancelar' || sub === 'limpar') { if (rodando) return '⚠️ Está rodando, espere acabar.'; T = novo(); gravar(); return '✅ Torneio removido.' }
  if (sub === 'entrar') {
    const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
    if (t.estado !== 'aberto') return t.estado === 'nenhum' ? '🏟️ Não há torneio aberto.' : '⚠️ As inscrições não estão abertas.'
    if (t.inscritos.includes(id)) return '✅ Você já está inscrito.'
    if (t.inscritos.length >= t.vagas) return '⚠️ Vagas esgotadas.'
    if (!lutadorOk(j, t)) return `⚠️ Nível mínimo: ${t.nivel}.`
    t.inscritos.push(id); gravar(); return `✅ *${j.nome}* inscrito! (${t.inscritos.length}/${t.vagas})`
  }
  if (sub === 'sair') { if (t.estado !== 'aberto') return '⚠️ Não dá pra sair agora.'; t.inscritos = t.inscritos.filter((i) => i !== id); gravar(); return '✅ Inscrição cancelada.' }
  if (sub === 'chave') { if (!t.rodadas?.length) return '⚠️ Ainda não há chave.'; return `🏟️ *${t.nome.toUpperCase()}*\n${L}\n` + t.rodadas.map((_, n) => textoRodada(t, n)).join('\n\n') }
  return situacao(t) + (adm ? `\n${L}\n🛠️ Admin: *!mt criar* · *premio* · *abrir* · *iniciar* · *cancelar*` : '')
}
const feitos = new WeakSet()
export function hookMT(sock) { SOCK = sock; try { if (sock && !feitos.has(sock)) feitos.add(sock) } catch {} return false }
export function instalarMT(COMANDOS) { COMANDOS['!mt'] = cmdMt; COMANDOS['!minitorneio'] = cmdMt }
export const _t = { montarChave, reset() { T = null } }
