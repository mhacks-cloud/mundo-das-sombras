import { gravarJSON } from './gravar_seguro.js'
import { aplicarPassivaAtributos } from './passivas.js'
import { multXp } from './xpbonus.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'
import { ITENS } from './loja.js'

const L = '——————————————'
const MIN = 60000
const HORA = 3600000
const rnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1))
const ARQ = fileURLToPath(new URL('./estado_eventos.json', import.meta.url))

// ===== AJUSTES: mude aqui se ficar fácil ou difícil =====
const HORDA_DURACAO = 20 * MIN
const HORDA_INTERVALO = [90 * MIN, 240 * MIN]
const RAID_DURACAO = 3 * HORA
const RAID_INTERVALO = [10 * HORA, 16 * HORA]
const RAID_VIDA = 25000
const CFG = {
  horda: { cd: 45000, perda: 0.04 },
  raid: { cd: 2 * MIN, perda: 0.08 },
}

const HORDAS = [
  { nome: 'Horda de Goblins', emoji: '👺', vida: [4000, 7000] },
  { nome: 'Horda de Mortos-Vivos', emoji: '🧟', vida: [5000, 9000] },
  { nome: 'Enxame de Morcegos Sombrios', emoji: '🦇', vida: [3500, 6000] },
  { nome: 'Invasão de Orcs', emoji: '👹', vida: [7000, 12000] },
]
const RAIDS = [
  { nome: 'Dragão das Cinzas', emoji: '🐉' },
  { nome: 'Rei Lich Eterno', emoji: '💀' },
  { nome: 'Leviatã do Abismo', emoji: '🦑' },
]
// [item, qtd mínima, qtd máxima, chance]
const LOOT = {
  horda: [['pedra_bruta', 1, 3, 1], ['osso_antigo', 1, 2, 0.4], ['gema_rubi', 1, 1, 0.25], ['gema_safira', 1, 1, 0.12], ['cristal_sombrio', 1, 1, 0.04]],
  raid: [['gema_safira', 1, 2, 1], ['cristal_sombrio', 1, 2, 0.6], ['diamante_negro', 1, 1, 0.25], ['estrela_caida', 1, 1, 0.08]],
}

let E = { horda: null, raid: null, proxHorda: 0, proxRaid: 0 }
try { E = { ...E, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch {}
const gravar = () => { try { gravarJSON(ARQ, E) } catch {} }

const semPersonagem = `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
const barra = (v, m) => { const c = Math.round((v / m) * 10); return '█'.repeat(c) + '░'.repeat(10 - c) }

// cria e encerra eventos. Devolve as mensagens de aviso.
export function verificar() {
  const t = Date.now()
  const msgs = []
  if (E.horda && t >= E.horda.fim) {
    msgs.push(`🔥 *${E.horda.nome}* destruiu parte da vila! Ninguém conseguiu derrotá-la a tempo.`)
    E.horda = null
  }
  if (!E.horda && t >= E.proxHorda) {
    const h = HORDAS[rnd(0, HORDAS.length - 1)]
    const vida = rnd(h.vida[0], h.vida[1])
    E.horda = { nome: h.nome, emoji: h.emoji, vida, vidaMax: vida, fim: t + HORDA_DURACAO, part: {}, cd: {} }
    E.proxHorda = E.horda.fim + rnd(HORDA_INTERVALO[0], HORDA_INTERVALO[1])
    msgs.push(`${h.emoji} *${h.nome.toUpperCase()} ATACA A VILA!*\n${L}\n❤️ Vida: ${vida}\n⏳ Tempo: 20 min\n🛡️ Use *!defender* pra lutar!`)
  }
  if (E.raid && t >= E.raid.fim) {
    msgs.push(`💨 *${E.raid.nome}* escapou... a raid acabou sem vitória.`)
    E.raid = null
  }
  if (!E.raid && t >= E.proxRaid) {
    const r = RAIDS[rnd(0, RAIDS.length - 1)]
    E.raid = { nome: r.nome, emoji: r.emoji, vida: RAID_VIDA, vidaMax: RAID_VIDA, fim: t + RAID_DURACAO, part: {}, cd: {} }
    E.proxRaid = E.raid.fim + rnd(RAID_INTERVALO[0], RAID_INTERVALO[1])
    msgs.push(`${r.emoji} *RAID! ${r.nome.toUpperCase()} APARECEU!*\n${L}\n❤️ Vida: ${RAID_VIDA}\n⏳ Tempo: 3 horas\n⚔️ Todos juntos! Use *!atacarraid*`)
  }
  if (msgs.length) gravar()
  return msgs
}

// pra avisar sozinho no grupo (ligamos no próximo passo)
export function iniciarAnuncios(enviar) {
  setInterval(() => { for (const m of verificar()) enviar(m) }, 60000)
}

function subir(j) {
  let s = 0
  while (j.nivel < (globalThis.__NIVEL_MAX ?? 200) && j.xp >= xpParaProximoNivel(j.nivel)) {
    j.xp -= xpParaProximoNivel(j.nivel)
    j.nivel += 1
    j.pontos += NIVEL.pontosPorNivel
    j.hpMax += NIVEL.hpPorNivel
    j.mpMax += NIVEL.mpPorNivel
    s += 1
  }
  if (s > 0) { j.hp = j.hpMax; j.mp = j.mpMax }
  return s
}

function darItem(j, k, q = 1) {
  if (!ITENS[k]) return ''
  j.inventario ??= {}
  j.inventario[k] = (j.inventario[k] || 0) + q
  return `${ITENS[k].emoji} ${ITENS[k].nome}${q > 1 ? ` x${q}` : ''}`
}

async function premiar(tipo, ev) {
  const rank = Object.entries(ev.part).filter(([p]) => !globalThis.__ehOculto?.(p)).sort((a, b) => b[1].dano - a[1].dano)
  const out = []
  for (const [i, [pid, p]] of rank.entries()) {
    const j = buscarJogador(pid)
    if (!j) continue
    const mvp = i === 0
    const mult = i === 0 ? 1.5 : i === 1 ? 1.3 : i === 2 ? 1.15 : 1
    const base = tipo === 'raid' ? [600 + j.nivel * 40, 500 + j.nivel * 60] : [80 + j.nivel * 8, 60 + j.nivel * 12]
    const xp = Math.floor(base[0] * mult)
    const ouro = Math.floor(base[1] * mult)
    j.xp += Math.round(xp * multXp(j))
    j.ouro = (j.ouro || 0) + ouro
    const drops = []
    for (const [k, a, b, ch] of LOOT[tipo]) {
      if (Math.random() < ch) { const t = darItem(j, k, rnd(a, b)); if (t) drops.push(t) }
    }
    if (mvp) { const t = darItem(j, tipo === 'raid' ? 'estrela_caida' : 'gema_safira'); if (t) drops.push(t) }
    const s = subir(j)
    out.push(`${mvp ? '🏆' : `${i + 1}.`} *${p.nome}* — ${p.dano} dano\n   ✨ +${xp} XP | 💰 +${ouro}` +
      (drops.length ? `\n   🎁 ${drops.join(', ')}` : '') + (s ? `\n   🌟 LEVEL UP! Nível ${j.nivel}` : ''))
  }
  await salvar()
  return out.join('\n\n')
}

async function atacar(tipo, id) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  const pre = verificar().join('\n\n')
  const ev = E[tipo]
  if (!ev) return (pre ? pre + '\n\n' : '') + `⚠️ Não tem ${tipo === 'raid' ? 'nenhuma raid' : 'nenhuma horda'} ativa agora. Veja com *!${tipo}*`
  const c = CFG[tipo]
  const agora = Date.now()
  const falta = (ev.cd[id] || 0) + c.cd - agora
  if (falta > 0) return `⏳ Espere ${Math.ceil(falta / 1000)}s pra agir de novo.`
  if ((j.hp || 0) < (j.hpMax || 1) * 0.25) return '🩸 Você está ferido demais! Use uma poção: *!usar pocao_vida*'


  const ataqueHorda = j.classe === 'necromante'
    ? aplicarPassivaAtributos(j, {
        atk: j.ataque || 10,
        def: j.defesa,
        agi: j.agilidade
      }).atk
    : (j.ataque || 10)

  let dano = Math.floor((ataqueHorda + (j.nivel || 1) * 3) * (0.8 + Math.random() * 0.7))

  const crit = Math.random() < 0.1
  if (crit) dano *= 2
  const perda = Math.max(1, Math.floor(j.hpMax * c.perda))
  j.hp = Math.max(1, j.hp - perda)
  ev.cd[id] = agora
  ev.vida = Math.max(0, ev.vida - dano)
  ev.part[id] = { nome: j.nome || 'Herói', dano: (ev.part[id]?.dano || 0) + dano }

  if (ev.vida <= 0) {
    const resultado = await premiar(tipo, ev)
    E[tipo] = null
    gravar()
    return `🎉 *${ev.nome.toUpperCase()} DERROTADO!*\n${L}\n${resultado}`
  }
  await salvar()
  gravar()
  return `${ev.emoji} *${tipo === 'raid' ? 'GOLPE NA RAID' : 'DEFESA DA VILA'}!*\n${L}\n` +
    `💥 Você causou ${dano} de dano${crit ? ' (CRÍTICO!)' : ''}\n` +
    `🩸 Perdeu ${perda} vida (${j.hp}/${j.hpMax})\n` +
    `${ev.nome}: ${ev.vida}/${ev.vidaMax}\n[${barra(ev.vida, ev.vidaMax)}]`
}

async function painel(tipo, id) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem
  const pre = verificar().join('\n\n')
  const ev = E[tipo]
  if (!ev) {
    const vazio = tipo === 'raid' ? '🐉 Nenhuma raid ativa. Chefes gigantes surgem sem aviso, fique de olho!' : '🏘️ A vila está em paz... por enquanto.'
    return (pre ? pre + '\n\n' : '') + vazio
  }
  const min = Math.max(1, Math.ceil((ev.fim - Date.now()) / MIN))
  const rank = Object.entries(ev.part).filter(([p]) => !globalThis.__ehOculto?.(p)).map((e) => e[1]).sort((a, b) => b.dano - a.dano).slice(0, 5)
    .map((p, i) => `${i + 1}. ${p.nome} — ${p.dano}`).join('\n') || 'Ninguém lutou ainda.'
  return `${ev.emoji} *${ev.nome.toUpperCase()}*\n${L}\n❤️ ${ev.vida}/${ev.vidaMax}\n[${barra(ev.vida, ev.vidaMax)}]\n` +
    `⏳ Faltam ${min} min\n${L}\n📊 *Ranking de dano*\n${rank}\n${L}\n` +
    `Lutar: *${tipo === 'raid' ? '!atacarraid' : '!defender'}*`
}

export const cmdHorda = async ({ id }) => painel('horda', id)
export const cmdDefender = async ({ id }) => atacar('horda', id)
export const cmdRaid = async ({ id }) => painel('raid', id)
export const cmdAtacarRaid = async ({ id }) => atacar('raid', id)
