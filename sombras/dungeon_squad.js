import { criarMedidor, fecharEstagio, relatorioFinal } from './relatorio_squad.js'
// !dungeonsquad N  (só o líder, squad completo: 1 tank, 1 healer, 2 dano)
import { buscarJogador, salvar } from './banco.js'
import { bonusSkill } from './skills.js'
import { passivaAtaque, passivaDefesa } from './passivas.js'
import { NIVEL } from './config.js'
import { ITENS } from './loja.js'
import { multXp } from './xpbonus.js'
import { sortearRaridade } from './raridade.js'
import { DUNGEONS, subirNiveis } from './dungeon.js'
import { squadDoJogador, composicaoSquad, papelDe, MAX_SQUAD } from './squad.js'
import { DUNGEONS_SQUAD, listaDungeonsSquad } from './dungeons_squad.js'
import { sortearPecasSquad } from './sets_squad.js'

const TODAS = { ...DUNGEONS, ...DUNGEONS_SQUAD }

const LINHA = '━━━━━━━━━━━━━━'
const ESPERA_MS = 60 * 60 * 1000
const MAX_RODADAS = 30
// Números de equilíbrio (palpites, ajuste à vontade):
const HP_MULT = 3.5       // vida dos monstros em relação à dungeon solo
const ATK_MULT = 1.3      // ataque dos monstros
const GOLPES_MONSTRO = 2  // quantos golpes o monstro dá por rodada
const CURA_PCT = 0.15     // healer cura 15% da vida máxima do aliado
const REDUCAO_TANK = 0.7  // tank recebe 70% do dano
const BONUS_SQUAD = 1.25  // +25% de XP e ouro
const TESTE = process.env.SQUAD_TESTE === '1'

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const min = Math.floor(t / 60)
  return min > 0 ? `${min}min ${t % 60}s` : `${t}s`
}

function golpe(atq, def) {
  const esquiva = Math.min(0.4, Math.max(0.03, 0.05 + (def.agi - atq.agi) * 0.02))
  if (Math.random() < esquiva) return 0
  let dano = Math.max(1, Math.round(atq.atk - def.def * 0.5))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  if (Math.random() < 0.1) dano *= 2
  return dano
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

function sortear(lista) {
  const pesos = lista.map((m) => (m.papel === 'tank' ? 3 : 1))
  let x = Math.random() * pesos.reduce((a, b) => a + b, 0)
  for (let i = 0; i < lista.length; i++) {
    x -= pesos[i]
    if (x < 0) return lista[i]
  }
  return lista[lista.length - 1]
}

function temItem(j, chave) {
  return (j.inventario[chave] || 0) > 0 || Object.values(j.equip).includes(chave)
}

function lutarSquad(equipe, base) {
  const mon = {
    ...base,
    hp: Math.round(base.hp * HP_MULT),
    atk: Math.round(base.atk * ATK_MULT),
  }
  mon.hpMax = mon.hp
  const medidor = criarMedidor(equipe)
  let rodadas = 0
  while (rodadas < MAX_RODADAS && mon.hp > 0 && equipe.some((m) => m.j.hp > 0)) {
    rodadas++
    const vivos = equipe.filter((m) => m.j.hp > 0).sort((a, b) => b.eu.agi - a.eu.agi)
    for (const m of vivos) {
      if (mon.hp <= 0) break
      if (m.j.hp <= 0) continue
      if (m.papel === 'healer') {
        const alvo = equipe
          .filter((x) => x.j.hp > 0 && x.j.hp < x.j.hpMax * 0.85)
          .sort((a, b) => a.j.hp / a.j.hpMax - b.j.hp / b.j.hpMax)[0]
        if (alvo) {
          const hpAntesCura = alvo.j.hp
          alvo.j.hp = Math.min(alvo.j.hpMax, alvo.j.hp + Math.round(alvo.j.hpMax * CURA_PCT * (m.j.classe === 'bardo' ? 1.25 : 1)))
          medidor.somar(m, 'cura',
            alvo.j.hp - hpAntesCura)
          continue
        }
      }
      const hpAntesAtaque = mon.hp
      const hpAntesPassiva = m.j.hp
      mon.hp -= golpeAtaqueJ(m.j, m.eu, mon)
      medidor.somar(m, 'dano',
        hpAntesAtaque - Math.max(0,mon.hp))
      medidor.somar(m, 'cura',
        m.j.hp - hpAntesPassiva)
    }
    if (mon.hp <= 0) break
    for (let h = 0; h < GOLPES_MONSTRO; h++) {
      const alvos = equipe.filter((m) => m.j.hp > 0)
      if (!alvos.length) break
      const alvo = sortear(alvos)
      const hpAntesDefesa = alvo.j.hp
      let dano = golpeDefesaJ(alvo.j, mon, alvo.eu)
      if (alvo.papel === 'tank') dano = Math.round(dano * REDUCAO_TANK)
      alvo.j.hp = Math.max(0, alvo.j.hp - dano)
      medidor.somar(alvo, 'recebido',
        hpAntesDefesa - alvo.j.hp)
    }
  }
  return {
    ok: mon.hp <= 0 && equipe.some((m) => m.j.hp > 0),
    rodadas, medidor,
    hpMonstro:Math.max(0,mon.hp),
    hpMaxMonstro:mon.hpMax
  }
}

function sortearDrops(j, d) {
  const ganhos = []
  for (const dr of d.drops || []) {
    if (Math.random() > dr.chance) continue
    const it = ITENS[dr.item]
    if (!it) continue
    if (it.tipo !== 'consumivel' && temItem(j, dr.item)) continue
    j.inventario[dr.item] = (j.inventario[dr.item] || 0) + dr.qtd
    ganhos.push(`${it.emoji} ${it.nome}${dr.qtd > 1 ? ` x${dr.qtd}` : ''}`)
  }
  const raro = sortearRaridade(j, (d.drops || []).map((x) => x.item))
  if (raro) ganhos.push(raro)
  return ganhos
}

export async function cmdDungeonSquad({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  const n = String((args || [])[0] ?? '').toLowerCase() || undefined
  if (n === undefined) return listaDungeonsSquad(TODAS)
  if (!Object.hasOwn(TODAS, n)) {
    return 'Use: *!dungeonsquad N*\nN é o número da dungeon (veja a lista em *!dungeon*).\nSó o líder do squad inicia.'
  }
  const d = TODAS[n]

  const meu = squadDoJogador(id)
  if (!meu) return '⚠️ Você não está em um squad. Use *!squad criar*.'
  if (meu.s.lider !== id) return '⚠️ Só o líder do squad pode iniciar a dungeon.'

  const fichas = meu.s.membros.map((m) => buscarJogador(m)).filter(Boolean)
  const c = composicaoSquad(meu.s)
  if (!TESTE) {
    if (fichas.length !== MAX_SQUAD) {
      return `⚠️ O squad precisa ter ${MAX_SQUAD} jogadores (tem ${fichas.length}). Veja com *!squad ver*.`
    }
    if (c.tank + c.healer + c.dano < 4) {
      return '⚠️ Composição inválida. Precisa de 4 jogadores no squad (qualquer classe). Veja com *!squad ver*.'
    }
  }

  const problemas = []
  for (const f of fichas) {
    f.inventario ??= {}
    f.equip ??= { arma: null, armadura: null }
    if (f.nivel < d.nivel) problemas.push(`*${f.nome}*: precisa do nível ${d.nivel}`)
    const falta = (f.ultimaDungeon || 0) + ESPERA_MS - Date.now()
    if (falta > 0) problemas.push(`*${f.nome}*: exausto (${tempo(falta)})`)
    if (f.hp < f.hpMax * 0.5) problemas.push(`*${f.nome}*: vida abaixo de 50%`)
  }
  if (problemas.length) {
    return `⚠️ O squad ainda não pode entrar:\n${problemas.join('\n')}`
  }

  const equipe = fichas.map((f) => ({
    j: f,
    papel: papelDe(f.classe),
    eu: bonusSkill(f, { atk: f.ataque, def: f.defesa, agi: f.agilidade }),
  }))
  const hpInicial = Object.fromEntries(fichas.map((f) => [f.id, f.hp]))
  for (const f of fichas) f.ultimaDungeon = Date.now()

  let rel = `${d.emoji} *${d.nome.toUpperCase()} (SQUAD)*\n${LINHA}\n`
  const etapasRelatorio = []
  let venceu = true
  const alvos = [...d.salas.map((s) => ({ ...s, chefe: false })), { ...d.chefe, chefe: true }]
  for (let i = 0; i < alvos.length; i++) {
    const mon = alvos[i]
    const r = lutarSquad(equipe, mon)
    const titulo = mon.chefe ? '👑 *CHEFE:*' : `🚪 Sala ${i + 1}:`
    rel += `${titulo} ${mon.emoji} ${mon.nome} ${r.ok ? '✅' : '❌'} (${r.rodadas} rodadas)\n`
    etapasRelatorio.push(fecharEstagio(r,mon.nome,mon.chefe))
    if (!r.ok) {
      venceu = false
      break
    }
  }
  rel += `${LINHA}\n`

  if (venceu) {
    rel += `🏆 *DUNGEON CONCLUÍDA!*\n`
    for (const m of equipe) {
      const f = m.j
      if (f.hp <= 0) f.hp = Math.max(1, Math.floor(f.hpMax * 0.3))
      const xp = Math.round(d.xp * multXp(f) * BONUS_SQUAD)
      const ouro = Math.round(d.ouro * BONUS_SQUAD)
      f.xp += xp
      f.ouro += ouro
      const nivelAntes = f.nivel
      const subiu = subirNiveis(f)
      const ganhos = sortearDrops(f, d)
      ganhos.push(...sortearPecasSquad(f, n))
      rel += `\n👤 *${f.nome}* (${m.papel})\n✨ +${xp} XP | 💰 +${ouro} ouro\n`
      rel += ganhos.length ? `🎁 ${ganhos.join(', ')}\n` : '🎁 Nenhum drop\n'
      if (subiu > 0) {
        rel += `🌟 LEVEL UP! Nível ${nivelAntes} ➜ ${f.nivel} (+${subiu * NIVEL.pontosPorNivel} pontos)\n`
      }
      rel += `❤️ Vida: ${f.hp}/${f.hpMax}\n`
    }
  } else {
    rel += `💀 *O SQUAD CAIU!*\n`
    for (const m of equipe) {
      const f = m.j
      const perda = Math.floor(f.ouro * 0.1)
      f.ouro -= perda
      f.hp = Math.max(1, Math.floor(f.hpMax * 0.3))
      rel += `👤 *${f.nome}*: perdeu ${perda} ouro | ❤️ ${f.hp}/${f.hpMax}\n`
    }
  }
  rel += `${LINHA}\n⏳ Próxima dungeon em ${tempo(ESPERA_MS)}`
  await salvar()
  if (equipe.length > 1) {
    try {
      rel += "\n" + relatorioFinal(etapasRelatorio)
    } catch(e) {
      console.log('[relatorio] erro:',e.message)
    }
  }
  return rel
}
