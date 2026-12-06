// MDS V1 - GLÓRIA E BÊNÇÃOS
// Glória é uma moeda permanente. Ela vem de contratos, bestiário e níveis,
// e é gasta em bênçãos que nunca se perdem. Não reseta nível nem apaga nada.
import {
  buscarJogador, salvar, estado, semPersonagem, fmt, semAcento, LINHA,
  inteiro, pagar,
} from './v1_util.js'

// stat: campo do jogador que sobe | por: quanto sobe por rank | atual: campo que recebe o mesmo valor
export const BENCAOS = {
  vigor:     { nome: 'Vigor',      emoji: '❤️', desc: '+25 Vida máxima',            max: 20, base: 2, stat: 'hpMax',     por: 25, atual: 'hp' },
  furia:     { nome: 'Fúria',      emoji: '⚔️', desc: '+2 Ataque',                  max: 20, base: 2, stat: 'ataque',    por: 2 },
  bastiao:   { nome: 'Bastião',    emoji: '🛡️', desc: '+2 Defesa',                  max: 20, base: 2, stat: 'defesa',    por: 2 },
  reflexo:   { nome: 'Reflexo',    emoji: '💨', desc: '+1 Agilidade',               max: 10, base: 3, stat: 'agilidade', por: 1 },
  mente:     { nome: 'Mente',      emoji: '🔵', desc: '+12 Mana máxima',            max: 15, base: 2, stat: 'mpMax',     por: 12, atual: 'mp' },
  sabedoria: { nome: 'Sabedoria',  emoji: '📘', desc: '+2% de XP nas caçadas',      max: 15, base: 3 },
  fortuna:   { nome: 'Fortuna',    emoji: '🍀', desc: '+2% de ouro nas caçadas',    max: 15, base: 3 },
  cofre:     { nome: 'Tesoureiro', emoji: '🏦', desc: '+5.000 de capacidade no Banco', max: 10, base: 2 },
}
const ORDEM = Object.keys(BENCAOS)

export function rankBencao(j, id) {
  const e = estado(j)
  return Object.hasOwn(e.gloria.bencaos, id) ? e.gloria.bencaos[id] : 0
}

// custo do próximo rank: sobe 1 ponto a cada 3 ranks já comprados
export const custoRank = (id, rankAtual) => BENCAOS[id].base + Math.floor(rankAtual / 3)

// 1 Glória a cada 5 níveis. Quem já está em nível alto recebe tudo de uma vez.
export function sincronizarGloria(j) {
  const g = estado(j).gloria
  const alvo = Math.floor((j.nivel || 1) / 5)
  if (alvo > g.nivelPago) {
    const ganho = alvo - g.nivelPago
    g.nivelPago = alvo
    g.pontos += ganho
    g.total += ganho
    return ganho
  }
  return 0
}

export function ganharGloria(j, n) {
  if (!(n > 0)) return 0
  const g = estado(j).gloria
  g.pontos += n
  g.total += n
  return n
}

function aplicar(j, id, vezes) {
  const b = BENCAOS[id]
  if (!b.stat) return
  const ganho = b.por * vezes
  j[b.stat] = (Number(j[b.stat]) || 0) + ganho
  if (b.atual) j[b.atual] = Math.min(j[b.stat], (Number(j[b.atual]) || 0) + ganho)
}

function desfazer(j, id, vezes) {
  const b = BENCAOS[id]
  if (!b.stat) return
  const perda = b.por * vezes
  j[b.stat] = Math.max(1, (Number(j[b.stat]) || 0) - perda)
  if (b.atual) j[b.atual] = Math.min(j[b.atual] || 0, j[b.stat])
}

function achar(entrada) {
  const e = semAcento(entrada)
  if (/^\d{1,2}$/.test(e)) return ORDEM[Number(e) - 1] || null
  return ORDEM.find((k) => k === e || semAcento(BENCAOS[k].nome) === e) || null
}

function painel(j) {
  const g = estado(j).gloria
  const linhas = ORDEM.map((id, i) => {
    const b = BENCAOS[id]
    const r = rankBencao(j, id)
    const prox = r >= b.max ? '✅ MÁXIMO' : `próximo: *${custoRank(id, r)}* ✨`
    return `*${i + 1}.* ${b.emoji} *${b.nome}* ${r}/${b.max}\n     ${b.desc} | ${prox}`
  })
  return (
    `✨ *GLÓRIA E BÊNÇÃOS*\n${LINHA}\n` +
    `💠 Glória disponível: *${fmt(g.pontos)}*\n` +
    `📈 Total conquistado: ${fmt(g.total)}\n${LINHA}\n` +
    linhas.join('\n') +
    `\n${LINHA}\n` +
    'Comprar: *!gloria N [vezes]*  (ex: !gloria 2 3)\n' +
    'Glória vem de *!contratos*, do *!marcos* e de cada 5 níveis.\n' +
    'Trocar de ideia: *!gloria resetar*'
  )
}

export async function cmdGloria({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const e = estado(j)
  const novos = sincronizarGloria(j)
  if (novos > 0) await salvar()
  const g = e.gloria
  const sub = semAcento(args[0] || '')

  if (!sub) return painel(j)

  if (sub === 'resetar' || sub === 'reset') {
    const gasto = ORDEM.reduce((s, k) => {
      let t = 0
      for (let r = 0; r < rankBencao(j, k); r++) t += custoRank(k, r)
      return s + t
    }, 0)
    if (gasto === 0) return '⚠️ Você ainda não comprou nenhuma bênção.'
    const taxa = 2000 + (j.nivel || 1) * 100
    if (semAcento(args[1] || '') !== 'confirmar') {
      return (
        `♻️ *RESETAR BÊNÇÃOS*\n${LINHA}\n` +
        `Você recebe de volta *${fmt(gasto)}* de Glória e os bônus são removidos.\n` +
        `Custo: 💰 ${fmt(taxa)} ouro\n${LINHA}\n` +
        'Para confirmar: *!gloria resetar confirmar*'
      )
    }
    if (!pagar(j, taxa)) return `⚠️ Você precisa de ${fmt(taxa)} de ouro para resetar.`
    for (const k of ORDEM) {
      const r = rankBencao(j, k)
      if (r > 0) desfazer(j, k, r)
    }
    g.bencaos = {}
    g.pontos += gasto
    await salvar()
    return `♻️ *BÊNÇÃOS RESETADAS*\n${LINHA}\n💠 +${fmt(gasto)} de Glória devolvida\nAgora escolha de novo com *!gloria*`
  }

  const k = achar(sub)
  if (!k) return `⚠️ Bênção não encontrada.\n\n${painel(j)}`
  const b = BENCAOS[k]
  let vezes = 1
  if (args[1] !== undefined) {
    vezes = semAcento(args[1]) === 'max' ? b.max : inteiro(args[1], 1, 50)
    if (!vezes) return '⚠️ Quantidade inválida. Exemplo: *!gloria 2 3*'
  }
  let comprou = 0
  let gasto = 0
  while (comprou < vezes) {
    const r = rankBencao(j, k)
    if (r >= b.max) break
    const c = custoRank(k, r)
    if (g.pontos < c) break
    g.pontos -= c
    gasto += c
    g.bencaos[k] = r + 1
    aplicar(j, k, 1)
    comprou += 1
  }
  if (comprou === 0) {
    const r = rankBencao(j, k)
    if (r >= b.max) return `✅ *${b.nome}* já está no máximo (${b.max}).`
    return `⚠️ Glória insuficiente. *${b.nome}* custa ${custoRank(k, r)} ✨ e você tem ${fmt(g.pontos)}.`
  }
  await salvar()
  return (
    `✨ *BÊNÇÃO RECEBIDA!*\n${LINHA}\n` +
    `${b.emoji} *${b.nome}* ➜ ${rankBencao(j, k)}/${b.max}\n` +
    `${b.desc} (x${comprou})\n` +
    `💠 Gastou ${fmt(gasto)} | Restam ${fmt(g.pontos)}`
  )
}

// usado por outros módulos (caçada)
export const bonusXpPct = (j) => rankBencao(j, 'sabedoria') * 0.02
export const bonusOuroPct = (j) => rankBencao(j, 'fortuna') * 0.02
export const capacidadeExtraBanco = (j) => rankBencao(j, 'cofre') * 5000
