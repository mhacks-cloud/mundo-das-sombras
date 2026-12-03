import { blitzAtiva } from "./blitz.js"
import { conta, salvar, numero, moedas } from './slot.js'
import { grupoPermitido } from './grupos.js'

const ESPERA_MIN = 180
const GANHO_MIN = 20
const GANHO_MAX = 150
const MULTA_MIN = 30
const MULTA_MAX = 120

const SUCESSOS = [
  "{n} roubou um tiozão que estava de bobeira contando vantagem no churrasco.",
  "{n} assaltou o carrinho de coxinha e fugiu com o troco.",
  "{n} passou a mão na carteira de um playboy que gravava dancinha na rua.",
  "{n} levou a bolsa de uma influencer que fotografava o próprio almoço.",
  "{n} deu um pix no bolso de um cara que dormia no ônibus.",
  "{n} furtou o cofrinho de um coach de investimentos. Ironia pura."
]
const NADAS = [
  "{n} rondou a cidade e só achou um pombo desconfiado.",
  "{n} chegou no alvo e era o próprio primo. Voltou pra casa.",
  "{n} ficou 3 horas de tocaia e o alvo nunca saiu do mercado.",
  "{n} esqueceu a máscara em casa e desistiu do crime."
]
const FALHAS = [
  "{n} tentou roubar uma tiazona e levou uma bolsada na cara.",
  "{n} foi assaltar o mercadinho e a dona era faixa preta.",
  "{n} fugiu da polícia e entrou numa rua sem saída.",
  "{n} tentou roubar um carro e era o da autoescola.",
  "{n} roubou a pessoa errada: era o delegado."
]

function sorteio(a, b) { return a + Math.floor(Math.random() * (b - a + 1)) }
function pick(l) { return l[Math.floor(Math.random() * l.length)] }

function cobrar(c) {
  if (!(c.divida > 0) || !(c.saldo > 0)) return 0
  const p = Math.min(c.saldo, c.divida)
  c.saldo -= p
  c.divida -= p
  return p
}

export async function roubarSolo(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  const p = texto.split(/\s+/)
  const ehDivida = p[0] === '!divida'
  const ctx0 = m.extendedTextMessage?.contextInfo
  const temAlvo = (ctx0?.mentionedJid?.length || 0) > 0 || !!ctx0?.participant
  const ehSolo = p[0] === '!roubar' && (p[1] === 'solo' || !temAlvo)
  if (!ehDivida && !ehSolo) return false
  if (!grupoPermitido(jid)) return false

  const quemJid = msg.key.participant || null
  const chave = numero(quemJid || sock.user?.id || 'dono')
  const c = conta(jid, chave, quemJid)
  const responder = (t) => sock.sendMessage(jid, { text: t, mentions: quemJid ? [quemJid] : [] }, { quoted: msg })

  if (ehDivida) {
    const d = c.divida || 0
    await responder(d > 0
      ? '📉 Sua dívida: *' + d + '* moedas. Tudo que você ganhar vai direto pra ela.'
      : '✅ Você não tem dívidas.')
    return true
  }

  const agora = Date.now()
  const espera = ESPERA_MIN * 60000
  if (agora - (c.solo || 0) < espera) {
    const falta = Math.ceil((espera - (agora - (c.solo || 0))) / 60000)
    await responder('⏳ A polícia está de olho. Volte em *' + falta + ' min*.')
    return true
  }
  c.solo = agora

  const sorte = Math.random()
  let resp
  const bl = blitzAtiva()
  if (sorte < (bl ? 0.20 : 0.35)) {
    resp = '🌫️ *SEM SORTE*\n' + pick(NADAS).split('{n}').join('@' + chave)
  } else if (sorte < (bl ? 0.40 : 0.70)) {
    const g = sorteio(GANHO_MIN, GANHO_MAX)
    c.saldo += g
    const pago = cobrar(c)
    resp = '🥷 *ASSALTO BEM-SUCEDIDO!*\n' + pick(SUCESSOS).split('{n}').join('@' + chave) + '\nVocê levou *' + g + '* moedas.'
    if (pago > 0) resp += '\n💸 *' + pago + '* foram direto pra sua dívida.'
  } else {
    const multa = sorteio(MULTA_MIN, MULTA_MAX)
    const pago = Math.min(c.saldo, multa)
    c.saldo -= pago
    const resto = multa - pago
    if (resto > 0) c.divida = (c.divida || 0) + resto
    resp = '🚨 *PEGO EM FLAGRANTE!*\n' + pick(FALHAS).split('{n}').join('@' + chave) + '\nMulta: *' + multa + '* moedas.'
    if (resto > 0) resp += '\n📉 *' + resto + '* viraram dívida.'
  }
  if (c.divida > 0) resp += '\n📉 Dívida atual: *' + c.divida + '*'
  resp += '\n💰 Saldo: *' + c.saldo + '*'
  salvar()
  await responder(resp)
  return true
}

export function registrarDivida(sock) {
  setInterval(async () => {
    for (const jid of Object.keys(moedas)) {
      if (!jid.endsWith('@g.us')) continue
      for (const k of Object.keys(moedas[jid])) {
        const c = moedas[jid][k]
        const pago = cobrar(c)
        if (pago > 0) {
          salvar()
          try {
            await sock.sendMessage(jid, {
              text: '💸 @' + k + ', *' + pago + '* moedas foram descontadas da sua dívida. Restam *' + c.divida + '*.',
              mentions: c.jid ? [c.jid] : []
            })
          } catch (e) { console.log(e) }
        }
      }
    }
  }, 3000)
}
