// MDS AVISOS - (1) avisa no grupo 10 min antes dos eventos fixos; (2) anti-spam de comandos; (3) dica de boas-vindas ao criar personagem.
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ehAdmin } from './admin.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'avisos.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json')
const L = '━━━━━━━━━━━━━━━━━━'
const BR = 3 * 3600000
// [nome, horas (Brasilia), mensagem, comando, filtro de data opcional]
const EVENTOS = [
  ['chefao', [12, 18, 21], '🌌 *CHEFE DE MUNDO*', '!chefao e !golpear'],
  ['senhor', [9, 15, 23], '🌀 *SENHOR DIMENSIONAL*', '!senhor'],
  ['natal', [20], '🎄 *NOITE DE NATAL DAS SOMBRAS*', '!natal', (d) => d.getUTCMonth() === 11 && d.getUTCDate() === 24],
]
const grupoAlvo = () => { try { const g = JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')); return g.principal || g.chefes || null } catch { return null } }
let E = null
const ler = () => { if (E) return E; try { E = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { E = {} } E.feitos ??= {}; return E }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(E)); fs.renameSync(ARQ + '.tmp', ARQ) } catch {} }
export function proximosAvisos(agora = Date.now()) {
  const d = new Date(agora - BR), out = []
  for (const [nome, horas, titulo, cmd, filtro] of EVENTOS) {
    if (filtro && !filtro(d)) continue
    for (const h of horas) {
      const alvo = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, 0, 0) + BR
      const falta = alvo - agora
      if (falta > 0 && falta <= 10 * 60000 + 30000) out.push({ chave: `${nome}-${d.toISOString().slice(0, 10)}-${h}`, titulo, cmd, falta, h })
    }
  }
  return out
}
let ocupado = false
export async function tick(sock) {
  if (ocupado) return; ocupado = true
  try {
    const e = ler(), g = grupoAlvo(); if (!g || !sock) return
    for (const a of proximosAvisos()) {
      if (e.feitos[a.chave]) continue
      e.feitos[a.chave] = Date.now(); gravar()
      const min = Math.max(1, Math.round(a.falta / 60000))
      try { await sock.sendMessage(g, { text: `⏰ *EM ${min} MINUTOS!*\n${L}\n${a.titulo} às *${String(a.h).padStart(2, '0')}:00*\nSe prepare! Comando: *${a.cmd}*` }) } catch {}
    }
    const velho = Date.now() - 3 * 86400000
    for (const k of Object.keys(e.feitos)) if (e.feitos[k] < velho) delete e.feitos[k]
  } catch (err) { console.log('[avisos] tick:', err?.message) } finally { ocupado = false }
}
const feitos = new WeakSet()
export function hookAvisos(sock) { try { if (!sock || feitos.has(sock)) return false; feitos.add(sock); if (globalThis.__avisosTimer) clearInterval(globalThis.__avisosTimer); globalThis.__avisosTimer = setInterval(() => tick(sock), 30000); globalThis.__avisosTimer.unref?.(); setTimeout(() => tick(sock), 25000).unref?.() } catch {} return false }

// ---------- anti-spam ----------
const LIM = { janela: 10000, max: 7, castigo: 20000 }
const hist = new Map(), bloqueado = new Map()
export function checarSpam(id, agora = Date.now()) {
  if (ehAdmin(id)) return 0
  const b = bloqueado.get(id)
  if (b && b.ate > agora) { if (b.avisou) return 2; b.avisou = true; return 1 }
  const h = (hist.get(id) || []).filter((t) => agora - t < LIM.janela); h.push(agora); hist.set(id, h)
  if (h.length > LIM.max) { bloqueado.set(id, { ate: agora + LIM.castigo, avisou: true }); hist.set(id, []); return 1 }
  if (hist.size > 5000) { for (const [k, v] of hist) if (!v.length || agora - v[v.length - 1] > LIM.janela) hist.delete(k) }
  return 0
}
function envolverTudo(COMANDOS) {
  for (const nome of Object.keys(COMANDOS)) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__antispam) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const r = checarSpam(ctx.id)
      if (r === 1) return '⏳ Calma! Você está mandando comandos rápido demais. Espere uns 20 segundos.'
      if (r === 2) return ''
      return orig(ctx)
    }, orig, { __antispam: true })
  }
  const classe = COMANDOS['!classe']
  if (typeof classe === 'function' && !classe.__boasvindas) COMANDOS['!classe'] = Object.assign(async (ctx) => {
    const r = await classe(ctx)
    if (typeof r === 'string' && r.includes('PERSONAGEM CRIADO')) return r + `\n\n📘 *!guia* — passo a passo do jogo (com prêmio!)\n🥚 *!ovo ninho* — ovo de pet grátis todo dia\n🌦️ *!clima* — bônus do clima agora\n📜 *!ajuda combate* — comandos por categoria`
    return r
  }, classe, { __boasvindas: true })
}
export function instalarAvisos(COMANDOS) {
  for (const ms of [2000, 12000, 70000]) setTimeout(() => { try { envolverTudo(COMANDOS) } catch (e) { console.log('[avisos] envolver:', e?.message) } }, ms).unref?.()
}
export const _t = { proximosAvisos, checarSpam, tick, envolverTudo, reset() { E = null; hist.clear(); bloqueado.clear() } }
