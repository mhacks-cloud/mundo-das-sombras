// MDS PASSE - Passe de Batalha mensal: 50 niveis, trilha GRATIS + trilha VIP. Reinicia todo mes (horario de Brasilia).
//  !passe              mostra seu nivel, pontos e proximas recompensas
//  !passe resgatar     pega TODAS as recompensas liberadas (gratis e, se for VIP, tambem as VIP)
// Pontos: cacada +4 · missao diaria +30 · bau do dia +60 · masmorra de dimensao +40 (parcial +10) · bater no Senhor +12 · torre/dungeon/expedicao
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
let vip = null
try { vip = await import('./sorteio.js') } catch {}
let runas = null
try { runas = await import('./v3_runas.js') } catch {}

const L = '━━━━━━━━━━━━━━━━━━'
const NIVEIS = 50, PTS = 100
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const br = () => new Date(Date.now() - 3 * 3600000)
const mesBR = () => br().toISOString().slice(0, 7)
const nomeItem = (k) => (ITENS[k] ? `${ITENS[k].emoji || ''} ${ITENS[k].nome}` : k)
const ehVip = (j) => { try { return !!vip?.ehVip?.(j) } catch { return false } }
const pegarRuna = (j, tier) => { if (!runas?.darRuna) return null; const ts = Object.keys(runas.TIPOS); return runas.darRuna(j, ts[Math.floor(Math.random() * ts.length)], tier) }

// recompensa do nivel n: { gratis: [...], vip: [...] } onde cada item = ['ouro', q] | ['item', chave, q] | ['runa', tier] | ['talento', q] | ['titulo', texto]
function recompensa(n) {
  const mes = mesBR().split('-').reverse().join('/')
  const g = [['ouro', 4000 + n * 1500]], v = [['ouro', 6000 + n * 2500]]
  if (n % 2 === 0) { g.push(['item', 'pedra_bruta', 10 + n]); v.push(['item', 'poeira_gashapon', 2 + Math.floor(n / 5)]) }
  if (n % 5 === 0) { g.push(['item', 'poeira_gashapon', 3 + n / 5]); g.push(['item', 'ficha_gashapon', 1]); v.push(['item', 'fragmento_dimensional', 1 + Math.floor(n / 10)]); v.push(['item', 'pocao_vida_suprema', 2]) }
  if (n % 10 === 0) { g.push(['talento', 1]); g.push(['runa', Math.min(4, n / 10)]); v.push(['runa', Math.min(5, n / 10 + 1)]) }
  if (n === 25) { v.push(['titulo', `🎖️ Veterano do Passe (${mes})`]) }
  if (n === 50) { g.push(['titulo', `🏅 Mestre do Passe (${mes})`]); v.push(['titulo', `💎 Lenda do Passe (${mes})`]); v.push(['item', 'estrela_caida', 2]); v.push(['item', 'diamante_negro', 5]) }
  return { gratis: g, vip: v }
}
function dar(j, r) {
  const [t, a, b] = r
  if (t === 'ouro') { j.ouro = (j.ouro || 0) + a; return `💰 ${fmt(a)}` }
  if (t === 'item') { if (!ITENS[a]) return null; j.inventario ??= {}; j.inventario[a] = (j.inventario[a] || 0) + b; return `${nomeItem(a)} x${b}` }
  if (t === 'runa') return pegarRuna(j, a) ? `🔮 Runa (tier ${a})` : null
  if (t === 'talento') { j.talentoExtra = (j.talentoExtra || 0) + a; return `🌳 +${a} ponto de talento` }
  if (t === 'titulo') { j.titulosExtra ??= []; if (!j.titulosExtra.includes(a)) j.titulosExtra.push(a); return `🏷️ ${a}` }
  return null
}
function P(j) {
  const m = mesBR(); j.passe ??= {}
  if (j.passe.mes !== m) j.passe = { mes: m, pts: 0, gratis: 0, vip: 0 }
  return j.passe
}
const nivelDe = (p) => Math.min(NIVEIS, Math.floor(p.pts / PTS))
export function darPontos(j, q) { if (!j || !(q > 0)) return; const p = P(j); p.pts += q }
globalThis.__passePts = (j, q) => { try { darPontos(j, q) } catch {} }
function texto(j) {
  const p = P(j), n = nivelDe(p), v = ehVip(j), falta = n >= NIVEIS ? 0 : PTS - (p.pts % PTS)
  const pend = (trilha, lim) => { let q = 0; for (let i = trilha + 1; i <= lim; i++) q++; return q }
  const livresG = pend(p.gratis, n), livresV = v ? pend(p.vip, n) : 0
  const prox = []; for (let i = n + 1; i <= Math.min(NIVEIS, n + 3); i++) { const r = recompensa(i); prox.push(`*Nv ${i}:* ${[...r.gratis.map((x) => rotulo(x))].join(' + ')}${v ? ' | 👑 ' + r.vip.map((x) => rotulo(x)).join(' + ') : ''}`) }
  const bar = '█'.repeat(Math.round((n / NIVEIS) * 12)) + '░'.repeat(12 - Math.round((n / NIVEIS) * 12))
  return `🎟️ *PASSE DE BATALHA — ${mesBR().split('-').reverse().join('/')}*\n${L}\nNível *${n}/${NIVEIS}* [${bar}]\n✨ Pontos: ${fmt(p.pts)}${n < NIVEIS ? ` (faltam ${falta} para o próximo)` : ' — MÁXIMO!'}\n${v ? '👑 Trilha VIP: *ativa*' : '👑 Trilha VIP: bloqueada (só para VIPs)'}\n${L}\n🎁 Para resgatar: *${livresG}* grátis${v ? ` + *${livresV}* VIP` : ''} → *!passe resgatar*\n${prox.length ? '📍 Próximas:\n' + prox.join('\n') + '\n' : ''}${L}\n💡 Ganhe pontos: caçada +4 · missão diária +30 · baú do dia +60 · dimensão +40 · Senhor +12 · torre/dungeon +8`
}
const rotulo = ([t, a, b]) => t === 'ouro' ? `💰${fmt(a)}` : t === 'item' ? `${ITENS[a]?.emoji || '🎁'}x${b}` : t === 'runa' ? '🔮runa' : t === 'talento' ? '🌳talento' : '🏷️título'
async function resgatar(j) {
  const p = P(j), n = nivelDe(p), v = ehVip(j), ganhos = []
  if (p.gratis >= n && (!v || p.vip >= n)) return n ? 'ℹ️ Você não tem recompensas novas. Jogue para subir de nível!' : 'ℹ️ Você ainda está no nível 0. Jogue para ganhar pontos!'
  for (let i = p.gratis + 1; i <= n; i++) for (const r of recompensa(i).gratis) { const t = dar(j, r); if (t) ganhos.push(t) }
  p.gratis = Math.max(p.gratis, n)
  if (v) { for (let i = p.vip + 1; i <= n; i++) for (const r of recompensa(i).vip) { const t = dar(j, r); if (t) ganhos.push('👑 ' + t) } p.vip = Math.max(p.vip, n) }
  await salvar()
  // junta itens repetidos na exibicao
  return `🎁 *RECOMPENSAS DO PASSE!*\n${L}\n${ganhos.slice(0, 40).join('\n')}${ganhos.length > 40 ? `\n… e mais ${ganhos.length - 40}` : ''}`
}

// ---- pontos automaticos ----
const REGRAS = [
  ['!cacar', /VIT[ÓO]RIA/, 4], ['!torre', /ANDAR \d+ VENCIDO|VENCIDO|SUBIU/i, 8], ['!dungeon', /DUNGEON CONCLUÍDA/, 8], ['!dg', /DUNGEON CONCLUÍDA/, 8],
  ['!expedicao', /EXPEDIÇÃO CONCLUÍDA/, 8], ['!exp', /EXPEDIÇÃO CONCLUÍDA/, 8],
  ['!dimensao', /DIMENSÃO CONQUISTADA/, 40], ['!dim', /DIMENSÃO CONQUISTADA/, 40], ['!dimensao', /Você caiu na sala/, 10], ['!dim', /Você caiu na sala/, 10],
  ['!senhor', /Você causou/, 12], ['!sd', /Você causou/, 12], ['!krampus', /Você causou/, 12], ['!hardcore', /ANDAR \d+ VENCIDO/, 6], ['!hc', /ANDAR \d+ VENCIDO/, 6],
]
const CMDS = [...new Set([...REGRAS.map((r) => r[0]), '!diarias', '!dia', '!agir', '!duelar', '!aceitar', '!pet'])]
function envolver(COMANDOS) {
  for (const nome of CMDS) {
    const orig = COMANDOS[nome]; if (typeof orig !== 'function' || orig.__passe) continue
    COMANDOS[nome] = Object.assign(async (ctx) => {
      const r = await orig(ctx)
      try {
        const j = buscarJogador(ctx.id); if (!j) return r
        const txt = typeof r === 'string' ? r : (r && typeof r.legenda === 'string' ? r.legenda : '')
        let ganho = 0
        for (const [c, re, q] of REGRAS) if (c === nome && re.test(txt)) { ganho += q; break }
        const missoes = (txt.match(/Missão concluída/g) || []).length; if (missoes) ganho += 30 * missoes
        if (/BAÚ DO DIA ABERTO/.test(txt)) ganho += 60
        if (nome === '!duelar' || nome === '!aceitar') { if (/VIT[ÓO]RIA|venceu/i.test(txt)) ganho += 10 }
        if (ganho) { const antes = nivelDe(P(j)); darPontos(j, ganho); const dep = nivelDe(P(j)); if (dep > antes && typeof r === 'string') return r + `\n🎟️ *Passe subiu para o nível ${dep}!* (!passe resgatar)` }
      } catch (e) { console.log('[passe] erro:', e?.message) }
      return r
    }, { __passe: true })
  }
}
export function instalarPasse(COMANDOS) {
  COMANDOS['!passe'] = async ({ id, args }) => {
    const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
    if (/^resgat|^pegar|^coletar/.test(String(args?.[0] || '').toLowerCase())) return resgatar(j)
    return texto(j)
  }
  envolver(COMANDOS)
  for (const ms of [1500, 10000, 60000]) setTimeout(() => { try { envolver(COMANDOS) } catch {} }, ms).unref?.()
}
export const _t = { recompensa, P, nivelDe, darPontos, texto, resgatar }
