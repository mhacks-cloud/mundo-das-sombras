// MDS V1 - CONTRATOS DIÁRIOS
// 3 contratos novos por dia (sempre os mesmos para o mesmo jogador no mesmo dia),
// valendo ouro, Glória e materiais. O progresso vem das caçadas (!cacar).
import {
  buscarJogador, salvar, estado, semPersonagem, fmt, semAcento, LINHA, hoje, diasEntre,
  rngSemente, msAteMeiaNoite, tempo, barra, darItem, nomeItem,
} from './v1_util.js'
import { ganharGloria } from './v1_gloria.js'

// tipo -> { nome, evento, meta(L), ouro(L), gloria, mat }
const TIPOS = {
  vitorias: {
    nome: (m) => `Vencer ${m} caçadas`,
    evento: 'vitoria',
    meta: (L) => 6 + Math.min(14, Math.floor(L / 6)),
    ouro: (L) => 150 + L * 8,
    gloria: 1,
  },
  criticos: {
    nome: (m) => `Acertar ${m} golpes críticos`,
    evento: 'critico',
    meta: (L) => 8 + Math.floor(L / 8),
    ouro: (L) => 130 + L * 7,
    gloria: 1,
  },
  ouro: {
    nome: (m) => `Ganhar ${fmt(m)} de ouro caçando`,
    evento: 'ouro',
    meta: (L) => Math.max(200, Math.round((32 * Math.pow(L, 1.5)) / 100) * 100),
    ouro: (L) => 160 + L * 8,
    gloria: 1,
  },
  xp: {
    nome: (m) => `Ganhar ${fmt(m)} de XP caçando`,
    evento: 'xp',
    meta: (L) => Math.max(300, Math.round((80 * Math.pow(L, 1.5)) / 100) * 100),
    ouro: (L) => 160 + L * 8,
    gloria: 1,
  },
  elite: {
    nome: () => 'Derrotar 1 monstro ELITE ☠️',
    evento: 'elite',
    meta: () => 1,
    ouro: (L) => 400 + L * 14,
    gloria: 2,
    nivelMin: 5,
    mat: ['essencia_elite', 1],
  },
}
const POR_DIA = 3
const BONUS_TUDO = { gloria: 1, ouroPorNivel: 20 }
const MARCO_SEQ = { cada: 7, gloria: 3 }

function gerar(j) {
  const L = Math.max(1, j.nivel || 1)
  const rnd = rngSemente(`${j.id}|${hoje()}`)
  const pool = Object.keys(TIPOS).filter((k) => !TIPOS[k].nivelMin || L >= TIPOS[k].nivelMin)
  const escolhidos = []
  while (escolhidos.length < Math.min(POR_DIA, pool.length)) {
    const k = pool[Math.floor(rnd() * pool.length)]
    if (!escolhidos.includes(k)) escolhidos.push(k)
  }
  return escolhidos.map((tipo) => {
    const t = TIPOS[tipo]
    return {
      tipo, meta: t.meta(L), prog: 0, ouro: t.ouro(L), gloria: t.gloria,
      mat: t.mat || null, coletado: false,
    }
  })
}

// garante os contratos do dia (e a sequência de dias)
export function garantirContratos(j) {
  const e = estado(j)
  const c = e.contratos
  const h = hoje()
  if (c.dia !== h) {
    // se ontem não foi completado, a sequência zera
    if (c.ultimoCompleto && diasEntre(c.ultimoCompleto, h) > 1) c.streak = 0
    c.dia = h
    c.lista = gerar(j)
    c.bonus = false
  }
  return c
}

const concluido = (x) => x.prog >= x.meta

// chamado pela caçada. ev = { vitoria, critico, ouro, xp, elite } (números)
export function progredirContratos(j, ev) {
  const c = garantirContratos(j)
  const msgs = []
  for (const x of c.lista) {
    if (concluido(x)) continue
    const campo = TIPOS[x.tipo].evento
    const n = Number(ev[campo]) || 0
    if (n <= 0) continue
    x.prog = Math.min(x.meta, x.prog + n)
    if (concluido(x)) msgs.push(`📜 Contrato cumprido: *${TIPOS[x.tipo].nome(x.meta)}*! Use *!contratos coletar*`)
  }
  return msgs
}

function linhaContrato(x, i) {
  const t = TIPOS[x.tipo]
  const estadoTxt = x.coletado ? '🎁 coletado' : concluido(x) ? '✅ pronto!' : `[${barra(x.prog, x.meta, 8)}] ${fmt(x.prog)}/${fmt(x.meta)}`
  const prem = [`💰 ${fmt(x.ouro)}`, `💠 ${x.gloria}`]
  if (x.mat) prem.push(`${x.mat[1]}x ${nomeItem(x.mat[0])}`)
  return `*${i + 1}.* ${t.nome(x.meta)}\n     ${estadoTxt}\n     🎁 ${prem.join(' • ')}`
}

export async function cmdContratos({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const e = estado(j)
  const c = garantirContratos(j)
  const sub = semAcento(args[0] || '')

  if (['coletar', 'pegar', 'resgatar', 'receber'].includes(sub)) {
    const prontos = c.lista.filter((x) => concluido(x) && !x.coletado)
    if (!prontos.length) return '⚠️ Nenhum contrato pronto para coletar. Cace mais monstros com *!cacar*!'
    let ouro = 0, gloria = 0
    const extras = []
    for (const x of prontos) {
      x.coletado = true
      ouro += x.ouro
      gloria += x.gloria
      if (x.mat && darItem(j, x.mat[0], x.mat[1])) extras.push(`${x.mat[1]}x ${nomeItem(x.mat[0])}`)
    }
    let bonusTxt = ''
    if (c.lista.every((x) => x.coletado) && !c.bonus) {
      c.bonus = true
      const bo = (j.nivel || 1) * BONUS_TUDO.ouroPorNivel
      ouro += bo
      gloria += BONUS_TUDO.gloria
      const h = hoje()
      c.streak = c.ultimoCompleto && diasEntre(c.ultimoCompleto, h) === 1 ? c.streak + 1 : (c.ultimoCompleto === h ? c.streak : 1)
      c.ultimoCompleto = h
      bonusTxt = `\n🏅 *TODOS OS CONTRATOS FEITOS!* +${fmt(bo)} ouro e +${BONUS_TUDO.gloria} 💠\n🔥 Sequência: *${c.streak} dia(s)*`
      if (c.streak % MARCO_SEQ.cada === 0) {
        gloria += MARCO_SEQ.gloria
        bonusTxt += `\n🎉 *${c.streak} DIAS SEGUIDOS!* +${MARCO_SEQ.gloria} 💠 de bônus`
      }
    }
    j.ouro += ouro
    ganharGloria(j, gloria)
    await salvar()
    return (
      `📜 *CONTRATOS COLETADOS*\n${LINHA}\n` +
      `💰 +${fmt(ouro)} ouro\n💠 +${gloria} Glória` +
      (extras.length ? `\n🎒 ${extras.join(', ')}` : '') + bonusTxt
    )
  }

  const feitos = c.lista.filter(concluido).length
  return (
    `📜 *CONTRATOS DO DIA*\n${LINHA}\n` +
    c.lista.map(linhaContrato).join('\n\n') +
    `\n${LINHA}\n✅ ${feitos}/${c.lista.length} cumpridos • 🔥 Sequência: ${c.streak} dia(s)\n` +
    `⏳ Novos contratos em ${tempo(msAteMeiaNoite())}\n` +
    'Cace com *!cacar* para avançar • *!contratos coletar* para receber\n' +
    `🏅 Cumpra os ${c.lista.length} para ganhar o bônus do dia e manter a sequência` +
    (e.contratos.bonus ? '\n🎁 Bônus de hoje já recebido!' : '')
  )
}
