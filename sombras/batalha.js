import { MONSTROS_DIM } from './v3_dim_dados.js'
import { MONSTROS_V2 } from './v2_conteudo.js'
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
import { registrarBestiario, definirCatalogo } from './bestiario.js'
import { sortearCorrompido, dropCorrompido } from './v3_corrompidos.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const CACA = { intervaloMs: 2 * 60 * 1000, descansoMs: 10 * 60 * 1000, maxRodadas: 25 }

export const MONSTROS = [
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
const ELITE_DANO = 0.07 // % da vida máx do jogador que o elite tira por golpe
const ELITE_VIDA = 5 // vida do elite = ataque do jogador x isto

// ===== BALANCEAMENTO DA CAÇADA (mexa só aqui) =====
// "razão" = quantas vezes você aguenta mais do que o monstro. 1.0 = luta empatada.
const BAL = {
  razaoMin: 2.2, // monstro comum só aparece se a razão for pelo menos isso (vitória folgada)
  razaoElite: 1.6, // elite e lendário: mais perigosos, mas nunca impossíveis
  razaoFallback: 1.5, // quando nenhum monstro serve (jogador muito fraco/ferido)
  rodadasMax: 16, // monstro que demora mais que isso pra morrer não aparece (evita empate)
  vidaMinPct: 0.25, // com menos vida que isso o jogador não caça
  perdaPct: 0.03, // derrota: perde 3% do ouro...
  perdaElitePct: 0.06, // ...ou 6% se foi elite
  perdaTetoPorNivel: 25, // ...no máximo nível x 25 de ouro (elite x2)
  protecaoNivel: 10, // até esse nível derrota não tira ouro
  seqPorVitoria: 0.02, // +2% de ouro por vitória seguida
  seqMax: 10, // até 10 vitórias seguidas (+20%)
  estreiaOuro: 2, // 1ª vez que derrota uma espécie: ouro extra = ouro do monstro x isto
  estreiaXp: 1, // ...e xp extra = xp do monstro x isto
}

export const MONSTROS_NOVOS = [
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

const CATALOGO = [...MONSTROS, ...MONSTROS_NOVOS, ...MONSTROS_EXTRA, ...MONSTROS_ALTO, ...MONSTROS_ALTO2, ...MONSTROS_V2, ...MONSTROS_DIM]
definirCatalogo(CATALOGO)

const ELITES = [
  { nome: 'Ogro Sanguinário [ELITE]',  emoji: '🩸' },
  { nome: 'Cavaleiro da Morte [ELITE]', emoji: '⚰️' },
  { nome: 'Besta das Cinzas [ELITE]',  emoji: '🔥' },
  { nome: 'Ceifeiro Errante [ELITE]',  emoji: '💀' },
  { nome: 'Sombra Faminta [ELITE]',    emoji: '🌑' },
  { nome: 'Verme Colossal [ELITE]',    emoji: '🪱' },
]

// o elite é montado em cima do status do jogador
function sortearElite(nivel, j, eu) {
  if (!j || nivel < ELITE_NIVEL_MIN || Math.random() >= ELITE_CHANCE) return null
  const b = ELITES[Math.floor(Math.random() * ELITES.length)]
  const hp = Math.round((eu.atk || 20) * ELITE_VIDA + nivel * 20)
  return {
    nome: b.nome, emoji: b.emoji, elite: true,
    hp, hpMax: hp,
    atk: Math.round((j.hpMax || 100) * ELITE_DANO + (eu.def || 0) * 0.3),
    def: Math.round((eu.atk || 20) * 0.4),
    agi: Math.round((eu.agi || 10) * 1.1),
    xp: 300 + nivel * 60,
    ouro: 200 + nivel * 40,
    minNivel: nivel,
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

// ===== PREVISÃO DE LUTA =====
const esquivaDe = (def, atk) => Math.min(0.4, Math.max(0.03, 0.05 + (def.agi - atk.agi) * 0.02))
function danoMedio(atk, def) {
  const bruto = Math.max(1, atk.atk - def.def * 0.5)
  return bruto * (1 - esquivaDe(def, atk)) * 1.1 // 1.1 = críticos
}
const rodadasParaMatar = (mon, eu) => mon.hp / danoMedio(eu, mon)
// > 1 = o jogador vence. 2 = aguenta o dobro do que o monstro aguenta.
function razao(mon, eu, hpJogador) {
  const quantoDemoraMatar = rodadasParaMatar(mon, eu)
  const quantoDemoraMorrer = hpJogador / danoMedio(mon, eu)
  return quantoDemoraMorrer / quantoDemoraMatar
}

// deixa o monstro mais fraco até a luta ficar justa. Devolve o quanto das recompensas ele "vale" ainda.
function suavizar(mon, eu, hpJogador, alvo) {
  const hp0 = mon.hp, atk0 = mon.atk
  for (let i = 0; i < 60 && (razao(mon, eu, hpJogador) < alvo || rodadasParaMatar(mon, eu) > BAL.rodadasMax); i++) {
    mon.hp = Math.max(1, Math.round(mon.hp * 0.92))
    mon.atk = Math.max(1, Math.round(mon.atk * 0.96))
  }
  mon.hpMax = mon.hp
  const fator = (mon.hp / hp0) * (mon.atk / atk0)
  return Math.min(1, Math.max(0.4, Math.sqrt(fator)))
}

function montarMonstro(base, nivel) {
  const dif = Math.min(40, Math.max(0, nivel - base.minNivel))
  const fr = Math.min(2.5, 1 + dif * 0.06) // recompensas (xp e ouro)
  const f = 1 + dif * 0.03 // força do monstro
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

function aplicarRecompensa(mon, v) {
  if (v >= 1) return
  mon.xp = Math.max(1, Math.round(mon.xp * v))
  mon.ouro = Math.max(1, Math.round(mon.ouro * v))
}

function sortearMonstro(nivel, j, eu) {
  const hpAgora = Math.max(1, j.hp)
  const cor = sortearCorrompido(nivel, j, eu)
  if (cor) { aplicarRecompensa(cor, suavizar(cor, eu, hpAgora, BAL.razaoElite)); return cor }
  const el = sortearElite(nivel, j, eu)
  if (el) { aplicarRecompensa(el, suavizar(el, eu, hpAgora, BAL.razaoElite)); return el }
  const leg = sortearLendario(nivel)
  if (leg) {
    leg.minNivel = nivel
    leg.hpMax = leg.hp
    aplicarRecompensa(leg, suavizar(leg, eu, hpAgora, BAL.razaoElite))
    return leg
  }
  // todos os monstros que o seu nível alcança, já ajustados ao seu nível
  const cand = CATALOGO.filter((m) => m.minNivel <= nivel).map((m) => montarMonstro(m, nivel))
  // só entram os que você derrota com folga com a vida que tem agora
  const ok = cand.filter((m) => razao(m, eu, hpAgora) >= BAL.razaoMin && rodadasParaMatar(m, eu) <= BAL.rodadasMax).sort((a, b) => a.minNivel - b.minNivel)
  if (!ok.length) {
    // ninguém serve (jogador fraco ou ferido): pega o mais fácil e enfraquece até ficar justo
    const m = cand.sort((a, b) => razao(b, eu, hpAgora) - razao(a, eu, hpAgora))[0]
    aplicarRecompensa(m, suavizar(m, eu, hpAgora, BAL.razaoFallback))
    return m
  }
  // entre os que servem, os 6 mais fortes; os mais fortes saem com mais frequência
  const pool = ok.slice(-6)
  let sorteio = Math.random() * ((pool.length * (pool.length + 1)) / 2)
  for (let i = 0; i < pool.length; i++) {
    sorteio -= i + 1
    if (sorteio < 0) return pool[i]
  }
  return pool[pool.length - 1]
}

function golpe(atacante, defensor) {
  const esquiva = Math.min(0.4, Math.max(0.03, 0.05 + (defensor.agi - atacante.agi) * 0.02))
  if (Math.random() < esquiva) return { dano: 0, esquivou: true, critico: false }
  let dano = Math.max(1, Math.round(atacante.atk - defensor.def * 0.5))
  dano = Math.max(1, Math.round(dano * (0.85 + Math.random() * 0.3)))
  const critico = Math.random() < chanceCritico(atacante.agi)
  if (critico) dano *= 2
  return { dano, esquivou: false, critico }
}

function subirNiveis(j) {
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

const barra = (v, max, n = 10) => {
  const c = Math.max(0, Math.min(n, Math.round((Math.max(0, v) / Math.max(1, max)) * n)))
  return '█'.repeat(c) + '░'.repeat(n - c)
}

export async function cmdCacar({ id, mdsV1Capturar }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()

  const falta = (j.ultimaCaca || 0) + CACA.intervaloMs - Date.now()
  if (falta > 0) return `⏳ Você ainda está se recuperando! Espere *${tempo(falta)}* para caçar de novo.`
  if (j.hp <= 0) return '🩸 Você está sem vida! Use *!descansar*.'
  if (j.hp < j.hpMax * BAL.vidaMinPct) {
    const d = (j.ultimoDescanso || 0) + CACA.descansoMs - Date.now()
    return `🩸 Você está muito ferido (${j.hp}/${j.hpMax})!\n` +
      (d > 0 ? `Seu descanso volta em *${tempo(d)}*. Até lá use uma poção: *!usar pocao_vida*` : 'Use *!descansar* ou uma poção (*!usar pocao_vida*) antes de caçar.')
  }

  j.ultimaCaca = Date.now()
  const eu = bonusSkill(j, { atk: j.ataque, def: j.defesa, agi: j.agilidade })
  const mon = sortearMonstro(j.nivel, j, eu)
  let dropsTxt = ''
  const hpInicio = j.hp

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

  const tag = mon.corrompido ? ' ☣️ *CORROMPIDO!*' : mon.elite ? ' ☠️ *ELITE!*' : mon.lendario ? ' 👑 *LENDÁRIO!*' : ''
  let r = `⚔️ *CAÇADA!*\n${LINHA}\n${mon.emoji} *${mon.nome}*${tag}\n` +
    `🔁 ${rodadas} rodada(s) | 💥 Causou ${causado} | 🩸 Sofreu ${sofrido}\n` +
    `${crits ? `🎯 ${crits} crítico(s)  ` : ''}${esquivas ? `💨 ${esquivas} esquiva(s)` : ''}${crits || esquivas ? '\n' : ''}${LINHA}\n`

  let xpV1 = 0, ouroV1 = 0
  if (mon.hp <= 0) {
    // sequência de vitórias: +2% de ouro por vitória seguida, até +20%
    j.sequencia = (j.sequencia || 0) + 1
    const bonusSeq = Math.min(BAL.seqMax, j.sequencia - 1) * BAL.seqPorVitoria
    const ouroSeq = Math.round(mon.ouro * bonusSeq)
    const xpGanho = Math.round(mon.xp * multXp(j))
    const est = registrarBestiario(j, mon)
    // bônus da 1ª vez, com teto pra não virar fortuna nos níveis altos
    const xpEstreia = est.novo ? Math.min(Math.round(mon.xp * BAL.estreiaXp), Math.floor(xpParaProximoNivel(j.nivel) * 0.05)) : 0
    const ouroEstreia = est.novo ? Math.min(Math.round(mon.ouro * BAL.estreiaOuro), 500 + j.nivel * 50) : 0

    xpV1 = xpGanho
    ouroV1 = mon.ouro
    j.xp += xpGanho + xpEstreia
    j.ouro += mon.ouro + ouroSeq + ouroEstreia
    const antes = j.nivel
    const subiu = subirNiveis(j)
    dropsTxt = rolarDrops(j, mon.nome) + dropCorrompido(j, mon) + vitoriaHook(j, mon) + sortearItemClasse(j, mon)
    r += `🏆 *VITÓRIA!*\n✨ +${xpGanho} XP | 💰 +${mon.ouro} ouro\n`
    if (ouroSeq > 0) r += `🔥 Sequência de ${j.sequencia} vitórias: +${ouroSeq} ouro (+${Math.round(bonusSeq * 100)}%)\n`
    else if (j.sequencia >= 2) r += `🔥 Sequência: ${j.sequencia} vitórias\n`
    if (est.novo) r += `📖 *Novo no Bestiário!* +${ouroEstreia} ouro | +${xpEstreia} XP\n`
    if (subiu > 0) {
      r += `\n🌟 *LEVEL UP!* Nível ${antes} ➜ *${j.nivel}*\n🎯 +${subiu * NIVEL.pontosPorNivel} pontos (use *!distribuir*)\n`
    }
  } else if (j.hp <= 0) {
    const seqPerdida = j.sequencia || 0
    j.sequencia = 0
    let perda = 0
    if (j.nivel > BAL.protecaoNivel) {
      const pct = mon.elite ? BAL.perdaElitePct : BAL.perdaPct
      const teto = j.nivel * BAL.perdaTetoPorNivel * (mon.elite ? 2 : 1)
      perda = Math.min(Math.floor(j.ouro * pct), teto)
    }
    j.ouro -= perda
    j.hp = Math.max(1, Math.floor(j.hpMax * 0.3))
    r += `💀 *DERROTA!* Você desmaiou...\n` +
      (perda > 0 ? `💰 Perdeu ${perda} ouro\n` : j.nivel <= BAL.protecaoNivel ? '🛡️ Proteção de iniciante: você não perdeu ouro\n' : '') +
      (seqPerdida >= 3 ? `🔥 Sequência de ${seqPerdida} vitórias perdida\n` : '') +
      `❤️ Acordou com ${j.hp}/${j.hpMax} de vida\n`
  } else {
    r += `😮‍💨 *EMPATE!* O monstro fugiu (${Math.max(0, mon.hp)}/${mon.hpMax} de vida).\n`
  }
  r += dropsTxt
  r += `❤️ [${barra(j.hp, j.hpMax)}] ${j.hp}/${j.hpMax}\n`
  if (j.hp > 0 && j.hp < j.hpMax * 0.4) r += `💡 Vida baixa! Use *!descansar* ou *!usar pocao_vida*\n`
  r += `${LINHA}\n⏳ Próxima caçada em ${tempo(CACA.intervaloMs)}`
  await salvar()
  if (typeof mdsV1Capturar === 'function') {
    mdsV1Capturar({ nome: mon.nome, emoji: mon.emoji || '', vitoria: mon.hp <= 0,
      elite: Boolean(mon.elite), lendario: Boolean(mon.lendario), xp: xpV1, ouro: ouroV1, criticos: crits })
  }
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


export function chanceCritico(agi) {
  const a = Number.isFinite(agi) ? agi : 0
  return Math.min(0.30, Math.max(0.04, 0.04 + a * 0.003))
}
