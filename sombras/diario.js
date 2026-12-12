// MUNDO DAS SOMBRAS - RECOMPENSA DIARIA E MISSOES
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO, NIVEL, xpParaProximoNivel } from './config.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'
const FUSO = 'America/Sao_Paulo'

const MISSOES = [
  { chave: 'treinar', nome: 'Treinar 1 vez',      campo: 'ultimoTreino',  xp: 30,  ouro: 40 },
  { chave: 'cacar',   nome: 'Caçar 1 monstro',    campo: 'ultimaCaca',    xp: 40,  ouro: 60 },
  { chave: 'dungeon', nome: 'Entrar em 1 dungeon', campo: 'ultimaDungeon', xp: 100, ouro: 150 },
]
const BONUS_TUDO = { ouro: 200, pocao: 1 }

const dia = (ms) => new Date(ms).toLocaleDateString('sv-SE', { timeZone: FUSO })

function tempo(ms) {
  const t = Math.ceil(ms / 1000)
  const h = Math.floor(t / 3600)
  const min = Math.floor((t % 3600) / 60)
  return h > 0 ? `${h}h ${min}min` : `${min}min`
}

function ateMeiaNoite() {
  const [h, mi, s] = new Date().toLocaleTimeString('sv-SE', { timeZone: FUSO }).split(':').map(Number)
  return (24 * 3600 - (h * 3600 + mi * 60 + s)) * 1000
}

function semPersonagem() {
  return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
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

function textoLevelUp(j, antes, subiu) {
  if (subiu <= 0) return ''
  return `\n🌟 *LEVEL UP!* Nível ${antes} ➜ *${j.nivel}*\n🎯 +${subiu * NIVEL.pontosPorNivel} pontos (use *!distribuir*)\n`
}

export async function cmdDaily({ id }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  j.inventario ??= {}
  const hoje = dia(Date.now())
  const d = j.daily || { ultimo: '', seq: 0 }

  if (d.ultimo === hoje) {
    return (
      `🎁 *RECOMPENSA DIÁRIA*\n${LINHA}\n` +
      `✅ Você já coletou hoje!\n🔥 Sequência: *${d.seq} dia(s)*\n` +
      `⏳ Volte em ${tempo(ateMeiaNoite())}`
    )
  }

  const ontem = dia(Date.now() - 24 * 3600 * 1000)
  const seq = d.ultimo === ontem ? d.seq + 1 : 1
  const ouro = 150 + Math.min(seq, 7) * 75
  const xp = 40 + j.nivel * 10
  const marco = seq % 7 === 0

  j.ouro += ouro
  j.xp += xp
  let extra = ''
  if (marco) {
    j.ouro += 500
    j.inventario.pocao_vida = (j.inventario.pocao_vida || 0) + 3
    extra = `\n🎉 *BÔNUS DE 7 DIAS!* +500 ouro e 🧪 3 Poções de Vida\n`
  }
  j.daily = { ultimo: hoje, seq }
  const antes = j.nivel
  const subiu = subirNiveis(j)
  await salvar()

  return (
    `🎁 *RECOMPENSA DIÁRIA*\n${LINHA}\n` +
    `💰 +${ouro} ouro | ✨ +${xp} XP\n` +
    `🔥 Sequência: *${seq} dia(s)*${extra}` +
    textoLevelUp(j, antes, subiu) +
    `${LINHA}\nVolte amanhã para manter a sequência!\nVeja também: *!missoes*`
  )
}

export async function cmdMissoes({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  j.inventario ??= {}
  const hoje = dia(Date.now())
  if (!j.missoes || j.missoes.dia !== hoje) j.missoes = { dia: hoje, coletadas: [], bonus: false }
  if (!Array.isArray(j.missoes.coletadas)) j.missoes.coletadas = []
  const m = j.missoes

  const feita = (x) => (j[x.campo] || 0) > 0 && dia(j[x.campo]) === hoje

  if ((args[0] || '').toLowerCase() === 'coletar') {
    const prontas = MISSOES.filter((x) => feita(x) && !(m.coletadas || []).includes(x.chave))
    if (prontas.length === 0) return '⚠️ Nenhuma missão pronta para coletar. Veja o progresso em *!missoes*'
    let ouro = 0, xp = 0
    for (const x of prontas) { ouro += x.ouro; xp += x.xp; m.coletadas.push(x.chave) }
    let extra = ''
    if (!m.bonus && m.coletadas.length === MISSOES.length) {
      m.bonus = true
      ouro += BONUS_TUDO.ouro
      j.inventario.pocao_mana = (j.inventario.pocao_mana || 0) + BONUS_TUDO.pocao
      extra = `\n🏅 *TODAS CONCLUÍDAS!* +${BONUS_TUDO.ouro} ouro e 💧 1 Poção de Mana\n`
    }
    j.ouro += ouro
    j.xp += xp
    const antes = j.nivel
    const subiu = subirNiveis(j)
    await salvar()
    return (
      `📜 *MISSÕES COLETADAS!*\n${LINHA}\n` +
      `${prontas.map((x) => `✅ ${x.nome}`).join('\n')}\n${LINHA}\n` +
      `💰 +${ouro} ouro | ✨ +${xp} XP${extra}` +
      textoLevelUp(j, antes, subiu)
    )
  }

  const linhas = MISSOES.map((x) => {
    const st = (m.coletadas || []).includes(x.chave) ? '🏁 coletada' : feita(x) ? '✅ pronta!' : '⬜ pendente'
    return `${st} *${x.nome}*\n   💰 ${x.ouro} | ✨ ${x.xp} XP`
  })
  await salvar()
  return (
    `📜 *MISSÕES DO DIA*\n${LINHA}\n${linhas.join('\n')}\n${LINHA}\n` +
    `🏅 Bônus por todas: 💰 ${BONUS_TUDO.ouro} + 💧 poção de mana\n` +
    'Coletar: *!missoes coletar*\n' +
    `⏳ Renovam em ${tempo(ateMeiaNoite())}`
  )
}
