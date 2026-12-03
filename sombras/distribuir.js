// MUNDO DAS SOMBRAS - DISTRIBUIR PONTOS DE ATRIBUTO
import { buscarJogador, salvar } from './banco.js'
import { NOME_JOGO } from './config.js'

const LINHA = '━━━━━━━━━━━━━━━━━━'

// "ganho" = quanto o atributo sobe por cada 1 ponto gasto
const ATRIBUTOS = {
  vida:      { rotulo: 'Vida máxima', emoji: '❤️', campo: 'hpMax', atual: 'hp', ganho: 5 },
  mana:      { rotulo: 'Mana máxima', emoji: '🔵', campo: 'mpMax', atual: 'mp', ganho: 3 },
  ataque:    { rotulo: 'Ataque',      emoji: '⚔️', campo: 'ataque',    ganho: 1 },
  defesa:    { rotulo: 'Defesa',      emoji: '🛡️', campo: 'defesa',    ganho: 1 },
  agilidade: { rotulo: 'Agilidade',   emoji: '💨', campo: 'agilidade', ganho: 1 },
}
const APELIDOS = { hp: 'vida', mp: 'mana', atk: 'ataque', def: 'defesa', agi: 'agilidade' }

ATRIBUTOS.inteligencia = { rotulo: 'Inteligência', emoji: '🧠', campo: 'inteligencia', ganho: 1 }
APELIDOS.int = 'inteligencia'

function ajuda(j) {
  const linhas = Object.entries(ATRIBUTOS).map(
    ([nome, a]) => `• *${nome}* ${a.emoji} +${a.ganho} por ponto`
  )
  return (
    `🎯 *DISTRIBUIR PONTOS*\n${LINHA}\n` +
    `Pontos disponíveis: *${j.pontos}*\n\n` +
    `${linhas.join('\n')}\n\n${LINHA}\n` +
    'Como usar:\n*!distribuir ataque 2*\n*!distribuir vida tudo*'
  )
}

export async function cmdDistribuir({ id, args }) {
  const j = buscarJogador(id)
  if (!j) {
    return (
      `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\n` +
      'Crie o seu com: *!criar SeuNome*'
    )
  }
  if (args.length === 0) return ajuda(j)

  const nome = APELIDOS[args[0]] || args[0]
  if (!Object.hasOwn(ATRIBUTOS, nome)) {
    return '⚠️ Atributo inválido. Use: vida, mana, ataque, defesa ou agilidade.\nExemplo: *!distribuir ataque 2*'
  }
  const attr = ATRIBUTOS[nome]
  if (nome === 'inteligencia') {
    if (j.classe !== 'mago' && j.classe !== 'necromante') return '⚠️ Só Mago e Necromante usam Inteligência. A sua classe usa ataque.'
    j.inteligencia ??= 0
  }

  if (j.pontos <= 0) {
    return '⚠️ Você não tem pontos para distribuir. Suba de nível com *!treinar*.'
  }

  let qtd
  if (args[1] === undefined) qtd = 1
  else if (args[1] === 'tudo') qtd = j.pontos
  else if (/^\d{1,6}$/.test(args[1])) qtd = Number(args[1])
  else return '⚠️ Quantidade inválida. Use um número ou "tudo".\nExemplo: *!distribuir ataque 2*'

  if (qtd < 1) return '⚠️ A quantidade precisa ser pelo menos 1.'
  if (qtd > j.pontos) return `⚠️ Você só tem *${j.pontos}* ponto(s) disponível(is).`

  j.pontos -= qtd
  j[attr.campo] += qtd * attr.ganho
  j.gastos ??= {}
  j.gastos[nome] = (j.gastos[nome] || 0) + qtd
  if (attr.atual) j[attr.atual] += qtd * attr.ganho // a vida/mana atual sobe junto
  await salvar()

  return (
    `✅ *PONTOS DISTRIBUÍDOS!*\n${LINHA}\n` +
    `${attr.emoji} ${attr.rotulo}: *${j[attr.campo]}* (+${qtd * attr.ganho})\n` +
    `🎯 Pontos restantes: *${j.pontos}*`
  )
}
