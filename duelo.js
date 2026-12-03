import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
} from 'node:fs'
import { createHash } from 'node:crypto'
import { downloadMediaMessage } from '@whiskeysockets/baileys'
import pino from 'pino'
import { grupoPermitido } from './grupos.js'

const PASTA = 'figs'
const ARQUIVO = 'duelo.json'
const DURACAO_DUELO_SEG = 60
const INTERVALO_AUTO_MIN = 120
const logger = pino({ level: 'silent' })

if (!existsSync(PASTA)) mkdirSync(PASTA)

let dados = { figs: {}, auto: {}, ultimo: {} }
try {
  dados = { ...dados, ...JSON.parse(readFileSync(ARQUIVO, 'utf8')) }
} catch {
  // o arquivo ainda não existe
}

function salvar() {
  writeFileSync(ARQUIVO, JSON.stringify(dados))
}

function numeros(...ids) {
  const conjunto = new Set()
  for (const id of ids) {
    if (typeof id === 'string' && id) {
      conjunto.add(id.split('@')[0].split(':')[0])
    }
  }
  return conjunto
}

function mesmaPessoa(a, b) {
  for (const x of a) {
    if (b.has(x)) return true
  }
  return false
}

function idsDoParticipante(p) {
  return numeros(p.id, p.lid, p.phoneNumber, p.jid)
}

function primeiroNumero(id) {
  return id.split('@')[0].split(':')[0]
}

const cacheMeta = new Map()

async function metadados(sock, jid) {
  const guardado = cacheMeta.get(jid)
  if (guardado && Date.now() - guardado.hora < 60000) return guardado.dados
  const info = await sock.groupMetadata(jid)
  cacheMeta.set(jid, { dados: info, hora: Date.now() })
  return info
}

async function ehAdmin(sock, msg, jid) {
  if (msg.key.fromMe) return true
  try {
    const meta = await metadados(sock, jid)
    const ids = numeros(
      msg.key.participant,
      msg.key.participantAlt,
      msg.key.participantPn,
      msg.participant
    )
    const pessoa = meta.participants.find((p) =>
      mesmaPessoa(idsDoParticipante(p), ids)
    )
    return Boolean(pessoa?.admin)
  } catch (erro) {
    console.log(erro)
    return false
  }
}

let sockAtual = null

export function registrarSock(sock) {
  sockAtual = sock
}

const duelosAtivos = new Map()

function embaralhar(lista) {
  return [...lista].sort(() => Math.random() - 0.5)
}

function quantas(jid) {
  return Object.values(dados.figs).filter((f) => f.grupo === jid).length
}

async function coletar(sock, msg, m, jid) {
  try {
    const buffer = await downloadMediaMessage(msg, 'buffer', {}, {
      logger,
      reuploadRequest: sock.updateMediaMessage,
    })
    if (!buffer || buffer.length > 1000 * 1000) return
    const hash = createHash('sha256').update(buffer).digest('hex').slice(0, 24)
    if (dados.figs[hash]) return
    writeFileSync(PASTA + '/' + hash + '.webp', buffer)
    dados.figs[hash] = {
      grupo: jid,
      dono: msg.key.participant || null,
      animada: Boolean(m.stickerMessage?.isAnimated),
      vitorias: 0,
    }
    salvar()
  } catch (erro) {
    console.log('Erro ao guardar figurinha:', erro)
  }
}

async function enviarFig(sock, jid, par) {
  const buffer = readFileSync(PASTA + '/' + par[0] + '.webp')
  await sock.sendMessage(jid, {
    sticker: buffer,
    isAnimated: Boolean(par[1].animada),
  })
}

async function encerrarDuelo(jid) {
  const duelo = duelosAtivos.get(jid)
  if (!duelo) return
  duelosAtivos.delete(jid)

  let v1 = 0
  let v2 = 0
  for (const voto of duelo.votos.values()) {
    if (voto === 1) v1++
    else v2++
  }

  let texto =
    '🏁 *Fim do duelo!*\nFigurinha 1: ' + v1 + ' voto(s)\nFigurinha 2: ' + v2 + ' voto(s)\n'
  const mencoes = []

  if (v1 === v2) {
    texto += '🤝 Empate!'
  } else {
    const venceu = v1 > v2 ? duelo.a : duelo.b
    const fig = dados.figs[venceu]
    fig.vitorias = (fig.vitorias || 0) + 1
    salvar()
    texto += '🏆 Venceu a figurinha *' + (v1 > v2 ? 1 : 2) + '*!'
    if (fig.dono) {
      texto += '\nDe: @' + primeiroNumero(fig.dono)
      mencoes.push(fig.dono)
    }
  }

  try {
    await sockAtual.sendMessage(jid, { text: texto, mentions: mencoes })
  } catch (erro) {
    console.log(erro)
  }
}

async function iniciarDuelo(jid) {
  const sock = sockAtual
  if (!sock || duelosAtivos.has(jid)) return 'ocupado'

  const pool = Object.entries(dados.figs).filter(([, f]) => f.grupo === jid)
  if (pool.length < 2) return 'poucas'

  const [a, b] = embaralhar(pool).slice(0, 2)
  duelosAtivos.set(jid, { votos: new Map(), a: a[0], b: b[0] })
  dados.ultimo[jid] = Date.now()
  salvar()

  try {
    await sock.sendMessage(jid, {
      text:
        '⚔️ *DUELO DE FIGURINHAS!*\nVote mandando *1* ou *2* aqui no grupo.\nTempo: ' +
        DURACAO_DUELO_SEG + ' segundos.',
    })
    await enviarFig(sock, jid, a)
    await sock.sendMessage(jid, { text: '☝️ Figurinha *1*' })
    await enviarFig(sock, jid, b)
    await sock.sendMessage(jid, { text: '☝️ Figurinha *2*' })
  } catch (erro) {
    console.log(erro)
    duelosAtivos.delete(jid)
    return 'erro'
  }

  setTimeout(() => encerrarDuelo(jid), DURACAO_DUELO_SEG * 1000)
  return 'ok'
}

setInterval(async () => {
  try {
    if (!sockAtual) return
    for (const [jid, ligado] of Object.entries(dados.auto)) {
      if (!ligado || duelosAtivos.has(jid)) continue
      if (!grupoPermitido(jid)) continue
      const passou = Date.now() - (dados.ultimo[jid] || 0)
      if (passou >= INTERVALO_AUTO_MIN * 60 * 1000) {
        await iniciarDuelo(jid)
      }
    }
  } catch (erro) {
    console.log(erro)
  }
}, 60 * 1000)

export async function duelar(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  if (!grupoPermitido(jid)) return false
  sockAtual = sock

  if (m.stickerMessage) {
    await coletar(sock, msg, m, jid)
    return false
  }

  const duelo = duelosAtivos.get(jid)
  if (duelo && (texto === '1' || texto === '2')) {
    const quem = msg.key.participant || msg.key.remoteJid
    if (!duelo.votos.has(quem)) duelo.votos.set(quem, Number(texto))
    return true
  }

  const partes = texto.split(/\s+/)
  const comando = partes[0]
  if (comando !== '!duelo' && comando !== '!placar') return false

  const responder = (t) =>
    sock.sendMessage(jid, { text: t }, { quoted: msg })

  if (comando === '!placar') {
    const top = Object.entries(dados.figs)
      .filter(([, f]) => f.grupo === jid && f.vitorias > 0)
      .sort((x, y) => y[1].vitorias - x[1].vitorias)
      .slice(0, 3)
    if (top.length === 0) {
      await responder('Ainda não teve nenhum duelo. Use !duelo')
      return true
    }
    const medalhas = ['🥇', '🥈', '🥉']
    try {
      for (let i = 0; i < top.length; i++) {
        await enviarFig(sock, jid, top[i])
        await sock.sendMessage(jid, {
          text: medalhas[i] + ' ' + top[i][1].vitorias + ' vitória(s)',
        })
      }
    } catch (erro) {
      console.log(erro)
    }
    return true
  }

  if (partes[1] === 'auto') {
    if (!(await ehAdmin(sock, msg, jid))) {
      await responder('Só admins podem mudar o modo automático.')
      return true
    }
    if (partes[2] === 'on') {
      dados.auto[jid] = true
      dados.ultimo[jid] = Date.now()
      salvar()
      await responder(
        '✅ Duelo automático ligado: um duelo a cada ' + INTERVALO_AUTO_MIN + ' minutos.'
      )
    } else if (partes[2] === 'off') {
      dados.auto[jid] = false
      salvar()
      await responder('✅ Duelo automático desligado.')
    } else {
      await responder('Use: !duelo auto on ou !duelo auto off')
    }
    return true
  }

  const resultado = await iniciarDuelo(jid)
  if (resultado === 'ocupado') {
    await responder('Já tem um duelo rolando! Vote *1* ou *2*.')
  } else if (resultado === 'poucas') {
    await responder(
      'Tenho poucas figurinhas guardadas (' + quantas(jid) +
        '). Mandem mais figurinhas no grupo!'
    )
  } else if (resultado === 'erro') {
    await responder('❌ Não consegui iniciar o duelo.')
  }
  return true
}
