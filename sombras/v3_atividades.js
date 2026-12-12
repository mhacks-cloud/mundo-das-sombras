// MDS ATIVIDADES - Pesca e Mineracao (renda extra e materiais). Cada uma tem nivel proprio que sobe com o uso.
//  !pescar [status]     joga a linha (15 min de espera, 10 por dia somando pesca e mineracao)
//  !minerar [status]    cava (rende Pedra Bruta, gemas, minerios e raridades)
import { buscarJogador, salvar } from './banco.js'
import { ITENS } from './loja.js'
let runas = null
try { runas = await import('./v3_runas.js') } catch {}

const L = '━━━━━━━━━━━━━━━━━━'
const CFG = { espera: 15 * 60000, porDia: 10, nivelMax: 20 }
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR')
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const diaBR = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)
const mat = (k, nome, emoji, preco) => { ITENS[k] ??= { nome, emoji, tipo: 'material', preco, nivel: 1 } }
mat('peixe_rio', 'Peixe do Rio', '🐟', 120); mat('peixe_dourado', 'Peixe Dourado', '🐠', 900); mat('peixe_abissal', 'Peixe Abissal', '🐡', 3500); mat('peixe_lendario', 'Peixe Lendário', '🐉', 15000)
mat('minerio_ferro', 'Minério de Ferro', '⛓️', 150); mat('minerio_prata', 'Minério de Prata', '🥈', 800); mat('minerio_mithril', 'Minério de Mithril', '🔹', 3000); mat('minerio_dimensional', 'Minério Dimensional', '🔮', 12000)
mat('poeira_gashapon', 'Poeira de Gashapon', '🌟', 0); mat('pedra_bruta', 'Pedra Bruta', '🪨', 20)
const xpNivel = (n) => Math.round(60 * n ** 1.5)
function A(j, tipo) {
  j.ativ ??= {}; const a = (j.ativ[tipo] ??= { nv: 1, xp: 0, total: 0 })
  if (j.ativ.dia !== diaBR()) { j.ativ.dia = diaBR(); j.ativ.hoje = 0 }
  return a
}
function sobe(a) { let s = 0; while (a.nv < CFG.nivelMax && a.xp >= xpNivel(a.nv)) { a.xp -= xpNivel(a.nv); a.nv++; s++ } return s }
const ROT = { pesca: { nome: 'Pesca', emoji: '🎣' }, mineracao: { nome: 'Mineração', emoji: '⛏️' } }

function pescar(j, a) {
  const nv = a.nv, ln = [], r = Math.random()
  const peso = Math.min(1, nv / 20)
  let k, q = 1
  if (r < 0.015 + peso * 0.025) { k = 'peixe_lendario' } else if (r < 0.10 + peso * 0.10) { k = 'peixe_abissal'; q = rnd(1, 2) } else if (r < 0.40 + peso * 0.15) { k = 'peixe_dourado'; q = rnd(1, 2) } else { k = 'peixe_rio'; q = rnd(2, 4) + Math.floor(nv / 4) }
  if (Math.random() < 0.08) { ln.push('🥾 Só uma bota velha... (e uns trocados)'); j.ouro = (j.ouro || 0) + rnd(50, 300) * nv; return { ln, xp: 8 } }
  j.inventario ??= {}; j.inventario[k] = (j.inventario[k] || 0) + q; ln.push(`${ITENS[k].emoji} Você pescou *${ITENS[k].nome}* x${q}`)
  if (Math.random() < 0.12 + peso * 0.1) { const o = rnd(300, 900) * nv; j.ouro = (j.ouro || 0) + o; ln.push(`💰 Achou um baú velho: +${fmt(o)} ouro`) }
  if (Math.random() < 0.05 + peso * 0.05) { const p = rnd(1, 2 + Math.floor(nv / 5)); j.inventario.poeira_gashapon = (j.inventario.poeira_gashapon || 0) + p; ln.push(`🌟 Poeira de Gashapon x${p}`) }
  if (nv >= 10 && Math.random() < 0.015 && runas?.darRuna) { const ts = Object.keys(runas.TIPOS); const t = runas.darRuna(j, ts[rnd(0, ts.length - 1)], 1); if (t) ln.push(`🔮 ${t}`) }
  return { ln, xp: 12 + (k === 'peixe_lendario' ? 60 : k === 'peixe_abissal' ? 20 : 0) }
}
function minerar(j, a) {
  const nv = a.nv, ln = [], peso = Math.min(1, nv / 20)
  j.inventario ??= {}
  if (Math.random() < 0.08) { const d = Math.max(1, Math.round((j.hpMax || 100) * 0.1)); j.hp = Math.max(1, (j.hp || 0) - d); ln.push(`💥 Desabamento! Você perdeu ${fmt(d)} de vida, mas escapou.`) }
  const pb = rnd(6, 14) + nv * 2; j.inventario.pedra_bruta = (j.inventario.pedra_bruta || 0) + pb; ln.push(`🪨 Pedra Bruta x${pb}`)
  const r = Math.random()
  const k = r < 0.01 + peso * 0.02 ? 'minerio_dimensional' : r < 0.08 + peso * 0.1 ? 'minerio_mithril' : r < 0.35 + peso * 0.15 ? 'minerio_prata' : 'minerio_ferro'
  const q = rnd(1, 3); j.inventario[k] = (j.inventario[k] || 0) + q; ln.push(`${ITENS[k].emoji} ${ITENS[k].nome} x${q}`)
  if (Math.random() < 0.18 + peso * 0.1) { const g = Math.random() < 0.5 ? 'gema_rubi' : 'gema_safira'; if (ITENS[g]) { j.inventario[g] = (j.inventario[g] || 0) + 1; ln.push(`${ITENS[g].emoji} ${ITENS[g].nome}`) } }
  if (nv >= 8 && Math.random() < 0.012 + peso * 0.01 && ITENS.diamante_negro) { j.inventario.diamante_negro = (j.inventario.diamante_negro || 0) + 1; ln.push(`${ITENS.diamante_negro.emoji} Diamante Negro!`) }
  if (nv >= 15 && Math.random() < 0.004 && ITENS.estrela_caida) { j.inventario.estrela_caida = (j.inventario.estrela_caida || 0) + 1; ln.push(`${ITENS.estrela_caida.emoji} Estrela Caída!`) }
  return { ln, xp: 14 + (k === 'minerio_dimensional' ? 60 : k === 'minerio_mithril' ? 20 : 0) }
}
function statusTxt(j, tipo) {
  const a = A(j, tipo), r = ROT[tipo]
  return `${r.emoji} *${r.nome.toUpperCase()}* — nível *${a.nv}/${CFG.nivelMax}* (${fmt(a.xp)}/${a.nv >= CFG.nivelMax ? '—' : fmt(xpNivel(a.nv))} XP)\n${L}\n📊 Hoje: ${j.ativ.hoje || 0}/${CFG.porDia} (pesca + mineração) · total: ${a.total}\n⏳ Espera: ${CFG.espera / 60000} min\n${tipo === 'pesca' ? '🐟 Peixes valem ouro no *!vender*; raros podem render baú, poeira e runa.' : '🪨 Rende muita Pedra Bruta, gemas, minérios e raridades. Cuidado com desabamentos.'}`
}
async function cmd(tipo, { id, args }) {
  const j = buscarJogador(id); if (!j) return '⚠️ Você ainda não tem personagem. Crie com *!criar SeuNome*'
  const a = A(j, tipo)
  if (/^stat|^info|^nivel/.test(String(args?.[0] || '').toLowerCase())) return statusTxt(j, tipo)
  if ((j.nivel || 1) < 3) return '🔒 Exige nível 3.'
  if ((j.ativ.hoje || 0) >= CFG.porDia + (globalThis.__vipExtra ? globalThis.__vipExtra(j, 'ativ') : 0)) return `⏳ Você já usou suas ${CFG.porDia} atividades de hoje. Volta à meia-noite (Brasília).`
  const falta = (j.ativ.ult || 0) + CFG.espera - Date.now(); if (falta > 0) return `⏳ Descanse um pouco: faltam *${Math.ceil(falta / 60000)} min*.`
  if ((j.hp || 0) <= 1 && tipo === 'mineracao') return '🩸 Você está sem vida para cavar. Use *!descansar*.'
  j.ativ.ult = Date.now(); j.ativ.hoje = (j.ativ.hoje || 0) + 1; a.total++
  const r = tipo === 'pesca' ? pescar(j, a) : minerar(j, a)
  a.xp += r.xp; const s = sobe(a)
  globalThis.__passePts?.(j, 5)
  await salvar()
  return `${ROT[tipo].emoji} *${ROT[tipo].nome.toUpperCase()}*\n${L}\n${r.ln.join('\n')}${s ? `\n⭐ *${ROT[tipo].nome} subiu para o nível ${a.nv}!*` : ''}\n${L}\n+${r.xp} XP de ${ROT[tipo].nome.toLowerCase()} · hoje ${j.ativ.hoje}/${CFG.porDia}`
}
export function instalarAtividades(COMANDOS) {
  for (const n of ['!pescar', '!pesca']) COMANDOS[n] = (c) => cmd('pesca', c)
  for (const n of ['!minerar', '!mineracao', '!mineração']) COMANDOS[n] = (c) => cmd('mineracao', c)
}
export const _t = { cmd, pescar, minerar, A, xpNivel }
