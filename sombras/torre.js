// TORRE INFINITA - atualização: zonas, resumo da luta, marco a cada 10 andares (andar 5, 15...), progresso até o chefe e ranking melhorado
// Comandos: !torre | !torretop
import { buscarJogador, todosJogadores, salvar } from './banco.js'
import { rolarDrops } from './dropes.js'
import { NOME_JOGO, CLASSES, NIVEL, xpParaProximoNivel } from './config.js'
import { bonusSkill } from './skills.js'
import { passivaAtaque, passivaDefesa } from './passivas.js'
import { DIF } from './dificuldade.js'

const L = '━━━━━━━━━━━━━━━━━━'

// ===== ZONAS DA TORRE (a cada 10 andares muda a zona; o chefe fica no último andar dela) =====
const ZONAS = ['Catacumbas Esquecidas', 'Cripta Sangrenta', 'Fortaleza de Ferro', 'Abismo das Almas', 'Santuário Dracônico']
const zonaDe = (andar) => ZONAS[Math.floor((andar - 1) / 10) % ZONAS.length]
const barra = (a, m, t = 10) => '█'.repeat(Math.max(0, Math.min(t, Math.round((a / m) * t)))) + '░'.repeat(t - Math.max(0, Math.min(t, Math.round((a / m) * t))))
const ESPERA = 3 * 60 * 1000
const MAX_RODADAS = 25

const COMUNS = [
  ['Sentinela de Pedra', '🗿'], ['Sombra Errante', '👤'], ['Cão Espectral', '🐕'],
  ['Cultista Sombrio', '🧙'], ['Armadura Viva', '🛡️'], ['Aranha Abissal', '🕷️'],
]
const CHEFES = [
  ['Guardião do Portal', '⛩️'], ['Rainha das Trevas', '👸'], ['Colosso de Ferro', '🤖'],
  ['Devorador de Almas', '👁️'], ['Dragão Ancestral', '🐲'],
]

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const m = Math.floor(t / 60)
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function subirNiveis(j) {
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

function golpe(a, d) {
  const esquiva = Math.min(0.4, Math.max(0.03, 0.05 + (d.agi - a.agi) * 0.02))
  if (Math.random() < esquiva) return 0
  let dano = Math.max(1, Math.round(a.atk - d.def * 0.5))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  if (Math.random() < 0.1) dano *= 2
  return dano
}

function criarMonstro(andar) {
  const chefe = andar % 10 === 0
  const [nome, emoji] = chefe
    ? CHEFES[(andar / 10 - 1) % CHEFES.length]
    : COMUNS[(andar - 1) % COMUNS.length]
  const f = 1 + andar * 0.12
  const m = chefe ? 2.2 : 1
  const hp = Math.round(60 * f * m)
  return {
    nome, emoji, chefe, hp,
    atk: Math.round((8 + andar * 1.6) * (chefe ? 1.3 : 1)),
    def: Math.round(3 + andar * 0.8),
    agi: Math.round(5 + andar * 0.5),
  }
}

function andarAtual(j) {
  return (j.torre?.andar || 0) + 1
}

export async function cmdTorre({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  j.torre ??= { andar: 0, ultimo: 0 }
  const falta = j.torre.ultimo + ESPERA - Date.now()
  if (falta > 0) return `⏳ Você está recuperando o fôlego. Espere *${tempo(falta)}* para subir.`
  if (j.hp < j.hpMax * 0.3) return `🩸 Vida baixa (${j.hp}/${j.hpMax}). Recupere pelo menos 30% com *!descansar* ou *!usar pocao_vida*.`

  const andar = andarAtual(j)
  const mon = criarMonstro(andar)
  mon.hp = Math.round(mon.hp * DIF.hp)
  mon.atk = Math.round(mon.atk * DIF.atk)
  mon.hpMax = mon.hp
  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  const hpAntes = j.hp
  j.torre.ultimo = Date.now()

  let dadoTotal = 0, recebTotal = 0, rodadas = 0
  for (let r = 0; r < MAX_RODADAS && j.hp > 0 && mon.hp > 0; r++) {
    rodadas = r + 1
    const ordem = eu.agi >= mon.agi ? ['eu', 'mon'] : ['mon', 'eu']
    for (const q of ordem) {
      if (j.hp <= 0 || mon.hp <= 0) break
      if (q === 'eu') { const d = golpeAtaqueJ(j, eu, mon); mon.hp -= d; dadoTotal += d }
      else { const d = golpeDefesaJ(j, mon, eu); j.hp -= d; recebTotal += d }
    }
  }
  if (j.hp < 0) j.hp = 0
  const venceu = mon.hp <= 0 && j.hp > 0

  let r = `🗼 *TORRE INFINITA*\n${L}\n📍 Andar *${andar}*${mon.chefe ? ' 👑 CHEFE' : ''}\n🌀 ${zonaDe(andar)}\n${mon.emoji} ${mon.nome}\n❤️ ${mon.hpMax} | ⚔️ ${mon.atk}\n${L}\n⚔️ Causou *${dadoTotal}* | 🩸 Sofreu *${recebTotal}* (${rodadas} rodadas)\n${L}\n`

  if (venceu) {
    j.torre.andar = andar
    const xp = 25 + andar * 8
    const ouro = 15 + andar * 6
    j.xp += xp
    j.ouro += ouro
    let extra = ''
    if (mon.chefe) {
      const bonus = andar * 20
      j.ouro += bonus
      j.inventario ??= {}
      j.inventario.pocao_vida = (j.inventario.pocao_vida || 0) + 2
      extra = `\n👑 *Bônus de chefe:* +${bonus} ouro e 🧪 2 Poções de Vida`
    }
    if (!mon.chefe && andar % 10 === 5) {
      const marco = andar * 8
      j.ouro += marco
      j.inventario ??= {}
      j.inventario.pocao_vida = (j.inventario.pocao_vida || 0) + 1
      extra = `\n⭐ *Marco do andar ${andar}:* +${marco} ouro e 🧪 1 Poção de Vida`
    }
    const antes = j.nivel
    const s = subirNiveis(j)
    const dropT = rolarDrops(j, mon.chefe ? '__chefe_torre' : '__torre')
    r += `✅ *ANDAR ${andar} CONCLUÍDO!*\n✨ +${xp} XP | 💰 +${ouro} ouro${extra}\n`
    if (s > 0) r += `\n🌟 *LEVEL UP!* Nível ${antes} ➜ *${j.nivel}*\n`
    r += dropT
    r += `❤️ Vida: ${j.hp}/${j.hpMax} (-${hpAntes - j.hp})\n${L}\n⬆️ Próximo: andar ${andar + 1}\n` +
      (andar % 10 === 0 ? `🌀 Nova zona: *${zonaDe(andar + 1)}*` : `👑 Chefe no andar ${(Math.floor(andar / 10) + 1) * 10}: [${barra(andar % 10, 10)}] ${andar % 10}/10`)
  } else {
    const perda = Math.floor(j.ouro * 0.05)
    j.ouro -= perda
    j.hp = Math.max(1, Math.floor(j.hpMax * 0.3))
    r += `💀 *DERROTADO!* O andar ${andar} foi forte demais.\n💰 Perdeu ${perda} ouro\n❤️ Acordou com ${j.hp}/${j.hpMax}\n🏆 Recorde: andar ${j.torre.andar}\n${L}\n💡 Melhore o equipamento, use *!skill* e tente de novo.`
  }
  r += `\n⏳ Próxima subida em ${tempo(ESPERA)}`
  await salvar()
  return r
}

export async function cmdTorreTop({ id } = {}) {
  const todos = todosJogadores()
    .filter((j) => j.torre && j.torre.andar > 0)
    .sort((a, b) => b.torre.andar - a.torre.andar || b.nivel - a.nivel || String(a.nome).localeCompare(String(b.nome)))
  if (todos.length === 0) return `🗼 Ninguém subiu a torre ainda. Seja o primeiro: *!torre*`
  const med = ['🥇', '🥈', '🥉']
  const linhas = todos.slice(0, 10).map((j, i) => {
    const c = CLASSES[j.classe]
    const marca = j.id === id ? ' ◀ você' : ''
    return `${med[i] || `*${i + 1}º*`} *${j.nome}*${marca} ${c ? c.emoji : '👤'}\n     🗼 Andar ${j.torre.andar} • ${zonaDe(j.torre.andar)}`
  })
  const pos = todos.findIndex((j) => j.id === id)
  let rodape = `👥 ${todos.length} escalador${todos.length === 1 ? '' : 'es'} na torre`
  if (pos >= 0) {
    rodape = `📍 Sua posição: *${pos + 1}º* de ${todos.length} (andar ${todos[pos].torre.andar})`
    if (pos > 0) rodape += `\n🎯 Para ultrapassar o ${pos}º, chegue ao andar ${todos[pos - 1].torre.andar + 1}`
  } else {
    rodape += `\n🎯 Você ainda não subiu. Comece com *!torre*`
  }
  return `🗼 *RANKING DA TORRE*\n${L}\n\n${linhas.join('\n\n')}\n\n${L}\n${rodape}\n${L}`
}
