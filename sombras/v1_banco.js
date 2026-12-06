// MDS V1 - BANCO DE VALDORIA E TRANSFERÊNCIAS
// O ouro guardado no banco rende juros e fica a salvo quando você desmaia
// (a derrota só tira ouro que está na mão).
import {
  buscarJogador, salvar, estado, semPersonagem, fmt, semAcento, LINHA, hoje, diasEntre,
  parseValor, acharPorNome, registrar,
} from './v1_util.js'
import { capacidadeExtraBanco } from './v1_gloria.js'

const JUROS_DIA = 0.01 // 1% ao dia
const MAX_DIAS_JUROS = 7 // juros acumulam no máximo 7 dias parado
const TAXA_PAGAR = 0.05
const PAGAR_MIN = 10
const PAGAR_MAX = 100_000
const PAGAR_LIMITE_DIA = 200_000
const PAGAR_NIVEL_MIN = 5

export const capacidade = (j) => 3000 + (j.nivel || 1) * 750 + capacidadeExtraBanco(j)

// credita os juros dos dias que passaram. Retorna quanto rendeu agora.
export function renderJuros(j) {
  const b = estado(j).banco
  const h = hoje()
  if (!b.ultimo) { b.ultimo = h; return 0 }
  const dias = Math.min(MAX_DIAS_JUROS, Math.max(0, diasEntre(b.ultimo, h)))
  if (diasEntre(b.ultimo, h) <= 0) return 0
  b.ultimo = h
  if (b.saldo <= 0 || dias <= 0) return 0
  const ganho = Math.floor(b.saldo * (Math.pow(1 + JUROS_DIA, dias) - 1))
  b.saldo += ganho
  b.juros += ganho
  return ganho
}

function painel(j, rendeu = 0) {
  const b = estado(j).banco
  const cap = capacidade(j)
  return (
    `🏦 *BANCO DE VALDORIA*\n${LINHA}\n` +
    `💳 Saldo: *${fmt(b.saldo)}* / ${fmt(cap)}\n` +
    `📈 Juros: ${JUROS_DIA * 100}% ao dia (≈ ${fmt(b.saldo * JUROS_DIA)}/dia)\n` +
    `💰 Na mão: ${fmt(j.ouro)}\n` +
    `🧾 Juros recebidos até hoje: ${fmt(b.juros)}\n` +
    (rendeu > 0 ? `✨ Seus juros de hoje: +${fmt(rendeu)}\n` : '') +
    `${LINHA}\n` +
    '• *!banco depositar N* (ou *tudo*)\n' +
    '• *!banco sacar N* (ou *tudo*)\n' +
    '🛡️ Ouro no banco não é perdido ao desmaiar.\n' +
    '💸 Enviar ouro a alguém: *!pagar Nome valor*'
  )
}

export async function cmdBanco({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const b = estado(j).banco
  const rendeu = renderJuros(j)
  const sub = semAcento(args[0] || '')

  if (!sub || sub === 'saldo' || sub === 'extrato') {
    if (rendeu > 0) await salvar()
    return painel(j, rendeu)
  }

  if (['depositar', 'dep', 'guardar', 'd'].includes(sub)) {
    const v = parseValor(args[1], j.ouro)
    if (!v) return '⚠️ Use: *!banco depositar 500* ou *!banco depositar tudo*'
    if (v > j.ouro) return `⚠️ Você só tem ${fmt(j.ouro)} de ouro na mão.`
    const livre = capacidade(j) - b.saldo
    if (livre <= 0) return `⚠️ Seu cofre está cheio (${fmt(capacidade(j))}). Suba de nível ou compre *Tesoureiro* em *!gloria*.`
    const dep = Math.min(v, livre)
    j.ouro -= dep
    b.saldo += dep
    await salvar()
    return (
      `🏦 *DEPÓSITO FEITO*\n${LINHA}\n` +
      `💰 Guardou: ${fmt(dep)}${dep < v ? ' (limite do cofre)' : ''}\n` +
      `💳 Saldo: ${fmt(b.saldo)} / ${fmt(capacidade(j))}\n` +
      `👛 Na mão: ${fmt(j.ouro)}`
    )
  }

  if (['sacar', 'saque', 'retirar', 's'].includes(sub)) {
    const v = parseValor(args[1], b.saldo)
    if (!v) return '⚠️ Use: *!banco sacar 500* ou *!banco sacar tudo*'
    if (v > b.saldo) return `⚠️ Seu saldo é só ${fmt(b.saldo)}.`
    b.saldo -= v
    j.ouro += v
    await salvar()
    return (
      `🏦 *SAQUE FEITO*\n${LINHA}\n` +
      `💰 Sacou: ${fmt(v)}\n` +
      `💳 Saldo: ${fmt(b.saldo)}\n` +
      `👛 Na mão: ${fmt(j.ouro)}`
    )
  }

  return painel(j, rendeu)
}

export async function cmdPagar({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return semPersonagem()
  const uso =
    `💸 *ENVIAR OURO*\n${LINHA}\n` +
    'Use: *!pagar Nome valor*\nExemplo: *!pagar Kael 500*\n' +
    `Taxa de ${TAXA_PAGAR * 100}% descontada do valor enviado (mínimo 1 ouro) • mínimo ${PAGAR_MIN} • máximo ${fmt(PAGAR_MAX)} por envio\n` +
    `Limite de ${fmt(PAGAR_LIMITE_DIA)} por dia • precisa do nível ${PAGAR_NIVEL_MIN}`
  if (args.length < 2) return uso
  const valor = parseValor(args[args.length - 1], j.ouro)
  const nome = args.slice(0, -1).join(' ')
  if (!valor) return uso
  if ((j.nivel || 1) < PAGAR_NIVEL_MIN) return `⚠️ Você precisa do nível ${PAGAR_NIVEL_MIN} para enviar ouro.`
  if (valor < PAGAR_MIN) return `⚠️ O mínimo é ${PAGAR_MIN} de ouro.`
  if (valor > PAGAR_MAX) return `⚠️ O máximo por envio é ${fmt(PAGAR_MAX)}.`

  const r = acharPorNome(nome)
  if (r.erro) return `⚠️ ${r.erro}`
  const alvo = r.j
  if (alvo.id === j.id) return '⚠️ Você não pode enviar ouro para si mesmo.'
  if (alvo.banido) return '⚠️ Esse jogador não pode receber ouro.'

  const b = estado(j).banco
  const h = hoje()
  if (b.enviadoDia !== h) { b.enviadoDia = h; b.enviadoValor = 0 }
  if (b.enviadoValor + valor > PAGAR_LIMITE_DIA) {
    return `⚠️ Limite diário de envios: ${fmt(PAGAR_LIMITE_DIA)}. Você já enviou ${fmt(b.enviadoValor)} hoje.`
  }
  if (valor > j.ouro) return `⚠️ Você só tem ${fmt(j.ouro)} de ouro na mão.`

  const taxa = Math.max(1, Math.floor(valor * TAXA_PAGAR))
  const liquido = valor - taxa
  j.ouro -= valor
  alvo.ouro = (Number(alvo.ouro) || 0) + liquido
  b.enviadoValor += valor
  await salvar()
  registrar(`PAGAR ${j.nome}(${j.id}) -> ${alvo.nome}(${alvo.id}) valor=${valor} taxa=${taxa}`)
  return (
    `💸 *ENVIO CONCLUÍDO*\n${LINHA}\n` +
    `👤 Para: *${alvo.nome}*\n` +
    `💰 Enviado: ${fmt(valor)} (taxa ${fmt(taxa)})\n` +
    `🎁 ${alvo.nome} recebeu: ${fmt(liquido)}\n` +
    `👛 Na sua mão: ${fmt(j.ouro)}`
  )
}
