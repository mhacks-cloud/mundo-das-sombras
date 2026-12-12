// MDS STATUS v2 - !status organizado em blocos, com numeros reais de combate (mago incluso) e Pesca/Mineracao/Colheita.
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { CLASSES, TREINO, xpParaProximoNivel } from './config.js'
import { calcularPoder, posicaoPoder, fmt, infoArma } from './poder.js'
import { bonusSkill, infoEvolucao } from './skills.js'
import { chanceCritico } from './batalha.js'
import { ITENS } from './loja.js'
import { armaMagica } from './passivas.js'

const L = '━━━━━━━━━━━━━━━━━━'
const MIN = 60000
const barra = (a, m, t = 12) => { const c = Math.max(0, Math.min(t, Math.round((a / Math.max(1, m)) * t))); return '▰'.repeat(c) + '▱'.repeat(t - c) }
const tempo = (ms) => { const m = Math.ceil(ms / MIN); return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}` : `${m}min` }
const pronto = (ult, int) => { const f = (ult || 0) + int - Date.now(); return f > 0 ? `⏳${tempo(f)}` : '✅' }
const pct = (v) => (Math.round(v * 1000) / 10).toString().replace('.', ',') + '%'
const dif = (a, b) => (b === undefined || a - b <= 0 ? '' : ` _(+${fmt(a - b)})_`)
const ehMago = (j) => j.classe === 'mago' || j.classe === 'necromante'
const diaBR = () => new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10)

function ferr(j, t) { return Math.min(5, (j.ferramentas || {})[t] || 0) }
function atividade(j, t, rot, emoji) {
  const a = j.ativ?.[t]
  return `${emoji} ${rot}: nv *${a?.nv || 1}/20*${a?.total ? ` · ${fmt(a.total)}x` : ''}`
}
function coleta(j) {
  const hoje = j.ativ?.dia === diaBR() ? (j.ativ.hoje || 0) : 0
  const cd = { pescar: 6, minerar: 8, colher: 8 }
  const p = (k) => pronto(j.trab?.[k], Math.round(cd[k] * MIN * (1 - 0.1 * ferr(j, k))))
  return `🎣⛏️🌿 *COLETA*\n` +
    `${atividade(j, 'pesca', 'Pesca', '🎣')} · ${p('pescar')}\n` +
    `${atividade(j, 'mineracao', 'Mineração', '⛏️')} · ${p('minerar')}\n` +
    `🌿 Colheita: ${j.colheitas ? fmt(j.colheitas) + 'x' : 'ferramenta nv *' + ferr(j, 'colher') + '*'} · ${p('colher')}\n` +
    `📊 Pesca+Mineração hoje: *${hoje}*/${10 + (globalThis.__vipExtra ? globalThis.__vipExtra(j, 'ativ') : 0)}\n` +
    `🛠️ Ferramentas: ⛏️${ferr(j, 'minerar')} 🎣${ferr(j, 'pescar')} 🌿${ferr(j, 'colher')} _(máx 5)_`
}

export async function cmdStatus({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.\nCrie o seu com: *!criar SeuNome*'
  const c = CLASSES[j.classe] || { emoji: '❔', nome: j.classe }
  const b = j.base || {}, need = xpParaProximoNivel(j.nivel), evo = infoEvolucao(j) || {}
  const poder = calcularPoder(j), pos = posicaoPoder(j, todosJogadores())
  const ef = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  const crit = chanceCritico(ef.agi)
  const est = globalThis.__renEstrelas ? globalThis.__renEstrelas(j) : ''
  const mago = ehMago(j)
  const arma = infoArma(j)

  let t = `📊 *${j.nome.toUpperCase()}*${est ? ' ' + est : ''}\n${c.emoji} ${evo.nome || c.nome} · ⭐ Nv *${j.nivel}* · 💥 FC *${fmt(poder)}* (#${pos.pos}/${pos.total})\n${L}\n`
  t += `✨ XP *${fmt(j.xp)}/${fmt(need)}* (${Math.floor((j.xp / need) * 100)}%)\n${barra(j.xp, need)}\n${L}\n`
  t += `⚔️ *ATRIBUTOS*\n❤️ Vida *${fmt(j.hp)}/${fmt(j.hpMax)}*${dif(j.hpMax, b.hp)}\n🔵 Mana *${fmt(j.mp)}/${fmt(j.mpMax)}*${dif(j.mpMax, b.mp)}\n`
  t += `${mago ? '🔮' : '⚔️'} Ataque *${fmt(j.ataque)}*${dif(j.ataque, b.ataque)}${ef.atk !== j.ataque ? ` → *${fmt(ef.atk)}* em combate` : ''}\n`
  if (mago) {
    const ie = Object.values(j.equip || {}).reduce((s, k) => s + (ITENS[k]?.int || 0), 0)
    t += `🧠 Inteligência *${fmt(j.inteligencia || 0)}*${ie ? ` _(+${fmt(ie)} equip.)_` : ''}\n`
    const ak = j.equip?.arma
    if (ak && !armaMagica(ak)) t += `⚠️ Arma comum corta seu dano! Use um *cajado*.\n`
    else if (!ak) t += `⚠️ Sem arma: equipe um cajado.\n`
  }
  t += `🛡️ Defesa *${fmt(j.defesa)}*${dif(j.defesa, b.defesa)}${ef.def !== j.defesa ? ` → *${fmt(ef.def)}*` : ''}\n💨 Agilidade *${fmt(j.agilidade)}*${dif(j.agilidade, b.agilidade)}\n`
  t += `🎯 Crítico *${pct(crit)}*${j.pontos > 0 ? ` · 🎁 *${j.pontos} pontos livres* (!distribuir)` : ''}\n`
  if (arma) t += `🗡️ ${arma.item}: ${arma.emoji} ${arma.nome} +${arma.pct}% ${arma.rotulo}\n`
  t += `${L}\n${coleta(j)}\n${L}\n`
  t += `⏱️ *TEMPOS*\n🏋️ Treino ${pronto(j.ultimoTreino, TREINO.intervaloMs)} · ⚔️ Caçada ${pronto(j.ultimaCaca, 2 * MIN)}\n🏰 Dungeon ${pronto(j.ultimaDungeon, 60 * MIN)} · 🏕️ Descanso ${pronto(j.ultimoDescanso, 10 * MIN)}\n${L}\n`
  t += `🌟 Evolução *${evo.atual ?? 0}/${evo.max ?? 0}*${evo.proxNome ? ` → ${evo.proxNome} (nv ${evo.proxNivel}, ${fmt(evo.proxCusto)} ouro)` : ' 👑 forma máxima'}\n💰 Ouro *${fmt(j.ouro)}*`
  return t
}

// conta colheitas (a Colheita nao tinha nivel nem contador)
const ok = (r) => typeof r === 'string' && !['⏳', '⚠', '🩸'].some((p) => r.startsWith(p))
function envolver(COMANDOS) {
  for (const n of ['!colher']) {
    const o = COMANDOS[n]; if (!o || o.__colhe) continue
    const f = async (ctx) => { const r = await o(ctx); try { if (ok(r)) { const j = buscarJogador(ctx.id); if (j) { j.colheitas = (j.colheitas || 0) + 1; await salvar() } } } catch {} return r }
    COMANDOS[n] = Object.assign(f, o, { __colhe: true })
  }
}
export function instalarStatus(COMANDOS) {
  COMANDOS['!status'] = cmdStatus
  for (const ms of [2500, 13000, 75000]) setTimeout(() => envolver(COMANDOS), ms).unref?.()
}
export { cmdStatus as _cmdStatus }
