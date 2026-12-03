import { downloadMediaMessage } from '@whiskeysockets/baileys'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import pino from 'pino'

const executar = promisify(execFile)
const logger = pino({ level: 'silent' })

export async function figImagem(sock, msg, m, texto, jid) {
  const legenda = (m.imageMessage?.caption || '').trim().toLowerCase()
  const ctx = m.extendedTextMessage?.contextInfo
  const citada = ctx?.quotedMessage?.imageMessage

  let alvo = null
  let cmd = ''
  if (m.imageMessage && legenda.startsWith('!fig')) {
    alvo = { key: msg.key, message: m }
    cmd = legenda
  } else if (citada && texto.startsWith('!fig')) {
    alvo = {
      key: { remoteJid: msg.key.remoteJid, id: ctx.stanzaId, participant: ctx.participant },
      message: ctx.quotedMessage,
    }
    cmd = texto
  }
  if (!alvo) return false

  const cortar = cmd.split(/\s+/)[1] === 'cortar'
  const base = join(tmpdir(), randomUUID())
  const entrada = base + '.img'
  const saida = base + '.webp'

  try {
    await sock.sendMessage(jid, { text: '⏳ Fazendo a figurinha...' }, { quoted: msg })
    const buffer = await downloadMediaMessage(alvo, 'buffer', {}, {
      logger,
      reuploadRequest: sock.updateMediaMessage,
    })
    await writeFile(entrada, buffer)
    const filtro = cortar
      ? 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,format=rgba'
      : 'scale=512:512:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black@0'
    await executar('ffmpeg', [
      '-y', '-i', entrada,
      '-vf', filtro,
      '-frames:v', '1',
      '-c:v', 'libwebp', '-q:v', '80',
      saida,
    ])
    const figurinha = await readFile(saida)
    await sock.sendMessage(jid, { sticker: figurinha }, { quoted: msg })
  } catch (erro) {
    console.log(erro)
    await sock.sendMessage(jid, { text: '❌ Não consegui fazer a figurinha.' }, { quoted: msg })
  } finally {
    await rm(entrada, { force: true })
    await rm(saida, { force: true })
  }
  return true
}
