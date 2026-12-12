// MDS SEMANA - ranking semanal automatico (6 categorias). Toda segunda-feira o bot publica o resultado no grupo e premia os 3 primeiros.
//  !semana              placar parcial da semana (top 3 de cada categoria)
// Categorias: abatedor · cacador de senhores (dano) · dimensional (masmorras vencidas) · infinita (andar) · passe (pontos) · colecionador (cartas novas)
import fs from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'

const AQUI = dirname(fileURLToPath(import.meta.url)), DADOS = join(AQUI, '..', 'dados')
const ARQ = join(DADOS, 'semana.json'), ARQ_GRUPOS = join(DADOS, 'grupos.json')
const L = '━━━━━━━━━━━━━━━━━━'
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const br = () => new Date(Date.now() - 3 * 3600000)
const semanaId = (off = 0) => { const d = br(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) + off * 7); return d.toISOString().slice(0, 10) }
const dataBonita = (id) => id.slice(8, 10) + '/' + id.slice(5, 7)
const medalha = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}º`
const CATS = {
  abatedor:   { nome: 'Abatedor',            emoji: '⚔️', un: 'monstros' },
  senhores:   { nome: 'Caçador de Senhores', emoji: '👑', un: 'de dano' },
  dimensional:{ nome: 'Dimensional',         emoji: '🌀', un: 'dimensões' },
  infinita:   { nome: 'Infinita',            emoji: '♾️', un: 'andares' },
  passe:      { nome: 'Passe',               emoji: '🎟️', un: 'pontos' },
  colecionador:{ nome: 'Colecionador',       emoji: '🃏', un: 'cartas novas' },
}
const PREMIOS = [[60000, 4, 2], [35000, 3, 1], [20000, 2, 1]]    // ouro, poeira, ficha
const grupoAlvo = () => { try { const g = JSON.parse(fs.readFileSync(ARQ_GRUPOS, 'utf8')); return g.principal || g.chefes || null } catch { return null } }
async function enviar(sock, texto) { const g = grupoAlvo(); if (!g || !sock) return false; try { await sock.sendMessage(g, { text: texto }); return true } catch { return false } }
let E = null
const ler = () => { if (E) return E; try { E = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { E = {} } E.sem ??= {}; E.pago ??= {}; return E }
const gravar = () => { try { fs.mkdirSync(DADOS, { recursive: true }); fs.writeFileSync(ARQ + '.tmp', JSON.stringify(E, null, 1)); fs.renameSync(ARQ + '.tmp', ARQ) } catch (e) { console.log('[semana] gravar:', e?.message) } }
const W = (sid = semanaId()) => { const e = ler(); const w = (e.sem[sid] ??= { base: {}, c: {} }); return w }
const abates = (j) => Object.values(j.bestiario || {}).reduce((s, r) => s + (Number(r?.kills) || 0), 0)
const passePts = (j) => (j.passe?.mes === new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 7) ? j.passe.pts : 0)
function somar(id, cat, q) { const w = W(); ((w.c[cat] ??= {})[id] = ((w.c[cat] ??= {})[id] || 0) + q) }
function tocar(j) { const w = W(); w.base[j.id] ??= { ab: abates(j), pp: passePts(j) } }
function valores(sid) {
  const w = W(sid), out = {}
  for (const k of Object.keys(CATS)) out[k] = { ...(w.c[k] || {}) }
  for (const [id, b] of Object.entries(w.base)) { const j = buscarJogador(id); if (!j) continue; const a = abates(j) - b.ab, p = passePts(j) - b.pp; if (a > 0) out.abatedor[id] = a; if (p > 0) out.passe[id] = p }
  try { const inf = JSON.parse(fs.readFileSync(join(DADOS, 'infinita.json'), 'utf8')); for (const [id, v] of Object.entries(inf.semanas?.[sid] || {})) out.infinita[id] = v } catch {}
  return out
}
const top = (m, n = 3) => Object.entries(m).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, n)
const nomeDe = (id) => buscarJogador(id)?.nome || '???'
function placar(sid) {
  const v = valores(sid)
  return Object.entries(CATS).map(([k, c]) => `${c.emoji} *${c.nome}*\n${top(v[k]).map(([id, q], i) => `   ${medalha(i)} ${nomeDe(id)} — ${fmt(q)} ${c.un}`).join('\n') || '   _ninguém ainda_'}`).join('\n')
}
async function fechar(sock) {
  const e = ler(), ant = semanaId(-1); if (e.pago[ant] || !e.sem[ant]) { if (!e.sem[ant]) { e.pago[ant] = true; gravar() } return }
  e.pago[ant] = true
  const v = valores(ant)
  for (const [k, c] of Object.entries(CATS)) top(v[k]).forEach(([id, q], i) => {
    const j = buscarJogador(id); if (!j) return
    j.ouro = (j.ouro || 0) + PREMIOS[i][0]; j.inventario ??= {}
    for (const [it, n] of [['poeira_gashapon', PREMIOS[i][1]], ['ficha_gashapon', PREMIOS[i][2]]]) if (ITENS[it]) j.inventario[it] = (j.inventario[it] || 0) + n
    if (i === 0) { j.titulosExtra ??= []; const t = `${c.emoji} ${c.nome} da Semana (${dataBonita(ant)})`; if (!j.titulosExtra.includes(t)) j.titulosExtra.push(t) }
  })
  gravar(); await salvar()
  for (const s of Object.keys(e.sem)) if (s < semanaId(-4)) delete e.sem[s]
  await enviar(sock, `🏆 *RESULTADO DA SEMANA ${dataBonita(ant)}* 🏆\n${L}\n${placar(ant)}\n${L}\n🎁 Prêmios entregues (ouro, poeira e ficha) e título para o 1º de cada categoria!\nNova semana começou. Veja o parcial com *!semana*.`)
}
let ocupado = false
export async function tick(sock) { if (ocupado) return; ocupado = true; try { ler(); await fechar(sock) } catch (e) { console.log('[semana] tick:', e?.message) } finally { ocupado = false } }
const feitos = new WeakSet()
export function hookSemana(sock) { try { if (!sock || feitos.has(sock)) return false; feitos.add(sock); if (globalThis.__semTimer) clearInterval(globalThis.__semTimer); globalThis.__semTimer = setInterval(() => tick(sock), 300000); globalThis.__semTimer.unref?.(); setTimeout(() => tick(sock), 45000).unref?.() } catch {} return false }

const MEDIDOS = ['!cacar', '!dimensao', '!dim', '!senhor', '!sd', '!infinita', '!inf', '!passe']
function envolver(COMANDOS) {
  for (const nome of MEDIDOS) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__sem) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const j = buscarJogador(ctx.id); if (j) { j.id ??= ctx.id; try { tocar(j) } catch {} }
      const r = await orig(ctx)
      try {
        if (j) {
          const txt = typeof r === 'string' ? r : (r && typeof r.legenda === 'string' ? r.legenda : '')
          if ((nome === '!senhor' || nome === '!sd')) { const m = txt.match(/Você causou \*([\d.]+)\*/); if (m) somar(j.id, 'senhores', parseInt(m[1].replace(/\./g, ''))) }
          if ((nome === '!dimensao' || nome === '!dim') && /DIMENSÃO CONQUISTADA/.test(txt)) somar(j.id, 'dimensional', 1)
          const novas = (txt.match(/\(NOVA!\)/g) || []).length; if (novas) somar(j.id, 'colecionador', novas)
          if (nome === '!cacar' && /VIT[ÓO]RIA/.test(txt) === false) {}
          if (txt) gravar()
        }
      } catch (e) { console.log('[semana] erro:', e?.message) }
      return r
    }, { __sem: true })
  }
}
export function instalarSemana(COMANDOS) {
  COMANDOS['!semana'] = async () => `🏆 *PLACAR DA SEMANA* (${dataBonita(semanaId())} — fecha segunda-feira)\n${L}\n${placar(semanaId())}\n${L}\n🎁 Top 3 de cada categoria ganham prêmios; o 1º leva título.`
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
}
export const _t = { valores, placar, fechar, W, semanaId, tocar, somar, reset() { E = null } }
