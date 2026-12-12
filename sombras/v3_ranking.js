// MDS - SISTEMA DE RANKING (substitui !ranking / !top e unifica !rankings)
//  • Várias categorias: poder (padrão), nível, riqueza, torre, arena, bestiário, caçadas, glória
//  • Ligas (Bronze → Lenda), setas de movimento desde a meia-noite (▲ ▼), sua posição e quanto falta para ultrapassar
//  • Ranking por classe, por guilda e de evolução da semana
//  • Comandos: !ranking [categoria] [página] | !ranking classe mago | !ranking guilda | !ranking semana | !ranking eu
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { todosJogadores, buscarJogador } from './banco.js'
import { CLASSES } from './config.js'
import { calcularPoder } from './poder.js'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const ARQ = path.join(AQUI, '..', 'dados', 'ranking_hist.json')
const L = '━━━━━━━━━━━━━━━━━━'
const POR_PAGINA = 10, MAX_PAG = 5
const MED = ['🥇', '🥈', '🥉']
const fmt = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
const sa = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
const hoje = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
const diasAtras = (n) => { const d = new Date(hoje() + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10) }
const fc = (j) => { try { return calcularPoder(j) || 0 } catch { return 0 } }
const reg = (j) => (j.bestiario && typeof j.bestiario === 'object' ? j.bestiario : {})
const abates = (j) => Object.values(reg(j)).reduce((s, r) => s + (Number(r?.kills) || 0), 0)
const especies = (j) => Object.keys(reg(j)).filter((n) => !/\[ELITE\]/i.test(n)).length
const ativos = () => todosJogadores().filter((j) => j && !j.banido)

const CATS = {
  poder: { nome: 'Poder de combate', emoji: '💪', alias: ['forca', 'power', 'fc'], valor: fc, texto: (j) => `💪 ${fmt(fc(j))} FC • ⭐ Nv ${j.nivel}`, falta: (d) => `${fmt(d)} de FC` },
  nivel: { nome: 'Nível', emoji: '⭐', alias: ['level', 'lvl', 'lv'], valor: (j) => (j.nivel || 1) * 1e9 + (j.xp || 0), texto: (j) => `⭐ Nível ${j.nivel} • ${fmt(j.xp)} XP`, falta: (d) => (d >= 1e9 ? `${Math.floor(d / 1e9)} nível(is)` : `${fmt(d)} de XP`) },
  riqueza: { nome: 'Riqueza', emoji: '💰', alias: ['ouro', 'rico', 'dinheiro'], valor: (j) => (Number(j.ouro) || 0) + (Number(j.v1?.banco?.saldo) || 0), texto: (j) => `💰 ${fmt((Number(j.ouro) || 0) + (Number(j.v1?.banco?.saldo) || 0))} de ouro`, falta: (d) => `${fmt(d)} de ouro` },
  torre: { nome: 'Torre', emoji: '🗼', alias: ['andar'], valor: (j) => j.torre?.andar || 0, texto: (j) => `🗼 Andar ${fmt(j.torre?.andar || 0)}`, falta: (d) => `${fmt(d)} andar(es)` },
  arena: { nome: 'Arena PvP', emoji: '🏟️', alias: ['pvp', 'duelos', 'duelo'], valor: (j) => ((j.pvp?.vitorias || 0) + (j.pvp?.derrotas || 0)) > 0 ? (j.pvp?.rating || 1000) : 0, texto: (j) => `🏟️ ${j.pvp?.rating || 1000} pts • ${j.pvp?.vitorias || 0}V ${j.pvp?.derrotas || 0}D`, falta: (d) => `${fmt(d)} ponto(s)` },
  bestiario: { nome: 'Bestiário', emoji: '📖', alias: ['monstros', 'especies'], valor: (j) => especies(j) * 1e6 + abates(j), texto: (j) => `📖 ${especies(j)} espécies • ${fmt(abates(j))} abates`, falta: (d) => (d >= 1e6 ? `${Math.floor(d / 1e6)} espécie(s)` : `${fmt(d)} abate(s)`) },
  cacadas: { nome: 'Abates', emoji: '🏹', alias: ['abates', 'cacador', 'vitorias'], valor: abates, texto: (j) => `🏹 ${fmt(abates(j))} monstros abatidos`, falta: (d) => `${fmt(d)} abate(s)` },
  gloria: { nome: 'Glória', emoji: '✨', alias: ['gl'], valor: (j) => Number(j.v1?.gloria?.total) || 0, texto: (j) => `✨ ${fmt(j.v1?.gloria?.total || 0)} de Glória`, falta: (d) => `${fmt(d)} de Glória` },
}
const ORDEM = Object.keys(CATS)
const RASTREADAS = ['poder', 'nivel', 'riqueza', 'torre', 'arena', 'bestiario']

// ---------- ligas ----------
const LIGAS = [['Lenda', '👑'], ['Mestre', '💎'], ['Diamante', '🔷'], ['Platina', '🔹'], ['Ouro', '🥇'], ['Prata', '🥈'], ['Bronze', '🥉']]
function liga(pos, total) {
  if (pos === 1) return LIGAS[0]
  if (pos <= 3) return LIGAS[1]
  const p = pos / total
  return p <= .1 ? LIGAS[2] : p <= .25 ? LIGAS[3] : p <= .5 ? LIGAS[4] : p <= .75 ? LIGAS[5] : LIGAS[6]
}

// ---------- histórico (setas e evolução semanal) ----------
let H = null
function carregarH() { if (H) return H; try { H = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { H = {} } H.dias ??= {}; return H }
function lista(cat, filtro) {
  const c = CATS[cat]
  return ativos().filter((j) => !filtro || filtro(j)).map((j) => ({ j, v: c.valor(j) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v || (b.j.nivel || 0) - (a.j.nivel || 0))
}
function tirarFoto() {
  carregarH(); const d = hoje(); if (H.dias[d] || !ativos().length) return
  const f = { rank: {}, fc: {}, niv: {} }
  for (const k of RASTREADAS) { f.rank[k] = {}; lista(k).forEach((x, i) => { f.rank[k][x.j.id] = i + 1 }) }
  for (const j of ativos()) { f.fc[j.id] = fc(j); f.niv[j.id] = j.nivel || 1 }
  H.dias[d] = f
  for (const k of Object.keys(H.dias).sort().slice(0, -9)) delete H.dias[k]
  try { fs.mkdirSync(path.dirname(ARQ), { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(H)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[ranking] erro ao gravar histórico:', e.message) }
}
function seta(cat, id, posAtual) {
  const f = H?.dias?.[hoje()]; if (!f || !f.rank[cat]) return ''
  const antes = f.rank[cat][id]; if (!antes) return ' 🆕'
  const d = antes - posAtual
  return d > 0 ? ` ▲${d}` : d < 0 ? ` ▼${-d}` : ''
}

// ---------- apresentação ----------
const cl = (j) => CLASSES[j.classe]?.emoji || ''
const guilda = (j) => (j.guilda?.nome ? ` 🏯${j.guilda.nome}` : '')
function linha(x, i, cat, total, meuId, base = 0) {
  const pos = base + i + 1, lg = liga(pos, total), c = CATS[cat]
  return `${MED[pos - 1] || `*${pos}º*`} *${x.j.nome}* ${cl(x.j)}${guilda(x.j)}${RASTREADAS.includes(cat) ? seta(cat, x.j.id, pos) : ''}${x.j.id === meuId ? ' ◀ você' : ''}\n     ${c.texto(x.j)}${cat === 'poder' ? ` • ${lg[1]} ${lg[0]}` : ''}`
}
function rodape(cat, ls, eu, extra = '') {
  const c = CATS[cat], pos = ls.findIndex((x) => x.j.id === eu.id)
  if (pos < 0) return `\n${L}\n📍 Você ainda não pontuou nesta categoria.`
  let t = `\n${L}\n📍 *Você:* ${pos + 1}º de ${ls.length}${RASTREADAS.includes(cat) ? seta(cat, eu.id, pos + 1) : ''}`
  if (pos > 0) t += `\n⬆️ Para passar *${ls[pos - 1].j.nome}* (${pos}º): faltam ${c.falta(ls[pos - 1].v - ls[pos].v + (cat === 'nivel' || cat === 'bestiario' ? 0 : 1))}`
  return t + extra
}
const dica = '\n💡 *!ranking eu* • *!ranking nivel|riqueza|torre|arena|bestiario|abates* • *classe mago* • *guilda* • *semana*'

function topo(cat, args, eu, filtro, titulo) {
  const ls = lista(cat, filtro), c = CATS[cat]
  if (!ls.length) return `${c.emoji} *${titulo || 'RANKING — ' + c.nome.toUpperCase()}*\n${L}\nNinguém pontuou ainda. Seja o primeiro!`
  const pag = Math.min(MAX_PAG, Math.max(1, parseInt(args.find((a) => /^\d{1,2}$/.test(a)), 10) || 1)), ini = (pag - 1) * POR_PAGINA
  const fatia = ls.slice(ini, ini + POR_PAGINA)
  if (!fatia.length) return `⚠️ Não há página ${pag}. O ranking tem ${Math.ceil(ls.length / POR_PAGINA)} página(s).`
  const totalPag = Math.min(MAX_PAG, Math.ceil(ls.length / POR_PAGINA))
  return `${c.emoji} *${titulo || 'RANKING — ' + c.nome.toUpperCase()}*  (${pag}/${totalPag})\n${L}\n${fatia.map((x, i) => linha(x, i, cat, ls.length, eu?.id, ini)).join('\n\n')}${eu ? rodape(cat, ls, eu) : ''}${pag < totalPag ? `\n➡️ Próxima: *!ranking ${cat} ${pag + 1}*` : ''}${dica}`
}

function porClasse(args, eu) {
  const q = sa(args.join(' ')), k = Object.keys(CLASSES).find((x) => sa(x) === q || sa(CLASSES[x].nome) === q || sa(CLASSES[x].nome).startsWith(q))
  if (!q || !k) return `⚠️ Use: *!ranking classe NOME*\nClasses: ${Object.keys(CLASSES).map((x) => `${CLASSES[x].emoji} ${x}`).join(' • ')}`
  const ls = lista('poder', (j) => j.classe === k)
  if (!ls.length) return `${CLASSES[k].emoji} Ninguém dessa classe no ranking ainda.`
  const pos = eu ? ls.findIndex((x) => x.j.id === eu.id) : -1
  return `${CLASSES[k].emoji} *RANKING — ${CLASSES[k].nome.toUpperCase()}*\n${L}\n${ls.slice(0, 10).map((x, i) => `${MED[i] || `*${i + 1}º*`} *${x.j.nome}*${guilda(x.j)}${x.j.id === eu?.id ? ' ◀ você' : ''}\n     💪 ${fmt(x.v)} FC • ⭐ Nv ${x.j.nivel}`).join('\n\n')}${pos >= 10 ? `\n${L}\n📍 Você: *${pos + 1}º* entre os ${CLASSES[k].nome.toLowerCase()}s` : ''}${dica}`
}

function porGuilda(eu) {
  const g = {}
  for (const j of ativos()) { const n = j.guilda?.nome; if (!n) continue; (g[n] ??= { nome: n, fc: 0, n: 0, top: null, niv: 0 }); const f = fc(j); g[n].fc += f; g[n].n++; g[n].niv += j.nivel || 1; if (!g[n].top || f > g[n].top.f) g[n].top = { nome: j.nome, f } }
  const ls = Object.values(g).sort((a, b) => b.fc - a.fc)
  if (!ls.length) return '🏯 Nenhuma guilda no ranking ainda.'
  const minha = eu?.guilda?.nome
  return `🏯 *RANKING DE GUILDAS*\n${L}\n${ls.slice(0, 10).map((x, i) => `${MED[i] || `*${i + 1}º*`} *${x.nome}*${x.nome === minha ? ' ◀ sua guilda' : ''}\n     💪 ${fmt(x.fc)} FC • 👥 ${x.n} membro(s) • ⭐ média Nv ${Math.round(x.niv / x.n)}\n     👑 Destaque: ${x.top.nome} (${fmt(x.top.f)})`).join('\n\n')}${minha && ls.findIndex((x) => x.nome === minha) >= 10 ? `\n${L}\n📍 Sua guilda: ${ls.findIndex((x) => x.nome === minha) + 1}º` : ''}\n${L}\n_A soma da FC de todos os membros define a posição._`
}

function semana(eu) {
  carregarH(); tirarFoto()
  const chaves = Object.keys(H.dias).sort().filter((d) => d < hoje() && d >= diasAtras(7))
  if (!chaves.length) return `📈 *EVOLUÇÃO DA SEMANA*\n${L}\nAinda estou coletando dados. Volte amanhã para ver quem mais evoluiu!`
  const base = H.dias[chaves[0]], dias = Math.max(1, Math.round((Date.parse(hoje()) - Date.parse(chaves[0])) / 864e5))
  const ls = ativos().map((j) => ({ j, g: fc(j) - (base.fc[j.id] || 0), n: (j.nivel || 1) - (base.niv[j.id] || 1) })).filter((x) => x.g > 0).sort((a, b) => b.g - a.g)
  if (!ls.length) return `📈 *EVOLUÇÃO — ${dias} DIA(S)*\n${L}\nNinguém evoluiu ainda. Bora caçar!`
  const pos = eu ? ls.findIndex((x) => x.j.id === eu.id) : -1
  return `📈 *QUEM MAIS EVOLUIU — ${dias} DIA(S)*\n${L}\n${ls.slice(0, 10).map((x, i) => `${MED[i] || `*${i + 1}º*`} *${x.j.nome}* ${cl(x.j)}${x.j.id === eu?.id ? ' ◀ você' : ''}\n     💪 +${fmt(x.g)} FC${x.n > 0 ? ` • ⭐ +${x.n} nível(is)` : ''}`).join('\n\n')}${pos >= 10 ? `\n${L}\n📍 Você: *${pos + 1}º* (+${fmt(ls[pos].g)} FC)` : eu && pos < 0 ? `\n${L}\n📍 Você ainda não evoluiu neste período.` : ''}${dica}`
}

function meuCard(eu) {
  if (!eu) return '⚠️ Você ainda não tem personagem. Crie com: *!criar SeuNome*'
  tirarFoto()
  const ls = lista('poder'), pos = ls.findIndex((x) => x.j.id === eu.id), lg = pos >= 0 ? liga(pos + 1, ls.length) : null
  const linhas = ORDEM.map((k) => { const l = lista(k), p = l.findIndex((x) => x.j.id === eu.id); return `${CATS[k].emoji} ${CATS[k].nome}: ${p >= 0 ? `*${p + 1}º* de ${l.length}${RASTREADAS.includes(k) ? seta(k, eu.id, p + 1) : ''}` : '_sem pontos_'}` })
  let viz = ''
  if (pos >= 0) {
    if (pos > 0) viz += `\n⬆️ Acima: *${ls[pos - 1].j.nome}* (${pos}º) — faltam ${fmt(ls[pos - 1].v - ls[pos].v + 1)} de FC`
    if (pos < ls.length - 1) viz += `\n⬇️ Abaixo: *${ls[pos + 1].j.nome}* (${pos + 2}º) — ${fmt(ls[pos].v - ls[pos + 1].v)} de FC atrás`
    if (pos === 0) viz += '\n👑 Você está no topo! Todo mundo quer o seu lugar.'
  }
  const g = eu.guilda?.nome ? `\n🏯 Guilda: ${eu.guilda.nome}` : ''
  return `🏅 *FICHA DE RANKING — ${eu.nome}* ${cl(eu)}\n${L}\n${lg ? `${lg[1]} Liga: *${lg[0]}*\n` : ''}💪 FC ${fmt(fc(eu))} • ⭐ Nv ${eu.nivel}${g}\n${L}\n${linhas.join('\n')}${viz ? `\n${L}${viz}` : ''}${dica}`
}

// ---------- comando ----------
async function cmdRanking({ id, args }) {
  carregarH(); tirarFoto()
  const eu = buscarJogador(id), a = (args || []).map((x) => String(x))
  if (!a.length) return topo('poder', [], eu)
  const k0 = sa(a[0])
  if (['eu', 'meu', 'minha', 'ficha', 'perfil'].includes(k0)) return meuCard(eu)
  if (['classe', 'class', 'c'].includes(k0)) return porClasse(a.slice(1), eu)
  if (['guilda', 'guildas', 'gld'].includes(k0)) return porGuilda(eu)
  if (['semana', 'semanal', 'evolucao', 'evolucoes'].includes(k0)) return semana(eu)
  if (['ajuda', 'lista', 'help', 'menu'].includes(k0)) return `🏆 *SALÃO DA FAMA*\n${L}\n${ORDEM.map((k, i) => `${CATS[k].emoji} ${CATS[k].nome} — *!ranking ${k}*`).join('\n')}\n🧙 Por classe — *!ranking classe mago*\n🏯 Guildas — *!ranking guilda*\n📈 Evolução — *!ranking semana*\n🏅 Sua ficha — *!ranking eu*`
  const cat = /^\d{1,2}$/.test(k0) && !a[1] ? 'poder' : ORDEM.find((k) => k === k0 || CATS[k].alias.includes(k0) || sa(CATS[k].nome).startsWith(k0))
  if (!cat) return '⚠️ Ranking não encontrado. Use *!ranking ajuda* para ver a lista.'
  return topo(cat, a.slice(/^\d{1,2}$/.test(k0) ? 0 : 1), eu)
}

export function instalarRanking(COMANDOS) {
  for (const n of ['!ranking', '!top', '!rank', '!rk', '!rankings', '!meurank']) COMANDOS[n] = n === '!meurank' ? (c) => cmdRanking({ ...c, args: ['eu'] }) : cmdRanking
  carregarH()
  if (globalThis.__rankingTimer) clearInterval(globalThis.__rankingTimer)
  globalThis.__rankingTimer = setInterval(() => { try { tirarFoto() } catch (e) { console.log('[ranking] erro:', e.message) } }, 15 * 60 * 1000)
  if (globalThis.__rankingTimer.unref) globalThis.__rankingTimer.unref()
  console.log('[ranking] Sistema de ranking ativo')
}
export const _teste = { tirarFoto, get H() { return carregarH() }, resetar() { H = null } }
