import { cfg } from './v3_equilibrio.js'
import { gravarJSON } from './gravar_seguro.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO } from './config.js'
import { ITENS } from './loja.js'
import { ehVip } from './sorteio.js'
import { cmdCacar, cmdDescansar } from './batalha.js'
import { cmdMinerar, cmdPescar, cmdColher } from './mundo.js'

const L = '——————————————'
const MIN = 60000
const ARQ = fileURLToPath(new URL('./estado_afk.json', import.meta.url))

// ===== AJUSTES =====
const AFK_PADRAO_MIN = 60

let E = { sessoes: {}, cd: {}, ultimo: {} }
try { E = { ...E, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch {}
const gravar = () => { try { gravarJSON(ARQ, E) } catch {} }

const semPersonagem = `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
const tempo = (ms) => {
  const m = Math.max(1, Math.ceil(ms / MIN))
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}min` : `${m}min`
}
// resposta que começa assim = não deu pra fazer agora (espera, sem vida...)
const falhou = (t) => typeof t !== 'string' || ['⏳', '⚠', '🩸'].some((p) => t.startsWith(p))
const snap = (j) => ({ ouro: j.ouro || 0, nivel: j.nivel || 1, inv: { ...(j.inventario || {}) } })

async function rodar(id, s) { globalThis.__afkRodando = true; try { return await rodar0(id, s) } finally { globalThis.__afkRodando = false } }
async function rodar0(id, s) {
  const j = buscarJogador(id)
  if (!j) return
  const ctx = { id, args: [] }
  if ((j.hp || 0) < (j.hpMax || 1) * 0.5) {
    const d = await cmdDescansar(ctx)
    if (!falhou(d)) s.desc += 1
  }
  if ((j.hp || 0) >= (j.hpMax || 1) * 0.4) {
    const r = await cmdCacar(ctx)
    if (!falhou(r)) {
      if (r.includes('VITÓRIA')) s.vit += 1
      else if (r.includes('DERROTA')) s.mortes += 1
      else s.emp += 1
    }
  }
  for (const f of [cmdMinerar, cmdPescar, cmdColher]) {
    const r = await f(ctx)
    if (!falhou(r)) s.trab += 1
  }
}

function resumo(id, s, motivo) {
  const j = buscarJogador(id)
  const nome = j?.nome || 'Herói'
  const dOuro = j ? (j.ouro || 0) - s.snap.ouro : 0
  const itens = []
  if (j) {
    for (const [k, q] of Object.entries(j.inventario || {})) {
      const d = q - (s.snap.inv[k] || 0)
      if (d > 0 && ITENS[k]) itens.push(`${ITENS[k].emoji} ${ITENS[k].nome} x${d}`)
    }
  }
  const mostra = itens.slice(0, 15)
  const mais = itens.length > 15 ? `\n... e mais ${itens.length - 15} tipos de item` : ''
  const nivel = j && j.nivel > s.snap.nivel ? `\n🌟 Nível ${s.snap.nivel} → ${j.nivel}` : ''
  return `🤖 *AFK de ${nome} terminou* (${motivo})\n${L}\n` +
    `⚔️ Vitórias: ${s.vit} | 💀 Mortes: ${s.mortes}\n⛏️ Trabalhos: ${s.trab}\n` +
    `💰 Ouro: ${dOuro >= 0 ? '+' : ''}${dOuro}${nivel}` +
    (mostra.length ? `\n🎁 ${mostra.join(', ')}${mais}` : '') +
    `\n${L}\n😴 AFK em descanso por ${cfg().afkCdMin} min`
}

function encerrar(id, motivo) {
  const s = E.sessoes[id]
  const txt = resumo(id, s, motivo)
  delete E.sessoes[id]
  E.cd[id] = Date.now() + (ehVip(buscarJogador(id) || {}) ? cfg().afkVipCdMin : cfg().afkCdMin) * MIN
  E.ultimo[id] = txt
  gravar()
  return txt
}

// chamada a cada 1 minuto pelo anuncios.js: joga pelos AFKs ativos e devolve avisos de fim
export async function verificarAfk() {
  const msgs = []
  const t = Date.now()
  for (const [id, s] of Object.entries(E.sessoes)) {
    try {
      if (t >= s.fim) { msgs.push(encerrar(id, 'tempo acabou')); continue }
      await rodar(id, s)
    } catch (e) { console.log('[afk] erro com', id, e) }
  }
  if (Object.keys(E.sessoes).length || msgs.length) { await salvar(); gravar() }
  return msgs
}

export async function cmdAfk({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  const a = (args[0] || '').toLowerCase()
  const s = E.sessoes[id]

  if (a === 'parar') {
    if (!s) return '⚠️ Você não está em AFK agora.'
    const txt = encerrar(id, 'parado por você')
    await salvar()
    return txt
  }

  if (s || a === 'status') {
    if (s) {
      return `🤖 *AFK ATIVO*\n${L}\n⏳ Faltam ${tempo(s.fim - Date.now())}\n` +
        `⚔️ Vitórias: ${s.vit} | 💀 Mortes: ${s.mortes} | ⛏️ Trabalhos: ${s.trab}\n${L}\nPra parar: *!afk parar*`
    }
    const cd = (E.cd[id] || 0) - Date.now()
    const ult = E.ultimo[id] ? `\n${L}\n${E.ultimo[id]}` : ''
    return `🤖 Você não está em AFK.${cd > 0 ? `\n⏳ Disponível de novo em ${tempo(cd)}` : '\n✅ Pronto pra usar: *!afk*'}${ult}`
  }

  const cd = (E.cd[id] || 0) - Date.now()
  if (cd > 0) return `😴 O AFK está em descanso. Disponível em *${tempo(cd)}*.`
  let min = a ? Number(a) : AFK_PADRAO_MIN
  if (!Number.isInteger(min) || min < 10) return `⚠️ Use: *!afk* ou *!afk minutos* (de 10 a ${cfg().afkMaxMin}).`
  min = Math.min(min, cfg().afkMaxMin)

  const hojeK = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10); E.dia ??= {}
  const dd = (E.dia[id] ??= { d: hojeK, m: 0 }); if (dd.d !== hojeK) { dd.d = hojeK; dd.m = 0 }
  const resta = cfg().afkDiaMin - dd.m
  if (resta < 10) return `😴 Você já usou seu limite de AFK de hoje (${cfg().afkDiaMin} min). Volta amanhã!`
  min = Math.min(min, resta); dd.m += min
  E.sessoes[id] = { inicio: Date.now(), fim: Date.now() + min * MIN, snap: snap(j), vit: 0, mortes: 0, emp: 0, trab: 0, desc: 0 }
  gravar()
  await rodar(id, E.sessoes[id])
  await salvar()
  gravar()
  return `🤖 *AFK LIGADO!*\n${L}\n⏳ Duração: ${min} min\n⚔️ Caça, ⛏️ minera, 🎣 pesca e 🌿 colhe sozinho.\n🍖 Descansa quando a vida baixa.\n${L}\nVer: *!afk status* | Parar: *!afk parar*\nAo terminar, o bot avisa no grupo.`
}
