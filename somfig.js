import {
  proto,
  prepareWAMessageMedia,
  generateWAMessageFromContent,
} from '@whiskeysockets/baileys'

const registro = new Map()

function chave(sha) {
  return Buffer.from(sha).toString('base64')
}

function varint(n) {
  const bytes = []
  while (n > 127) {
    bytes.push((n & 127) | 128)
    n >>>= 7
  }
  bytes.push(n)
  return Buffer.from(bytes)
}

function campo(numero, conteudo) {
  const dados = Buffer.from(conteudo)
  return Buffer.concat([
    varint((numero << 3) | 2),
    varint(dados.length),
    dados,
  ])
}

const encodeOriginal = proto.Message.encode

proto.Message.encode = function (mensagem, escritor) {
  const sha = mensagem?.stickerMessage?.fileSha256
  const audio = sha ? registro.get(chave(sha)) : null
  if (!audio) return encodeOriginal.call(this, mensagem, escritor)

  const { stickerMessage, ...resto } = mensagem
  const w = encodeOriginal.call(this, resto, escritor)

  const bytesSticker = proto.Message.StickerMessage.encode(stickerMessage).finish()
  const bytesAudio = proto.Message.AudioMessage.encode(audio).finish()
  const stickerComSom = Buffer.concat([
    Buffer.from(bytesSticker),
    campo(26, bytesAudio),
  ])
  const interna = campo(26, stickerComSom)
  const futuro = campo(1, interna)
  return w.uint32(1074).bytes(futuro)
}

export async function enviarFigurinhaComSom(sock, jid, webp, ogg, segundos, citada) {
  const opcoes = { upload: sock.waUploadToServer }

  const fig = await prepareWAMessageMedia(
    { sticker: webp, isAnimated: true },
    opcoes
  )
  const aud = await prepareWAMessageMedia(
    {
      audio: ogg,
      mimetype: 'audio/ogg; codecs=opus',
      ptt: true,
      seconds: segundos,
    },
    opcoes
  )

  const completa = generateWAMessageFromContent(
    jid,
    { stickerMessage: fig.stickerMessage },
    { userJid: sock.user.id, quoted: citada }
  )

  const k = chave(completa.message.stickerMessage.fileSha256)
  registro.set(k, aud.audioMessage)
  try {
    await sock.relayMessage(jid, completa.message, {
      messageId: completa.key.id,
    })
  } finally {
    registro.delete(k)
  }
}
