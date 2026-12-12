import { blitzAtiva } from "./blitz.js"
import { readFileSync, writeFileSync, renameSync, copyFileSync } from 'node:fs'
import { grupoPermitido } from './grupos.js'

const ARQUIVO = 'moedas.json'
const SALDO_INICIAL = 100
const PREMIO_DIARIO = 100
const APOSTA_PADRAO = 10
const APOSTA_MINIMA = 1
const APOSTA_MAXIMA = 1000
const ESPERA_SEG = 5
const UM_DIA = 24 * 60 * 60 * 1000

const SIMBOLOS = [
  { emoji: '🍒', premio: 5 },
  { emoji: '🍋', premio: 5 },
  { emoji: '🍇', premio: 8 },
  { emoji: '🔔', premio: 10 },
  { emoji: '💎', premio: 15 },
  { emoji: '7️⃣', premio: 25 },
]

export let moedas = {}
try {
  moedas = JSON.parse(readFileSync(ARQUIVO, 'utf8'))
} catch (erro) {
  if (erro && erro.code === 'ENOENT') moedas = {}
  else {
    // arquivo corrompido: tenta o backup e guarda a cópia ruim (nunca zera as moedas em silêncio)
    console.log('[moedas] moedas.json ilegível, tentando o backup...', erro.message)
    try { renameSync(ARQUIVO, 'moedas.corrompido-' + Date.now() + '.json') } catch {}
    try { moedas = JSON.parse(readFileSync('moedas.bak.json', 'utf8')); console.log('[moedas] backup restaurado.') } catch { moedas = {} }
  }
}
let ultimoBackup = 0
export function salvar() {
  try {
    writeFileSync(ARQUIVO + '.tmp', JSON.stringify(moedas))
    renameSync(ARQUIVO + '.tmp', ARQUIVO) // troca atômica: nunca fica meio gravado
    if (Date.now() - ultimoBackup > 10 * 60 * 1000) { copyFileSync(ARQUIVO, 'moedas.bak.json'); ultimoBackup = Date.now() }
  } catch (erro) {
    console.log('[moedas] erro ao salvar:', erro.message)
  }
}

export function numero(id) {
  return id.split('@')[0].split(':')[0]
}

function dormir(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function girar() {
  return SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)]
}

export function conta(jid, chave, quemJid) {
  if (!moedas[jid]) moedas[jid] = {}
  if (!moedas[jid][chave]) {
    moedas[jid][chave] = { saldo: SALDO_INICIAL, diario: 0, jid: null }
  }
  if (quemJid) moedas[jid][chave].jid = quemJid
  return moedas[jid][chave]
}

const APAGAR_APOS_SEG = 20
const APAGAR_COMANDO = false
let animar = true
const ultimoGiro = new Map()

export async function jogarSlot(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  if (!texto.startsWith('!')) return false

  const partes = texto.split(/\s+/)
  const comando = partes[0]
  if (!['!saldo', '!diario', '!ricos'].includes(comando)) return false
  if (!grupoPermitido(jid)) return false

  const quemJid = msg.key.participant || null
  const chave = numero(quemJid || sock.user?.id || 'dono')
  const responder = (t, extra) =>
    sock.sendMessage(jid, { text: t, ...extra }, { quoted: msg })
  const c = conta(jid, chave, quemJid)

  if (comando === '!saldo') {
    await responder('💰 Seu saldo: *' + c.saldo + '* moedas')
    return true
  }

  if (comando === '!diario') {
    const passou = Date.now() - c.diario
    if (passou < UM_DIA) {
      const falta = UM_DIA - passou
      const horas = Math.floor(falta / 3600000)
      const minutos = Math.floor((falta % 3600000) / 60000)
      await responder(
        '⏳ Você já pegou o prêmio de hoje. Volte em ' + horas + 'h' + minutos + 'min.'
      )
      return true
    }
    c.saldo += PREMIO_DIARIO
    c.diario = Date.now()
    salvar()
    await responder(
      '🎁 Você ganhou *' + PREMIO_DIARIO + '* moedas! Saldo: *' + c.saldo + '*'
    )
    return true
  }

  if (comando === '!ricos') {
    const lista = Object.values(moedas[jid])
      .filter((x) => x.jid)
      .sort((a, b) => b.saldo - a.saldo)
      .slice(0, 5)
    if (lista.length === 0) {
      await responder('Ainda ninguém jogou. Use !slot')
      return true
    }
    await responder(
      '🏆 *Mais ricos do grupo:*\n' +
        lista
          .map((x, i) => i + 1 + '. @' + numero(x.jid) + ' — ' + x.saldo)
          .join('\n'),
      { mentions: lista.map((x) => x.jid) }
    )
    return true
  }

  const agora = Date.now()
  if (agora - (ultimoGiro.get(chave) || 0) < ESPERA_SEG * 1000) return true
  ultimoGiro.set(chave, agora)

  let aposta = APOSTA_PADRAO
  if (partes[1] === 'tudo') {
    aposta = Math.min(c.saldo, APOSTA_MAXIMA)
  } else if (partes[1]) {
    aposta = parseInt(partes[1])
  }

  if (c.saldo < APOSTA_MINIMA) {
    await responder('Você está sem moedas! Use !diario pra pegar mais.')
    return true
  }
  if (
    !Number.isInteger(aposta) ||
    aposta < APOSTA_MINIMA ||
    aposta > APOSTA_MAXIMA
  ) {
    await responder(
      'Use: !slot, !slot 50 ou !slot tudo (aposta de ' +
        APOSTA_MINIMA + ' a ' + APOSTA_MAXIMA + ').'
    )
    return true
  }
  if (aposta > c.saldo) {
    await responder('Saldo insuficiente. Você tem *' + c.saldo + '* moedas.')
    return true
  }

  const r = [girar(), girar(), girar()]
  let ganho = 0
  let titulo = '😕 Não foi dessa vez.'
  if (r[0].emoji === r[1].emoji && r[1].emoji === r[2].emoji) {
    ganho = aposta * r[0].premio
    titulo = r[0].premio >= 25 ? '💥 JACKPOT!!! 💥' : '🎉 TRÊS IGUAIS!'
  } else if (
    r[0].emoji === r[1].emoji ||
    r[1].emoji === r[2].emoji ||
    r[0].emoji === r[2].emoji
  ) {
    ganho = Math.floor(aposta * 1.5)
    titulo = '✨ Dois iguais!'
  }

  c.saldo = c.saldo - aposta + ganho
  salvar()

  const detalhe =
    ganho > 0
      ? 'Você ganhou *' + ganho + '* moedas (aposta: ' + aposta + ')'
      : 'Você perdeu *' + aposta + '* moedas'
  const girando = '🎰 *CAÇA-NÍQUEL*\n[ 🎰 | 🎰 | 🎰 ]\nGirando...'
  const parcial =
    '🎰 *CAÇA-NÍQUEL*\n[ ' + r[0].emoji + ' | ' + r[1].emoji + ' | 🎰 ]\nGirando...'
  const final =
    '🎰 *CAÇA-NÍQUEL*\n[ ' + r.map((s) => s.emoji).join(' | ') + ' ]\n\n' +
    titulo + '\n' + detalhe + '\n💰 Saldo: *' + c.saldo + '*'

  try {
    let envio = null
    if (animar) {
      try {
        envio = await sock.sendMessage(jid, { text: girando }, { quoted: msg })
        await dormir(900)
        await sock.sendMessage(jid, { text: parcial, edit: envio.key })
        await dormir(900)
        await sock.sendMessage(jid, { text: final, edit: envio.key })
      } catch (erro) {
        console.log('A animação não funcionou:', erro)
        animar = false
        if (envio) {
          try {
            await sock.sendMessage(jid, { delete: envio.key })
          } catch {
            // ignora
          }
        }
        envio = await sock.sendMessage(jid, { text: final }, { quoted: msg })
      }
    } else {
      envio = await sock.sendMessage(jid, { text: final }, { quoted: msg })
    }

    
  } catch (erro) {
    console.log(erro)
  }
  return true
}

const ESPERA_ROUBO_DIAS = 3
const CHANCE_ROUBO = 0.5
const MINIMO_PARA_ROUBAR = 20
const MINIMO_DA_VITIMA = 50
const PROTECAO_HORAS = 24

function todosOsIds(p) {
  return [p.id, p.lid, p.phoneNumber, p.jid].filter(Boolean).map(numero)
}

function tempo(ms) {
  const dias = Math.floor(ms / UM_DIA)
  const horas = Math.floor((ms % UM_DIA) / 3600000)
  return dias + 'd ' + horas + 'h'
}

export async function roubar(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  if (texto.split(/\s+/)[0] !== '!roubar') return false
  if (!grupoPermitido(jid)) return false

  const responder = (t, extra) =>
    sock.sendMessage(jid, { text: t, ...extra }, { quoted: msg })

  const quemJid = msg.key.participant || null
  const chave = numero(quemJid || sock.user?.id || 'dono')
  const ladrao = conta(jid, chave, quemJid)

  const contexto = m.extendedTextMessage?.contextInfo
  const alvoJid = contexto?.mentionedJid?.[0] || contexto?.participant
  if (!alvoJid) {
    await responder(
      'Marque quem você quer roubar (!roubar @fulano) ou responda a mensagem da pessoa com !roubar.'
    )
    return true
  }

  let meta
  try {
    meta = await sock.groupMetadata(jid)
  } catch (erro) {
    console.log(erro)
    await responder('❌ Não consegui ler o grupo agora.')
    return true
  }
  const alvoNum = numero(alvoJid)
  const alvo = meta.participants.find((p) => todosOsIds(p).includes(alvoNum))
  if (!alvo) {
    await responder('Não achei essa pessoa no grupo.')
    return true
  }

  const idsAlvo = todosOsIds(alvo)
  const eu = [sock.user?.id, sock.user?.lid].filter(Boolean).map(numero)
  if (idsAlvo.some((n) => eu.includes(n))) {
    await responder('Nem pensar em me roubar 😠')
    return true
  }
  if (idsAlvo.includes(chave)) {
    await responder('Você não pode roubar de você mesmo 😅')
    return true
  }

  const chaveAlvo = idsAlvo.find((n) => moedas[jid][n])
  const vitima = chaveAlvo ? moedas[jid][chaveAlvo] : null
  if (!vitima) {
    await responder('Essa pessoa ainda não joga, então não tem moedas pra roubar.')
    return true
  }

  const agora = Date.now()
  const espera = ESPERA_ROUBO_DIAS * UM_DIA
  if (agora - (ladrao.roubo || 0) < espera) {
    await responder(
      '⏳ Você já tentou roubar há pouco. Volte em ' +
        tempo(espera - (agora - ladrao.roubo)) + '.'
    )
    return true
  }
  if (ladrao.saldo < MINIMO_PARA_ROUBAR) {
    await responder('Você precisa de pelo menos ' + MINIMO_PARA_ROUBAR + ' moedas pra tentar um roubo.')
    return true
  }
  if (vitima.saldo < MINIMO_DA_VITIMA) {
    await responder('Essa pessoa tem poucas moedas, não vale o risco.')
    return true
  }
  if ((vitima.protegidoAte || 0) > agora) {
    await responder(
      '🛡️ Essa pessoa foi roubada há pouco e está protegida por mais ' +
        tempo(vitima.protegidoAte - agora) + '.'
    )
    return true
  }

  ladrao.roubo = agora
  const nomeLadrao = quemJid ? '@' + numero(quemJid) : 'Alguém'
  const nomeAlvo = '@' + numero(alvo.id)
  const mencoes = quemJid ? [quemJid, alvo.id] : [alvo.id]
  let resposta

  if (Math.random() < (blitzAtiva() ? CHANCE_ROUBO / 2 : CHANCE_ROUBO)) {
    const percentual = 0.1 + Math.random() * 0.2
    const valor = Math.max(1, Math.min(Math.floor(vitima.saldo * percentual), 500))
    vitima.saldo -= valor
    ladrao.saldo += valor
    vitima.protegidoAte = agora + PROTECAO_HORAS * 3600000
    resposta =
      '🥷 *ROUBO BEM-SUCEDIDO!*\n' + nomeLadrao + ' roubou *' + valor +
      '* moedas de ' + nomeAlvo + '!'
  } else {
    const sorteio = Math.floor(ladrao.saldo * (0.1 + Math.random() * 0.1))
    const multa = Math.min(Math.max(5, sorteio), ladrao.saldo)
    ladrao.saldo -= multa
    vitima.saldo += multa
    resposta =
      '🚨 *PEGO EM FLAGRANTE!*\n' + nomeLadrao + ' tentou roubar ' + nomeAlvo +
      ', falhou e pagou *' + multa + '* moedas de multa pra vítima!'
  }

  salvar()
  await responder(resposta, { mentions: mencoes })
  return true
}
