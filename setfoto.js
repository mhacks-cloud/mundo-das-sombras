import { downloadMediaMessage } from '@whiskeysockets/baileys'
import { writeFile } from 'node:fs/promises'
import pino from 'pino'

const logger = pino({ level: 'silent' })

export async function setFoto(sock, msg, m, texto, jid) {
  if (texto !== '!setcassino') return false
  const ctx = m.extendedTextMessage?.contextInfo
  if (!ctx?.quotedMessage?.imageMessage) {
    await sock.sendMessage(jid, { text: 'Responda uma imagem com !setcassino' }, { quoted: msg })
    return true
  }
  const alvo = {
    key: { remoteJid: jid, id: ctx.stanzaId, participant: ctx.participant },
    message: ctx.quotedMessage,
  }
  try {
    const buf = await downloadMediaMessage(alvo, 'buffer', {}, {
      logger,
      reuploadRequest: sock.updateMediaMessage,
    })
    await writeFile('cassino.jpg', buf)
    await sock.sendMessage(jid, { text: '✅ Imagem do cassino salva! Teste com !cassino' }, { quoted: msg })
  } catch (erro) {
    console.log(erro)
    await sock.sendMessage(jid, { text: '❌ Não consegui salvar a imagem.' }, { quoted: msg })
  }
  return true
}
