import { multXp } from './xpbonus.js'
// MUNDO DAS SOMBRAS - CACAR MONSTROS E DESCANSAR
import { buscarJogador, salvar } from './banco.js'
import { MONSTROS_EXTRA, sortearLendario } from './monstrosextra.js'
import { MONSTROS_ALTO } from './monstros_alto.js'
import { MONSTROS_ALTO2 } from './monstros_alto2.js'
import { sortearItemClasse } from './itens_classe.js'
import { rolarDrops } from './dropes.js'
import { vitoriaHook } from './mundo.js'
import { bonusSkill } from './skills.js'
import { passivaAtaque, passivaDefesa } from './passivas.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const CACA = { intervaloMs: 2 * 60 * 1000, descansoMs: 10 * 60 * 1000, maxRodadas: 20 }

const MONSTROS = [
  { nome: 'Slime Sombrio',       emoji: '🟣', minNivel: 1,  hp: 30,  atk: 8,  def: 2,  agi: 4,  xp: 20,  ouro: 8 },
  { nome: 'Lobo das Trevas',     emoji: '🐺', minNivel: 1,  hp: 45,  atk: 11, def: 4,  agi: 9,  xp: 30,  ouro: 12 },
  { nome: 'Esqueleto Guerreiro', emoji: '💀', minNivel: 3,  hp: 70,  atk: 16, def: 8,  agi: 6,  xp: 50,  ouro: 20 },
  { nome: 'Espectro',            emoji: '👻', minNivel: 5,  hp: 90,  atk: 22, def: 10, agi: 12, xp: 75,  ouro: 30 },
  { nome: 'Golem de Obsidiana',  emoji: '🗿', minNivel: 8,  hp: 160, atk: 28, def: 20, agi: 4,  xp: 120, ouro: 50 },
  { nome: 'Demônio Menor',       emoji: '👹', minNivel: 12, hp: 220, atk: 40, def: 25, agi: 15, xp: 200, ouro: 90 },
]

// ===== AJUSTES DOS ELITES =====
const ELITE_CHANCE = 0.05
const ELITE_NIVEL_MIN = 5
const ELITE_DANO = 0.13
const ELITE_VIDA = 6

const MONSTROS_NOVOS = [
  { nome: 'Goblin Ladrão',        emoji: '👺', minNivel: 2,  hp: 50,   atk: 13,  def: 5,  agi: 14, xp: 30,   ouro: 15 },
  { nome: 'Aranha Venenosa',      emoji: '🕷️', minNivel: 4,  hp: 80,   atk: 19,  def: 8,  agi: 16, xp: 50,   ouro: 22 },
  { nome: 'Morcego Sanguinário',  emoji: '🦇', minNivel: 6,  hp: 100,  atk: 24,  def: 10, agi: 20, xp: 70,   ouro: 28 },
  { nome: 'Zumbi Podre',          emoji: '🧟', minNivel: 7,  hp: 150,  atk: 26,  def: 14, agi: 5,  xp: 90,   ouro: 35 },
  { nome: 'Orc Saqueador',        emoji: '🐗', minNivel: 9,  hp: 200,  atk: 34,  def: 18, agi: 8,  xp: 130,  ouro: 55 },
  { nome: 'Harpia das Ruínas',    emoji: '🦅', minNivel: 10, hp: 180,  atk: 36,  def: 15, agi: 24, xp: 150,  ouro: 60 },
  { nome: 'Minotauro Cego',       emoji: '🐂', minNivel: 11, hp: 260,  atk: 42,  def: 22, agi: 8,  xp: 180,  ouro: 75 },
  { nome: 'Bruxa do Pântano',     emoji: '🧙', minNivel: 13, hp: 240,  atk: 48,  def: 20, agi: 18, xp: 230,  ouro: 100 },
  { nome: 'Cavaleiro Sem Cabeça', emoji: '🎃', minNivel: 15, hp: 380,  atk: 58,  def: 32, agi: 16, xp: 350,  ouro: 150 },
  { nome: 'Ogro Esmagador',       emoji: '🧌', minNivel: 16, hp: 500,  atk: 70,  def: 38, agi: 6,  xp: 450,  ouro: 200 },
  { nome: 'Lich Menor',           emoji: '☠️', minNivel: 20, hp: 600,  atk: 82,  def: 45, agi: 18, xp: 650,  ouro: 300 },
  { nome: 'Quimera',              emoji: '🦁', minNivel: 22, hp: 800,  atk: 95,  def: 50, agi: 22, xp: 900,  ouro: 420 },
  { nome: 'Titã de Gelo',         emoji: '🧊', minNivel: 26, hp: 1200, atk: 115, def: 65, agi: 12, xp: 1400, ouro: 650 },
]

const ELITES = [
  { nome: 'Ogro Sanguinário [ELITE]',  emoji: '🩸' },
  { nome: 'Cavaleiro da Morte [ELITE]', emoji: '⚰️' },
  { nome: 'Besta das Cinzas [ELITE]',  emoji: '🔥' },
  { nome: 'Ceifeiro Errante [ELITE]',  emoji: '💀' },
  { nome: 'Sombra Faminta [ELITE]',    emoji: '🌑' },
  { nome: 'Verme Colossal [ELITE]',    emoji: '🪱' },
]

// o elite é montado em cima do status do jogador
function sortearElite(nivel, j) {
  if (!j || nivel < ELITE_NIVEL_MIN || Math.random() >= ELITE_CHANCE) return null
  const b = ELITES[Math.floor(Math.random() * ELITES.length)]
  const hp = Math.round((j.ataque || 20) * ELITE_VIDA + nivel * 20)
  return {
    nome: b.nome, emoji: b.emoji, elite: true,
    hp, hpMax: hp,
    atk: Math.round((j.hpMax || 100) * ELITE_DANO + (j.defesa || 0) * 0.3),
    def: Math.round((j.ataque || 20) * 0.4),
    agi: Math.round((j.agilidade || 10) * 1.1),
    xp: 300 + nivel * 60,
    ouro: 200 + nivel * 40,
  }
}

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1))

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const m = Math.floor(t / 60)
  return m > 0 ? `${m}min ${t % 60}s` : `${t}s`
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
}

function sortearMonstro(nivel, j) {
  const el = sortearElite(nivel, j)
  if (el) return el
  const leg = sortearLendario(nivel)
  if (leg) return leg
  const lista = [...MONSTROS, ...MONSTROS_NOVOS, ...MONSTROS_EXTRA, ...MONSTROS_ALTO, ...MONSTROS_ALTO2].filter((m) => m.minNivel <= nivel).sort((a, b) => a.minNivel - b.minNivel).slice(-9)
  // prefere monstros perto do seu nível; os mais fortes saem com mais frequência
  const perto = lista.filter((m) => m.minNivel >= nivel * 0.6)
  const pool = perto.length ? perto : lista.slice(-3)
  let sorteio = Math.random() * ((pool.length * (pool.length + 1)) / 2)
  let base = pool[pool.length - 1]
  for (let i = 0; i < pool.length; i++) {
    sorteio -= i + 1
    if (sorteio < 0) { base = pool[i]; break }
  }
  const fr = 1 + Math.max(0, nivel - base.minNivel) * 0.08 // recompensas (xp e ouro)
  const f = 1 + Math.max(0, nivel - base.minNivel) * 0.05 // forca do monstro (era 0.08)
  const hp = Math.round(base.hp * f)
  return {
    nome: base.nome, emoji: base.emoji,
    hp, hpMax: hp,
    atk: Math.round(base.atk * f),
    def: Math.round(base.def * f),
    agi: Math.round(base.agi * f),
    xp: Math.round(base.xp * fr),
    ouro: Math.round(base.ouro * fr),
    minNivel: base.minNivel,
  }
}

function golpe(atacante, defensor) {
  const esquiva = Math.min(0.4, Math.max(0.03, 0.05 + (defensor.agi - atacante.agi) * 0.02))
  if (Math.random() < esquiva) return { dano: 0, esquivou: true, critico: false }
  let dano = Math.max(1, Math.round(atacante.atk - defensor.def * 0.5))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  const critico = Math.random() < 0.1
  if (critico) dano *= 2
  return { dano, esquivou: false, critico }
}

function subirNiveis(j) {
  let subiu = 0
  while (j.xp >= xpParaProximoNivel(j.nivel)) {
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

export async function cmdCacar({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()

  const falta = (j.ultimaCaca || 0) + CACA.intervaloMs - Date.now()
  if (falta > 0) return `⏳ Você ainda está se recuperando! Espere *${tempo(falta)}* para caçar de novo.`
  if (j.hp <= 0) return '🩸 Você está sem vida! Use *!descansar*.'

  j.ultimaCaca = Date.now()
  const mon = sortearMonstro(j.nivel, j)
  let dropsTxt = ''
  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })

  let rodadas = 0, causado = 0, sofrido = 0, crits = 0, esquivas = 0
  while (j.hp > 0 && mon.hp > 0 && rodadas < CACA.maxRodadas) {
    rodadas += 1
    const euPrimeiro = eu.agi >= mon.agi
    const ordem = euPrimeiro ? ['eu', 'mon'] : ['mon', 'eu']
    for (const quem of ordem) {
      if (j.hp <= 0 || mon.hp <= 0) break
      if (quem === 'eu') {
        const g = passivaAtaque(j, golpe(eu, mon), mon)
        mon.hp -= g.dano; causado += g.dano
        if (g.critico) crits += 1
      } else {
        const g = passivaDefesa(j, golpe(mon, eu))
        j.hp -= g.dano; sofrido += g.dano
        if (g.esquivou) esquivas += 1
      }
    }
  }
  if (j.hp < 0) j.hp = 0

  let r = `⚔️ *CAÇADA!*\n${LINHA}\n${mon.emoji} Você enfrentou *${mon.nome}*${mon.elite ? " ☠️ *ELITE!*" : ""}\n` +
    `🔁 ${rodadas} rodada(s) | 💥 Causou ${causado} | 🩸 Sofreu ${sofrido}\n` +
    `${crits ? `🎯 ${crits} crítico(s)! ` : ''}${esquivas ? `💨 ${esquivas} esquiva(s)` : ''}\n${LINHA}\n`

  if (mon.hp <= 0) {
    j.xp += Math.round(mon.xp * multXp(j))
    j.ouro += mon.ouro
    const antes = j.nivel
    const subiu = subirNiveis(j)
    dropsTxt = rolarDrops(j, mon.nome) + vitoriaHook(j, mon) + sortearItemClasse(j, mon)
    r += `🏆 *VITÓRIA!*\n✨ +${mon.xp} XP | 💰 +${mon.ouro} ouro\n`
    if (subiu > 0) {
      r += `\n🌟 *LEVEL UP!* Nível ${antes} ➜ *${j.nivel}*\n🎯 +${subiu * NIVEL.pontosPorNivel} pontos (use *!distribuir*)\n`
    }
  } else if (j.hp <= 0) {
    const perda = Math.floor(j.ouro * (mon.elite ? 0.2 : 0.1))
    j.ouro -= perda
    j.hp = Math.max(1, Math.floor(j.hpMax * 0.3))
    r += `💀 *DERROTA!* Você desmaiou...\n💰 Perdeu ${perda} ouro\n❤️ Acordou com ${j.hp}/${j.hpMax} de vida\n`
  } else {
    r += `😮‍💨 *EMPATE!* O monstro fugiu (${mon.hp}/${mon.hpMax} de vida).\n`
  }
  r += dropsTxt
  r += `❤️ Vida: ${j.hp}/${j.hpMax}\n${LINHA}\n⏳ Próxima caçada em ${tempo(CACA.intervaloMs)}`
  await salvar()
  return r
}

export async function cmdDescansar({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const falta = (j.ultimoDescanso || 0) + CACA.descansoMs - Date.now()
  if (falta > 0) return `⏳ Você já descansou há pouco. Aguarde *${tempo(falta)}*.`
  if (j.hp >= j.hpMax && j.mp >= j.mpMax) return '✅ Você já está com vida e mana cheias!'
  j.hp = j.hpMax
  j.mp = j.mpMax
  j.ultimoDescanso = Date.now()
  await salvar()
  return `🏕️ *DESCANSO*\n${LINHA}\n💖 Vida e mana totalmente recuperadas!\n❤️ ${j.hp}/${j.hpMax} | 🔵 ${j.mp}/${j.mpMax}\n⏳ Próximo descanso em ${tempo(CACA.descansoMs)}`
}
