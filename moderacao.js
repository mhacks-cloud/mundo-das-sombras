import { grupoPermitido } from "./grupos.js"
import { readFileSync, writeFileSync } from 'node:fs'

const ARQUIVO = 'config.json'
let config = {}
try {
  config = JSON.parse(readFileSync(ARQUIVO, 'utf8'))
} catch {
  config = {}
}

function salvar() {
  writeFileSync(ARQUIVO, JSON.stringify(config, null, 2))
}

const REGEX_LINK =
  /(https?:\/\/\S+|www\.\S+|chat\.whatsapp\.com\/\S+|\b[a-z0-9-]+\.(com|net|org|br|me|gg|io|xyz|app|link|ly|tv)\b)/i

const cacheMeta = new Map()

async function metadados(sock, jid) {
  const guardado = cacheMeta.get(jid)
  if (guardado && Date.now() - guardado.hora < 60000) return guardado.dados
  const dados = await sock.groupMetadata(jid)
  cacheMeta.set(jid, { dados, hora: Date.now() })
  return dados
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

export async function moderar(sock, msg, m, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
if (texto === "!grupoid") { await sock.sendMessage(jid, { text: jid }, { quoted: msg }); return true }
if (!grupoPermitido(jid)) return false

  const [comando, argumento] = texto.split(/\s+/)
  const ehComando = ['!antilink', '!ban', '!ajuda'].includes(comando)
  const antilinkLigado = config[jid]?.antilink === true
  if (!ehComando && !antilinkLigado) return false

  let meta
  try {
    meta = await metadados(sock, jid)
  } catch (erro) {
    console.log('Erro ao ler o grupo:', erro)
    return false
  }

  const ids = numeros(
    msg.key.participant,
    msg.key.participantAlt,
    msg.key.participantPn,
    msg.participant
  )
  const remetente = meta.participants.find((p) =>
    mesmaPessoa(idsDoParticipante(p), ids)
  )
  const ehAdmin = Boolean(msg.key.fromMe) || Boolean(remetente?.admin)

  const botIds = numeros(sock.user?.id, sock.user?.lid)
  const bot = meta.participants.find((p) =>
    mesmaPessoa(idsDoParticipante(p), botIds)
  )
  const botEhAdmin = Boolean(bot?.admin)

  const responder = (resposta) =>
    sock.sendMessage(jid, { text: resposta }, { quoted: msg })

  if (ehComando) {
    if (comando === '!ajuda') {
      await responder(
        'Comandos:\n' +
          '!fig - vídeo vira figurinha com som\n' +
          '!antilink on/off - apaga links (admins)\n' +
          '!ban - remove alguém (admins)'
      )
      return true
    }

    if (!ehAdmin) {
      await responder('Só admins podem usar esse comando.')
      return true
    }

    if (comando === '!antilink') {
      if (argumento === 'on') {
        config[jid] = { ...config[jid], antilink: true }
        salvar()
        await responder('✅ Antilink ligado. Links de quem não é admin serão apagados.')
        if (!botEhAdmin) {
          await responder('⚠️ Eu preciso ser admin do grupo pra apagar mensagens.')
        }
      } else if (argumento === 'off') {
        config[jid] = { ...config[jid], antilink: false }
        salvar()
        await responder('✅ Antilink desligado.')
      } else {
        await responder(
          'Use: !antilink on ou !antilink off\nAgora está: ' +
            (antilinkLigado ? 'ligado' : 'desligado')
        )
      }
      return true
    }

    if (comando === '!ban') {
      if (!botEhAdmin) {
        await responder('Eu preciso ser admin do grupo pra banir.')
        return true
      }
      const contexto = m.extendedTextMessage?.contextInfo
      const alvoJid = contexto?.mentionedJid?.[0] || contexto?.participant
      if (!alvoJid) {
        await responder('Marque a pessoa (!ban @fulano) ou responda a mensagem dela com !ban.')
        return true
      }
      const alvo = meta.participants.find((p) =>
        mesmaPessoa(idsDoParticipante(p), numeros(alvoJid))
      )
      if (!alvo) {
        await responder('Não achei essa pessoa no grupo.')
        return true
      }
      if (mesmaPessoa(idsDoParticipante(alvo), botIds)) {
        await responder('Eu não vou me banir 😅')
        return true
      }
      if (alvo.admin) {
        await responder('Não posso banir um admin.')
        return true
      }
      try {
        await sock.groupParticipantsUpdate(jid, [alvo.id], 'remove')
        cacheMeta.delete(jid)
        await responder('🔨 Banido.')
      } catch (erro) {
        console.log(erro)
        await responder('❌ Não consegui banir.')
      }
      return true
    }
  }

  if (antilinkLigado && !ehAdmin) {
    const conteudo =
      m.conversation ||
      m.extendedTextMessage?.text ||
      m.imageMessage?.caption ||
      m.videoMessage?.caption ||
      m.documentMessage?.caption ||
      ''
    if (REGEX_LINK.test(conteudo)) {
      if (!botEhAdmin) return false
      try {
        await sock.sendMessage(jid, { delete: msg.key })
        await sock.sendMessage(jid, { text: '🚫 Links não são permitidos neste grupo.' })
      } catch (erro) {
        console.log(erro)
      }
      return true
    }
  }

  return false
}
