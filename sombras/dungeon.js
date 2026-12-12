import { membrosSeLider } from './social.js'
import { multXp } from './xpbonus.js'
// MUNDO DAS SOMBRAS - DUNGEONS E CHEFES
import { buscarJogador, salvar } from './banco.js'
import { bonusSkill } from './skills.js'
import { passivaAtaque, passivaDefesa } from './passivas.js'
import { DIF } from './dificuldade.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'
import { ITENS } from './loja.js'
import { DUNGEONS_EXTRA } from './monstrosextra.js'
import { registrarTentativa, resumoTentativas } from './estatisticas.js'
import { DUNGEONS_NOVAS } from './dungeons_novas.js'
import { comModificador } from './modificadores.js'
import { sortearRaridade } from './raridade.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const ESPERA_MS = 60 * 60 * 1000
const MAX_RODADAS = 25

const m = (nome, emoji, hp, atk, def, agi) => ({ nome, emoji, hp, atk, def, agi })

export const DUNGEONS = {
  ...DUNGEONS_EXTRA,
  ...DUNGEONS_NOVAS,
  1: {
    nome: 'Caverna dos Ecos', emoji: '🕳️', nivel: 1,
    salas: [m('Morcego Sombrio', '🦇', 35, 10, 3, 12), m('Slime Venenoso', '🟣', 50, 12, 4, 5), m('Goblin Sombrio', '👺', 65, 15, 6, 9)],
    chefe: m('Rei Slime', '👑', 160, 20, 8, 6),
    xp: 150, ouro: 120,
    drops: [{ item: 'pocao_vida', qtd: 2, chance: 1 }, { item: 'couro', qtd: 1, chance: 0.3 }, { item: 'espada_ferro', qtd: 1, chance: 0.3 }],
  },
  2: {
    nome: 'Cripta Esquecida', emoji: '⚰️', nivel: 5,
    salas: [m('Esqueleto Arqueiro', '🏹', 90, 24, 10, 14), m('Zumbi Brutal', '🧟', 130, 28, 12, 4), m('Espectro Uivante', '👻', 110, 32, 12, 16)],
    chefe: m('Lich Menor', '☠️', 320, 42, 18, 12),
    xp: 500, ouro: 400,
    drops: [{ item: 'pocao_vida', qtd: 3, chance: 1 }, { item: 'pocao_mana', qtd: 2, chance: 0.6 }, { item: 'cota_malha', qtd: 1, chance: 0.25 }, { item: 'espada_aco', qtd: 1, chance: 0.25 }],
  },
  3: {
    nome: 'Abismo Carmesim', emoji: '🌋', nivel: 10,
    salas: [m('Cão Infernal', '🐕', 200, 45, 20, 18), m('Demônio de Cinzas', '👹', 260, 52, 24, 14), m('Carrasco Sombrio', '🪓', 320, 60, 28, 10)],
    chefe: m('Lorde do Abismo', '😈', 700, 78, 36, 16),
    xp: 1500, ouro: 1200,
    drops: [{ item: 'pocao_vida', qtd: 5, chance: 1 }, { item: 'pocao_mana', qtd: 3, chance: 0.7 }, { item: 'armadura_obsidiana', qtd: 1, chance: 0.2 }, { item: 'lamina_sombria', qtd: 1, chance: 0.2 }],
  },
}

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const min = Math.floor(t / 60)
  return min > 0 ? `${min}min ${t % 60}s` : `${t}s`
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function golpe(atq, def) {
  const esquiva = Math.min(0.4, Math.max(0.03, 0.05 + (def.agi - atq.agi) * 0.02))
  if (Math.random() < esquiva) return 0
  let dano = Math.max(1, Math.round(atq.atk - def.def * 0.5))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  if (Math.random() < 0.1) dano *= 2
  return dano
}

export function subirNiveis(j) {
  let subiu = 0
  while (j.nivel < (globalThis.__NIVEL_MAX ?? 200) && j.xp >= xpParaProximoNivel(j.nivel)) {
    j.xp -= xpParaProximoNivel(j.nivel)
    j.nivel += 1
    j.pontos += NIVEL.pontosPorNivel
    j.hpMax += NIVEL.hpPorNivel
    j.mpMax += NIVEL.mpPorNivel
    subiu += 1
  }
  if (subiu > 0) { j.hp = j.hpMax; j.mp = j.mpMax }
  return subiu
}

function golpeAtaqueJ(j, atq, mon) {
  const dano = golpe(atq, mon)
  const g = passivaAtaque(j, { dano, esquivou: dano === 0, critico: false }, mon)
  return g.dano
}

function golpeDefesaJ(j, mon, eu) {
  const dano = golpe(mon, eu)
  const g = passivaDefesa(j, { dano, esquivou: dano === 0, critico: false })
  return g.dano
}

function lutar(j, base) {
  const mon = { ...base, hp: Math.round(base.hp * DIF.hp), atk: Math.round(base.atk * DIF.atk) }
  mon.hpMax = mon.hp
  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  for (let r = 0; r < MAX_RODADAS && j.hp > 0 && mon.hp > 0; r++) {
    const ordem = eu.agi >= mon.agi ? ['eu', 'mon'] : ['mon', 'eu']
    for (const quem of ordem) {
      if (j.hp <= 0 || mon.hp <= 0) break
      if (quem === 'eu') mon.hp -= golpeAtaqueJ(j, eu, mon)
      else j.hp -= golpeDefesaJ(j, mon, eu)
    }
  }
  if (j.hp < 0) j.hp = 0
  return mon.hp <= 0 && j.hp > 0
}

function jaTem(j, chave) {
  return (j.inventario[chave] || 0) > 0 || Object.values(j.equip).includes(chave)
}

function listaDungeons(j) {
  const linhas = Object.entries(DUNGEONS).map(([n, d]) => {
    const trava = j.nivel < d.nivel ? ' 🔒' : ''
    return `*${n}.* ${d.emoji} *${d.nome}*${trava}\n   ⭐ Nível ${d.nivel}+ | 👑 Chefe: ${d.chefe.nome}\n   🎁 ${d.xp} XP | 💰 ${d.ouro} ouro`
  })
  return (
    `🏰 *DUNGEONS - ${NOME_JOGO}*\n${LINHA}\n${linhas.join('\n\n')}\n${LINHA}\n` +
    '3 salas + chefe. A vida não regenera entre as salas!\n' +
    'Entrar: *!dungeon N*\nExemplo: *!dungeon 1*\n' +
    '💡 Equipe itens e leve vida cheia (*!descansar* ou *!usar pocao_vida*).'
  )
}

async function cmdDungeonSolo({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  j.inventario ??= {}
  j.equip ??= { arma: null, armadura: null }

  if (args.length === 0) return listaDungeons(j)
  const n = args[0]
  if (!Object.hasOwn(DUNGEONS, n)) return '⚠️ Dungeon inválida. Veja a lista com *!dungeon*'
  const d = comModificador(DUNGEONS[n])

  if (j.nivel < d.nivel) return `🔒 Você precisa do nível *${d.nivel}* para entrar em *${d.nome}*.`
  const falta = (j.ultimaDungeon || 0) + ESPERA_MS - Date.now()
  if (falta > 0) return `⏳ Você está exausto! Espere *${tempo(falta)}* para entrar em outra dungeon.`
  if (j.hp < j.hpMax * 0.5) return `🩸 Sua vida está baixa (${j.hp}/${j.hpMax}). Recupere pelo menos 50% antes de entrar.\nUse *!descansar* ou *!usar pocao_vida*.`

  j.ultimaDungeon = Date.now()
  const hpInicial = j.hp
  let rel = `${d.emoji} *${d.nome.toUpperCase()}*\n${LINHA}\n`
  let venceu = true
  let salaCaiu = 0

  for (let i = 0; i < d.salas.length; i++) {
    const antes = j.hp
    const ok = lutar(j, d.salas[i])
    rel += `🚪 Sala ${i + 1}: ${d.salas[i].emoji} ${d.salas[i].nome} ${ok ? '✅' : '❌'} (-${antes - j.hp} vida)\n`
    if (!ok) { venceu = false; salaCaiu = i + 1; break }
  }
  if (venceu) {
    const antes = j.hp
    const ok = lutar(j, d.chefe)
    rel += `\n👑 *CHEFE:* ${d.chefe.emoji} ${d.chefe.nome} ${ok ? '✅' : '❌'} (-${antes - j.hp} vida)\n`
    venceu = ok
    if (!ok) salaCaiu = d.salas.length + 1
  }
  rel += `${LINHA}\n`

  if (venceu) {
    j.xp += Math.round(d.xp * multXp(j))
    j.ouro += d.ouro
    const nivelAntes = j.nivel
    const subiu = subirNiveis(j)
    rel += `🏆 *DUNGEON CONCLUÍDA!*\n✨ +${d.xp} XP | 💰 +${d.ouro} ouro\n`
    const ganhos = []
    for (const dr of d.drops) {
      if (Math.random() > dr.chance) continue
      const it = ITENS[dr.item]
      if (!it) continue
      if (it.tipo !== 'consumivel' && jaTem(j, dr.item)) continue
      j.inventario[dr.item] = (j.inventario[dr.item] || 0) + dr.qtd
      ganhos.push(`${it.emoji} ${it.nome}${dr.qtd > 1 ? ` x${dr.qtd}` : ''}`)
    }
    const raro = sortearRaridade(j, d.drops.map((x) => x.item))
    if (raro) ganhos.push(raro)
    rel += ganhos.length ? `🎁 *Drops:* ${ganhos.join(', ')}\n` : '🎁 Nenhum drop desta vez.\n'
    if (subiu > 0) {
      rel += `\n🌟 *LEVEL UP!* Nível ${nivelAntes} ➜ *${j.nivel}*\n🎯 +${subiu * NIVEL.pontosPorNivel} pontos (use *!distribuir*)\n`
    }
  } else {
    const perda = Math.floor(j.ouro * 0.1)
    j.ouro -= perda
    j.hp = Math.max(1, Math.floor(j.hpMax * 0.3))
    rel += `💀 *VOCÊ CAIU!* Foi resgatado e perdeu ${perda} ouro.\n❤️ Acordou com ${j.hp}/${j.hpMax} de vida.\n`
  }
  rel += `❤️ Vida: ${j.hp}/${j.hpMax} (entrou com ${hpInicial})\n${LINHA}\n⏳ Próxima dungeon em ${tempo(ESPERA_MS)}`
  try {
    registrarTentativa('dungeon_' + n, venceu, salaCaiu, d.salas.length)
    rel += '\n' + resumoTentativas('dungeon_' + n)
  } catch (e) { console.log('[estatisticas] erro:', e.message) }
  await salvar()
  return rel
}

export async function cmdDungeon(ctx) {
  const args = ctx.args || []
  const idx = args.findIndex((a) => ['grupo', 'time', 'duo', 'squad'].includes(String(a).toLowerCase()))
  if (idx === -1) return cmdDungeonSolo(ctx)
  const resto = args.filter((_, k) => k !== idx)
  if (!resto.length) return cmdDungeonSolo({ ...ctx, args: [] })
  const ms = membrosSeLider(ctx.id)
  if (!ms) return '⚠️ Pra ir em time você precisa ser líder de um grupo com 2+ pessoas.\nCrie com *!grupo criar* e convide com *!grupo convidar Nome*'
  const partes = []
  for (const m of ms) {
    const r = await cmdDungeonSolo({ ...ctx, id: m, args: resto })
    partes.push(`👤 *${(buscarJogador(m) || {}).nome || m}*\n${r}`)
  }
  return `👥 *DUNGEON EM GRUPO* (${ms.length})\n---------------\n` + partes.join('\n\n')
}
