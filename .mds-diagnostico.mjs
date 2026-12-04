import { berkasAuto } from './sombras/boss.js'
import makeWASocket, {
  useMultiFileAuthState,
  DisconnectReason,
  downloadMediaMessage,
} from '@whiskeysockets/baileys'
import pino from 'pino'
import readline from 'node:readline/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { enviarFigurinhaComSom } from './somfig.js'
import { detectarCorte } from "./corte.js"
import { jogarSlot, roubar } from "./slot.js"
import { duelar, registrarSock } from "./duelo.js"
import { moderar } from "./moderacao.js"
// import { registrarGuilda } from "./rpg/guilda.js"
// import { rpg } from "./rpg.js"
import { sombras } from "./sombras/index.js"
import { anuncios } from "./sombras/anuncios.js"
import { figImagem } from "./figimg.js"
import { pvp } from "./pvp.js"
import { blitz, registrarBlitz } from "./blitz.js"
import { roubarSolo, registrarDivida } from "./solo.js"
import { comXp, perfil } from "./perfil.js"
import { setFoto } from "./setfoto.js"
import { limite } from "./limite.js"
import { cassino } from "./cassino.js"

const executar = promisify(execFile)
const logger = pino({ level: 'silent' })
const DURACAO = 20
const COMANDO = '!fig'

async function converterVideo(bufferVideo) {
  const base = join(tmpdir(), randomUUID())
  const entrada = base + '.mp4'
  const saidaWebp = base + '.webp'
  const temporario = base + '-estereo.ogg'
  const saidaOgg = base + '.ogg'
  await writeFile(entrada, bufferVideo)
  const corte = await detectarCorte(entrada, DURACAO)

  try {
    let figurinha = null
    const tentativas = [
      { fps: 15, qualidade: 50 },
      { fps: 12, qualidade: 35 },
      { fps: 10, qualidade: 30 },
      { fps: 8, qualidade: 20 },
      { fps: 6, qualidade: 15 },
    ]
    for (const t of tentativas) {
      await executar('ffmpeg', [
        '-y', '-i', entrada,
        '-t', String(DURACAO),
        '-vf',
        corte + 'fps=' + t.fps +
          ',scale=512:512:force_original_aspect_ratio=decrease' +
          ',format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black@0',
        '-c:v', 'libwebp',
        '-q:v', String(t.qualidade),
        '-loop', '0',
        '-an',
        saidaWebp,
      ])
      figurinha = await readFile(saidaWebp)
      if (figurinha.length <= 1000 * 1000) break
    }

    let audio = null
    let segundos = 0
    try {
      await executar('ffmpeg', [
        '-y', '-i', entrada,
        '-t', String(DURACAO),
        '-vn', '-c:a', 'libopus', '-b:a', '64k',
        temporario,
      ])
      await executar('ffmpeg', [
        '-y', '-i', temporario,
        '-ac', '1', '-c:a', 'libopus', '-b:a', '32k',
        saidaOgg,
      ])
      audio = await readFile(saidaOgg)
      const { stdout } = await executar('ffprobe', [
        '-v', 'error',
        '-show_entries', 'format=duration',
        '-of', 'csv=p=0',
        saidaOgg,
      ])
      segundos = Math.max(1, Math.ceil(parseFloat(stdout)))
    } catch {
      audio = null
    }

    return { figurinha, audio, segundos }
  } finally {
    await rm(entrada, { force: true })
    await rm(saidaWebp, { force: true })
    await rm(temporario, { force: true })
    await rm(saidaOgg, { force: true })
  }
}

function acharVideo(msg, m) {
  if (m.videoMessage) {
    return { key: msg.key, message: m }
  }
  const contexto = m.extendedTextMessage?.contextInfo
  if (contexto?.quotedMessage?.videoMessage) {
    return {
      key: {
        remoteJid: msg.key.remoteJid,
        id: contexto.stanzaId,
        participant: contexto.participant,
      },
      message: contexto.quotedMessage,
    }
  }
  return null
}

let reconexaoAgendada = false

async function iniciar() {
  const { state, saveCreds } = await useMultiFileAuthState('sessao')

  const { version } = await (await import('@whiskeysockets/baileys')).fetchLatestWaWebVersion()

  const sock = makeWASocket({
    version,
    auth: state,
    logger,
    printQRInTerminal: false,
  })

  sock.ev.on('creds.update', saveCreds)
  registrarSock(sock)
  // registrarGuilda(sock)
  registrarBlitz(sock)
  registrarDivida(sock)

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      iniciarBerkasAuto(sock)
      console.log('✅ Bot conectado!')
      return
    }

    if (connection === 'close') {
      const motivo = lastDisconnect?.error?.output?.statusCode
      console.log('MOTIVO DA QUEDA:', motivo)
      console.log('ERRO COMPLETO:', lastDisconnect?.error)

      if (motivo === DisconnectReason.loggedOut) {
        console.log('Desconectado. Verifique a sessão do WhatsApp.')
        return
      }

      if (reconexaoAgendada) return

      reconexaoAgendada = true
      console.log('Conexão fechada. Reconectando em 5 segundos...')

      setTimeout(() => {
        reconexaoAgendada = false
        iniciar().catch(err => console.error('Erro ao reconectar:', err))
      }, 5000)
    }
  })

  
sock.ev.on('messages.upsert', ({ messages, type }) => {
    console.log('[DEBUG] Evento recebido:', type);
    console.log('[DEBUG] Mensagens:', messages.length);

    for (const msg of messages) {
        const idade = Date.now() / 1000 - Number(msg.messageTimestamp);
        console.log('[DEBUG] Idade em segundos:', idade);
        console.log('[DEBUG] Possui conteudo:', !!msg.message);
        console.log('[DEBUG] Grupo:', !!msg.key?.remoteJid?.endsWith('@g.us'));
    }
});

sock.ev.on('messages.upsert', async ({ messages }) => {
    const msg = messages[0]
    if (!msg?.message) return

    const idade = Date.now() / 1000 - Number(msg.messageTimestamp)
    if (idade > 60) return

    const m = msg.message.ephemeralMessage?.message || msg.message
    const texto = (
      m.conversation ||
      m.extendedTextMessage?.text ||
      m.videoMessage?.caption ||
      ''
    ).trim().toLowerCase()
    const jid = msg.key.remoteJid

    if (await moderar(sock, msg, m, texto, jid)) return
    if (anuncios(sock, jid, texto) || await sombras(sock, msg, m, texto, jid)) return
    // if (await rpg(sock, msg, m, texto, jid)) return
    if (await pvp(sock, msg, m, texto, jid)) return
    if (await blitz(sock, msg, m, texto, jid)) return
    if (await perfil(sock, msg, m, texto, jid)) return
    if (await setFoto(sock, msg, m, texto, jid)) return
    if (await limite(sock, msg, texto, jid)) return
    if (await roubarSolo(sock, msg, m, texto, jid)) return
    if (await roubar(sock, msg, m, texto, jid)) return
    if (await comXp(jogarSlot, sock, msg, m, texto, jid)) return
    if (await comXp(cassino, sock, msg, m, texto, jid)) return
    if (texto === '!ping') {
      await sock.sendMessage(jid, { text: 'pong 🏓' })
      return
    }

    if (await figImagem(sock, msg, m, texto, jid)) return
    if (!texto.startsWith(COMANDO)) return

    const alvo = acharVideo(msg, m)
    if (!alvo) {
      await sock.sendMessage(
        jid,
        { text: 'Mande um vídeo com a legenda !fig (ou responda um vídeo com !fig).' },
        { quoted: msg }
      )
      return
    }

    await sock.sendMessage(jid, { text: '⏳ Fazendo a figurinha...' }, { quoted: msg })

    try {
      const buffer = await downloadMediaMessage(alvo, 'buffer', {}, {
        logger,
        reuploadRequest: sock.updateMediaMessage,
      })
      const { figurinha, audio, segundos } = await converterVideo(buffer)

      if (audio) {
        try {
          await enviarFigurinhaComSom(sock, jid, figurinha, audio, segundos, msg)
          return
        } catch (erro) {
          console.log('Falhou o envio com som nativo:', erro)
        }
      }

      await sock.sendMessage(jid, { sticker: figurinha }, { quoted: msg })
      if (audio) {
        await sock.sendMessage(
          jid,
          { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true },
          { quoted: msg }
        )
      }
    } catch (erro) {
      console.log(erro)
      await sock.sendMessage(jid, { text: '❌ Não consegui fazer a figurinha.' })
    }
  })

  if (!sock.authState.creds.registered) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    })
    const resposta = await rl.question(
      'Digite o número do bot com 55 + DDD, só números: '
    )
    rl.close()
    const numero = resposta.replace(/\D/g, '')
    const codigo = await sock.requestPairingCode(numero)
    console.log('Seu código de pareamento: ' + codigo)
  }
}

iniciar()

function iniciarBerkasAuto(sock) {
  globalThis.__berkasSock = sock
  if (globalThis.__berkasTimer) return
  const tick = async () => {
    try {
      const x = await berkasAuto()
      if (!x) return
      const s = globalThis.__berkasSock
      const grupos = await s.groupFetchAllParticipating()
      for (const jid of Object.keys(grupos)) {
        await s.sendMessage(jid, { text: '👹 *BERKAS APARECEU!*\nO chefe do fim de semana chegou. Use *!boss* para ver e *!atacar* para lutar.\n⚠️ Nível mínimo 10. Os drops só saem se ele morrer.' })
        await new Promise(r => setTimeout(r, 1500))
      }
    } catch (e) { console.log('[berkas auto] erro', e) }
  }
  globalThis.__berkasTimer = setInterval(tick, 60000)
  tick()
}
