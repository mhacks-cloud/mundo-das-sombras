// MDS ADMIN+ - comandos novos para administradores (todos so funcionam para quem ja e admin do bot)
//  !eventoxp MULT HORAS        liga XP multiplicado para todos (ex.: !eventoxp 2 3 = XP dobrado por 3h)
//  !eventodrop MULT HORAS      liga drops multiplicados (ex.: !eventodrop 2 2)      !eventosglobais = ver / parar
//  !resetdim NOME|todos         zera cooldown de cacada, descanso, torre, expedicao e dimensao
//  !curaradm NOME|todos        cura vida e mana
//  !presentear ITEM QTD [NOME|todos]   da item (sem NOME = todos)
//  !espiar NOME                mostra a ficha completa de um jogador
//  !avisar TEXTO               manda um aviso no grupo de avisos/principal
//  !limparbuff NOME            tira buffs temporarios de um jogador
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { ITENS } from './loja.js'
import { ehAdmin } from './admin.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'adminplus.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json')
const L = '━━━━━━━━━━━━━━━━━━'
const NEG = '⛔ Só administradores podem usar isso.'
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const sa = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
const ler = () => { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { return {} } }
const gravar = (d) => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(d, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[adminplus] gravar:', e?.message) } }
const grupo = () => { try { const g = JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')); return g.avisos || g.principal || g.chefes || null } catch { return null } }
const achar = (nome) => { const n = sa(nome).trim(); return todosJogadores().find((x) => x && sa(x.nome) === n) || todosJogadores().find((x) => x && sa(x.nome).includes(n) && n.length >= 3) || null }
const alvos = (t) => (sa(t) === 'todos' ? todosJogadores().filter((j) => j && !j.banido) : [achar(t)].filter(Boolean))

// ---- eventos globais (guardados em arquivo, voltam sozinhos se o bot reiniciar) ----
function aplicar() {
  const d = ler(), agora = Date.now()
  globalThis.__eventoXp = d.xp && d.xp.fim > agora ? d.xp.mult - 1 : 0      // somado ao multiplicador de XP (xpbonus)
  globalThis.__eventoDrop = d.drop && d.drop.fim > agora ? d.drop.mult : 1  // multiplica a chance de todos os drops
  return d
}
async function anunciar(texto) {
  try { const g = grupo(), sk = globalThis.__dimSock || globalThis.__natalSock || globalThis.__natalSock; if (g && sk) await sk.sendMessage(g, { text: texto }) } catch (e) { console.log('[adminplus] aviso:', e?.message) }
}
// avisa no grupo quando um evento global termina (checado a cada minuto)
function checarFim() {
  const d = ler(); let mudou = false
  for (const [k, nome] of [['xp', '✨ Evento de XP'], ['drop', '🎁 Evento de Drop']]) {
    if (d[k] && d[k].fim <= Date.now() && !d[k].avisadoFim) { d[k].avisadoFim = true; mudou = true; anunciar(`${nome} *terminou*. Obrigado por jogar!`) }
  }
  if (mudou) gravar(d)
}
const restante = (fim) => { const s = Math.max(0, Math.ceil((fim - Date.now()) / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h ${m}min` : `${m}min` }
async function cmdEventoXp({ id, args }) {
  if (!ehAdmin(id)) return NEG
  const mult = parseFloat(String(args?.[0]).replace(',', '.')), horas = parseFloat(String(args?.[1]).replace(',', '.')) || 1
  if (!(mult >= 1 && mult <= 5)) return '⚠️ Uso: *!eventoxp MULT HORAS* (MULT de 1 a 5). Ex.: *!eventoxp 2 3*'
  const d = ler(); d.xp = { mult, fim: Date.now() + Math.min(72, horas) * 3600000 }; gravar(d); aplicar()
  anunciar(`✨🎉 *EVENTO DE XP!* 🎉✨\n${L}\nXP *x${mult}* para todos pelas próximas *${Math.min(72, horas)}h*! Bora jogar!`)
  return `✨ *EVENTO DE XP LIGADO!* x${mult} por ${Math.min(72, horas)}h (soma ao bônus de cada jogador).`
}
async function cmdEventoDrop({ id, args }) {
  if (!ehAdmin(id)) return NEG
  const mult = parseFloat(String(args?.[0]).replace(',', '.')), horas = parseFloat(String(args?.[1]).replace(',', '.')) || 1
  if (!(mult >= 1 && mult <= 5)) return '⚠️ Uso: *!eventodrop MULT HORAS* (MULT de 1 a 5). Ex.: *!eventodrop 2 2*'
  const d = ler(); d.drop = { mult, fim: Date.now() + Math.min(72, horas) * 3600000 }; gravar(d); aplicar()
  anunciar(`🎁🎉 *EVENTO DE DROP!* 🎉🎁\n${L}\nChance de drop *x${mult}* para todos pelas próximas *${Math.min(72, horas)}h*! Bora caçar!`)
  return `🎁 *EVENTO DE DROP LIGADO!* chance x${mult} por ${Math.min(72, horas)}h.`
}
async function cmdEventos({ id, args }) {
  if (!ehAdmin(id)) return NEG
  const d = aplicar()
  if (sa(args?.[0]) === 'parar') { delete d.xp; delete d.drop; gravar(d); aplicar(); return '🛑 Todos os eventos globais foram desligados.' }
  const l = []
  if (d.xp && d.xp.fim > Date.now()) l.push(`✨ XP x${d.xp.mult} — faltam ${restante(d.xp.fim)}`)
  if (d.drop && d.drop.fim > Date.now()) l.push(`🎁 Drop x${d.drop.mult} — faltam ${restante(d.drop.fim)}`)
  return `📣 *EVENTOS GLOBAIS*\n${L}\n${l.join('\n') || '_nenhum ativo_'}\n${L}\n*!eventoxp* · *!eventodrop* · *!eventosglobais parar*`
}
async function cmdResetCd({ id, args }) {
  if (!ehAdmin(id)) return NEG
  const a = alvos(args?.join(' ')); if (!a.length) return '⚠️ Uso: *!resetdim NOME* ou *!resetdim todos*'
  for (const j of a) { j.ultimaCaca = 0; j.ultimoDescanso = 0; for (const k of ['ultimaTorre', 'ultimoDuelo', 'ultimaDungeon', 'ultimoTreino']) if (k in j) j[k] = 0 }
  try { const dm = await import('./v3_dimensoes.js'); const e = dm._t.ler(); for (const j of a) delete e.jog[j.id] } catch {}
  await salvar(); return `⏱️ Cooldowns zerados para ${a.length === 1 ? a[0].nome : a.length + ' jogadores'}.`
}
async function cmdCurarAdm({ id, args }) {
  if (!ehAdmin(id)) return NEG
  const a = alvos(args?.join(' ')); if (!a.length) return '⚠️ Uso: *!curaradm NOME* ou *!curaradm todos*'
  for (const j of a) { j.hp = j.hpMax; if (j.mpMax) j.mp = j.mpMax }
  await salvar(); return `❤️ ${a.length === 1 ? a[0].nome : a.length + ' jogadores'} curado(s) por completo.`
}
async function cmdPresentear({ id, args }) {
  if (!ehAdmin(id)) return NEG
  const k = String(args?.[0] || '').toLowerCase(), q = parseInt(args?.[1]), alvo = args?.slice(2).join(' ') || 'todos'
  if (!ITENS[k] || !(q > 0)) return '⚠️ Uso: *!presentear ITEM QTD [NOME|todos]*. Ex.: *!presentear pedra_bruta 50*\nVeja os IDs com *!itens*.'
  const a = alvos(alvo); if (!a.length) return '⚠️ Jogador não encontrado.'
  for (const j of a) { j.inventario ??= {}; j.inventario[k] = (j.inventario[k] || 0) + (ITENS[k].tipo === 'consumivel' || ITENS[k].tipo === 'material' ? q : 1) }
  await salvar(); return `🎁 ${ITENS[k].emoji} ${ITENS[k].nome} x${q} entregue para ${a.length === 1 ? a[0].nome : a.length + ' jogadores'}.`
}
async function cmdEspiar({ id, args }) {
  if (!ehAdmin(id)) return NEG
  const j = achar(args?.join(' ')); if (!j) return '⚠️ Uso: *!espiar NOME*'
  const inv = Object.entries(j.inventario || {}).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${ITENS[k]?.emoji || '•'}${ITENS[k]?.nome || k} x${v}`).join(', ')
  return `🔍 *${j.nome}* (${j.classe || '?'}) — Nv ${j.nivel}\n${L}\n❤️ ${fmt(j.hp)}/${fmt(j.hpMax)} · ⚔️ ${fmt(j.ataque)} · 🛡️ ${fmt(j.defesa)} · 💨 ${fmt(j.agilidade)}\n💰 ${fmt(j.ouro)} · XP ${fmt(j.xp)}\n🎽 ${Object.entries(j.equip || {}).filter(([, v]) => v).map(([s, v]) => `${s}: ${ITENS[v]?.nome || v}`).join(' | ') || '—'}\n🎒 ${inv || '—'}\n🆔 ${j.id}${j.banido ? ' · 🚫 BANIDO' : ''}${(j.titulosExtra || []).length ? `\n🏅 ${(j.titulosExtra || []).slice(-5).join(' · ')}` : ''}`
}
async function cmdAvisar({ id, args }, sock) {
  if (!ehAdmin(id)) return NEG
  const txt = (args || []).join(' ').trim(); if (!txt) return '⚠️ Uso: *!avisar TEXTO*'
  const g = grupo(), s = sock || globalThis.__dimSock || globalThis.__natalSock
  if (!g || !s) return '⚠️ Nenhum grupo registrado (use *!setgrupo avisos* ou *principal* num grupo).'
  try { await s.sendMessage(g, { text: `📢 *AVISO DA ADMINISTRAÇÃO*\n${L}\n${txt}` }) } catch (e) { return '⚠️ Não consegui enviar: ' + e.message }
  return '✅ Aviso enviado.'
}
async function cmdLimparBuff({ id, args }) {
  if (!ehAdmin(id)) return NEG
  const j = achar(args?.join(' ')); if (!j) return '⚠️ Uso: *!limparbuff NOME*'
  for (const k of ['buff', 'buffs', 'bencao', 'efeitos']) if (k in j) delete j[k]
  await salvar(); return `🧹 Buffs temporários de ${j.nome} removidos.`
}

let t = null
export function instalarAdminPlus(COMANDOS) {
  aplicar()
  if (!t) { t = setInterval(() => { aplicar(); checarFim() }, 60000); t.unref?.() }
  COMANDOS['!eventoxp'] = cmdEventoXp; COMANDOS['!eventodrop'] = cmdEventoDrop; COMANDOS['!eventosglobais'] = cmdEventos
  COMANDOS['!resetdim'] = cmdResetCd; COMANDOS['!curaradm'] = cmdCurarAdm; COMANDOS['!presentear'] = cmdPresentear
  COMANDOS['!espiar'] = cmdEspiar; COMANDOS['!avisar'] = cmdAvisar; COMANDOS['!limparbuff'] = cmdLimparBuff
}
export const _t = { aplicar, cmdEventoXp, cmdEventoDrop, cmdEventos, cmdResetCd, cmdPresentear, cmdEspiar, cmdCurarAdm }
