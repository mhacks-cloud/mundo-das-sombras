// MDS VIP - pacotes de 1/3/7/14/30/60 dias, codigos de resgate, bau diario e vantagens.
//  Jogador: !vip (status e vantagens) · !vip bau (bau diario) · !resgatar CODIGO
//  Admin:   !darvip NOME DIAS · !tirarvip NOME · !vipcodigo DIAS [qtd] · !vipinfo
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes } from 'node:crypto'
import { buscarJogador, salvar, todosJogadores } from './banco.js'
import { ITENS } from './loja.js'
import { ehAdmin } from './admin.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'vip.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json')
const L = '━━━━━━━━━━━━━━━━━━', DIA = 86400000
export const PACOTES = [1, 3, 7, 14, 30, 60]
// bonus de boas-vindas por pacote (itens so entram se existirem no seu bot)
const BONUS = { 3: [['ovo_pet_comum', 1]], 7: [['ovo_pet_comum', 2]], 14: [['ovo_pet_raro', 1]], 30: [['ovo_pet_epico', 1], ['poeira_gashapon', 3]], 60: [['ovo_pet_lendario', 1], ['poeira_gashapon', 6], ['ficha_gashapon', 3]] }
const EXTRA = { dim: 2, inf: 1, ativ: 4 }
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const norm = (t) => String(t || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const hoje = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)
export const ehVipJ = (j) => (j?.vipAte || 0) > Date.now()
globalThis.__vipExtra = (j, tipo) => (ehVipJ(j) ? (EXTRA[tipo] || 0) : 0)
const grupoAlvo = () => { try { const g = JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')); return g.principal || g.chefes || null } catch { return null } }
let E = null, SOCK = null
const ler = () => { if (E) return E; try { E = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { E = {} } E.codigos ??= {}; E.avisados ??= {}; E.tent ??= {}; return E }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(E, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[vip] gravar:', e?.message) } }
async function enviar(texto) { const g = grupoAlvo(); if (!g || !SOCK) return false; try { await SOCK.sendMessage(g, { text: texto }); return true } catch { return false } }
const restante = (j) => { const f = (j.vipAte || 0) - Date.now(); if (f <= 0) return '—'; const d = Math.floor(f / DIA), h = Math.floor((f % DIA) / 3600000); return d ? `${d}d ${h}h` : `${h}h ${Math.floor((f % 3600000) / 60000)}min` }
const ac = (j, k, n) => { if (!ITENS[k]) return null; j.inventario ??= {}; j.inventario[k] = (j.inventario[k] || 0) + n; return `${ITENS[k].emoji} ${ITENS[k].nome} x${n}` }

export function darVip(j, dias) {
  j.vipAte = Math.max(Date.now(), j.vipAte || 0) + dias * DIA
  const ganhos = (BONUS[dias] || []).map(([k, n]) => ac(j, k, n)).filter(Boolean)
  const e = ler(); delete e.avisados[j.id]
  return ganhos
}
const achar = (nome) => { const k = norm(nome); if (!k) return null; const todos = todosJogadores(); const ex = todos.find((x) => norm(x.nome) === k); if (ex) return ex; const p = todos.filter((x) => norm(x.nome).includes(k)); return p.length === 1 ? p[0] : null }

function vantagens(j) {
  return `✨ *Vantagens do VIP*\n• +20% de XP em tudo\n• +${EXTRA.dim} entradas/dia nas Dimensões e +${EXTRA.inf} na Infinita\n• +${EXTRA.ativ} usos/dia de pesca e mineração\n• Baú VIP diário (*!vip bau*)\n• +1 vaga na incubadora de ovos\n• AFK com espera menor (10 min)\n• Trilha VIP no passe de batalha\n• Skin *Ouro Real* e selo 👑 no cartão do !p\n• Bônus de ovos/poeira nos pacotes de 14, 30 e 60 dias`
}
async function cmdVip({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.id ??= id; const sub = String(args?.[0] || '').toLowerCase()
  if (sub === 'bau' || sub === 'baú') {
    if (!ehVipJ(j)) return '👑 O baú diário é só para VIPs. Veja *!vip*.'
    j.vipBau ??= ''; if (j.vipBau === hoje()) return '📦 Você já abriu o baú VIP de hoje. Volta amanhã!'
    j.vipBau = hoje()
    const ouro = 3000 + (j.nivel || 1) * 60; j.ouro = (j.ouro || 0) + ouro
    const ln = [`💰 ${fmt(ouro)} ouro`]
    for (const [k, n, ch] of [['pocao_vida', 3, 1], ['ovo_pet_comum', 1, 0.4], ['ficha_gashapon', 1, 0.2], ['poeira_gashapon', 1, 0.08]]) if (Math.random() < ch) { const t = ac(j, k, n); if (t) ln.push(t) }
    await salvar(); return `👑 *BAÚ VIP*\n${L}\n${ln.join('\n')}\n${L}\nVolta amanhã! ⏳ VIP: ${restante(j)}`
  }
  if (ehVipJ(j)) return `👑 *VIP ATIVO*\n${L}\n⏳ Faltam *${restante(j)}*\n${L}\n${vantagens(j)}\n${L}\n📦 *!vip bau* · 🎟️ *!resgatar CODIGO* para somar dias`
  return `👑 *VIP*\n${L}\nVocê não é VIP no momento.\n${L}\n${vantagens(j)}\n${L}\n🗓️ Pacotes: ${PACOTES.map((d) => d + (d === 1 ? ' dia' : ' dias')).join(' · ')}\nFale com um admin para adquirir. Se recebeu um código: *!resgatar CODIGO*`
}
async function cmdResgatar({ id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você precisa ter personagem. Crie com *!criar SeuNome*'
  j.id ??= id; const e = ler(), cod = String(args?.[0] || '').toUpperCase().replace(/[^A-Z0-9-]/g, '')
  if (!cod) return 'Use: *!resgatar CODIGO*'
  const t = (e.tent[id] ??= { h: 0, n: 0 }); if (Date.now() - t.h > 3600000) { t.h = Date.now(); t.n = 0 }
  if (t.n >= 6) return '⏳ Muitas tentativas inválidas. Tente de novo em 1 hora.'
  const c = e.codigos[cod]
  if (!c || c.usado) { t.n++; gravar(); return '⚠️ Código inválido ou já usado.' }
  c.usado = { id, nome: j.nome, em: Date.now() }
  const ganhos = darVip(j, c.dias); gravar(); await salvar()
  await enviar(`👑 *${j.nome}* resgatou *${c.dias} dia(s) de VIP*! Bem-vindo(a) ao clube!`)
  return `👑 *VIP ATIVADO!*\n${L}\n+${c.dias} dia(s) · faltam *${restante(j)}*${ganhos.length ? '\n🎁 Bônus: ' + ganhos.join(', ') : ''}\n${L}\n${vantagens(j)}`
}
async function cmdDarVip({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const a = (args || []).map(String), dias = parseInt(a.pop()), nome = a.join(' ')
  if (!nome || !Number.isInteger(dias) || dias < 1 || dias > 365) return `Use: *!darvip NOME DIAS* (pacotes: ${PACOTES.join('/')})`
  const j = achar(nome); if (!j) return '⚠️ Jogador não encontrado.'
  const ganhos = darVip(j, dias); gravar(); await salvar()
  await enviar(`👑 *${j.nome}* agora é VIP por *${dias} dia(s)*!`)
  return `✅ ${j.nome} recebeu ${dias} dia(s) de VIP (faltam ${restante(j)}).${ganhos.length ? '\n🎁 ' + ganhos.join(', ') : ''}${PACOTES.includes(dias) ? '' : '\n_(fora dos pacotes padrão: ' + PACOTES.join('/') + ')_'}`
}
async function cmdTirarVip({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const j = achar((args || []).join(' ')); if (!j) return '⚠️ Jogador não encontrado.'
  j.vipAte = 0; await salvar(); return `✅ VIP de ${j.nome} removido.`
}
async function cmdVipCodigo({ id, args }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const dias = parseInt(args?.[0]), q = Math.min(20, Math.max(1, parseInt(args?.[1]) || 1))
  if (!PACOTES.includes(dias)) return `Use: *!vipcodigo DIAS [quantidade]* — DIAS = ${PACOTES.join(', ')}`
  const e = ler(), lista = []
  for (let i = 0; i < q; i++) { let c; do { c = `VIP${dias}-${randomBytes(3).toString('hex').toUpperCase()}` } while (e.codigos[c]); e.codigos[c] = { dias, criado: Date.now(), usado: null }; lista.push(c) }
  gravar(); return `🎟️ *CÓDIGOS VIP ${dias} DIA(S)*\n${L}\n${lista.join('\n')}\n${L}\nO jogador resgata com *!resgatar CODIGO* (uso único).`
}
async function cmdVipInfo({ id }) {
  if (!ehAdmin(id)) return '⛔ Só administradores podem usar isso.'
  const e = ler(), vips = todosJogadores().filter(ehVipJ).sort((a, b) => a.vipAte - b.vipAte)
  const livres = Object.entries(e.codigos).filter(([, c]) => !c.usado)
  return `👑 *VIPs ATIVOS: ${vips.length}*\n${L}\n${vips.slice(0, 30).map((j) => `• ${j.nome} — ${restante(j)}`).join('\n') || '_ninguém_'}\n${L}\n🎟️ Códigos não usados: ${livres.length}${livres.length ? '\n' + livres.slice(0, 15).map(([c]) => c).join('\n') : ''}`
}
let ocupado = false
export async function tick() {
  if (ocupado) return; ocupado = true
  try {
    const e = ler(); let mudou = false
    for (const j of todosJogadores()) {
      if (!j.vipAte) continue; const f = j.vipAte - Date.now()
      if (f > 0 && f < DIA && !e.avisados[j.id]) { e.avisados[j.id] = Date.now(); mudou = true; await enviar(`⏳ O VIP de *${j.nome}* acaba em menos de 24h. Renove com um admin!`) }
    }
    if (mudou) gravar()
  } catch (err) { console.log('[vip] tick:', err?.message) } finally { ocupado = false }
}
const feitos = new WeakSet()
export function hookVip(sock) { try { SOCK = sock; if (!sock || feitos.has(sock)) return false; feitos.add(sock); if (globalThis.__vipTimer) clearInterval(globalThis.__vipTimer); globalThis.__vipTimer = setInterval(tick, 600000); globalThis.__vipTimer.unref?.(); setTimeout(tick, 60000).unref?.() } catch {} return false }
export function instalarVip(COMANDOS) {
  COMANDOS['!vip'] = cmdVip; COMANDOS['!resgatar'] = cmdResgatar; COMANDOS['!darvip'] = cmdDarVip; COMANDOS['!tirarvip'] = cmdTirarVip; COMANDOS['!vipcodigo'] = cmdVipCodigo; COMANDOS['!vipinfo'] = cmdVipInfo
}
export const _t = { darVip, tick, ler, reset() { E = null } }
