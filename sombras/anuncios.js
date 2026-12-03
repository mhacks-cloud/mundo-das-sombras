import fs from 'fs'
import { fileURLToPath } from 'url'
import { verificar } from './horda.js'
import { verificarLeilao } from './leilao.js'
import { verificarMundo } from './mundo.js'
import { verificarAfk } from './afk.js'
import { verificarSemanal } from './semanal.js'
import { verificarSorteio } from './sorteio.js'

const ARQ = fileURLToPath(new URL('./grupos_anuncio.json', import.meta.url))
let grupos = []
try { grupos = JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch {}

// comandos do RPG: quem usa um deles registra o grupo pra receber avisos
const CMDS = ['!cacar', '!dungeon', '!atacar', '!status', '!perfil', '!horda', '!defender', '!raid', '!atacarraid', '!leilao', '!lance', '!minerar', '!pescar', '!colher', '!missoes', '!mundo', '!afk', '!sorteio', '!participar']

let sockAtual = null
let iniciado = false

export function anuncios(sock, jid, texto) {
  try {
    sockAtual = sock
    if (typeof jid === 'string' && jid.endsWith('@g.us')) {
      const cmd = String(texto || '').trim().split(/\s+/)[0].toLowerCase()
      if (CMDS.includes(cmd) && !grupos.includes(jid)) {
        grupos.push(jid)
        fs.writeFileSync(ARQ, JSON.stringify(grupos))
      }
    }
    if (!iniciado) {
      iniciado = true
      setInterval(async () => {
        try {
          const msgs = [...verificar(), ...(await verificarLeilao()), ...verificarMundo(), ...(await verificarAfk()), ...(await verificarSorteio())]
          if (!msgs.length || !sockAtual) return
          for (const g of grupos) {
            for (const m of msgs) {
              await sockAtual.sendMessage(g, { text: m }).catch(() => {})
            }
          }
        } catch {}
      }, 60000)
    }
  } catch {}
  return false
}

export function iniciarAnuncios(sock) {
  anuncios(sock, '', '')
}

export async function cmdAnuncio(sock, msg) {
  const jid = msg?.key?.remoteJid
  if (!jid) return
  await sock.sendMessage(jid, { text: `📢 Grupos registrados para avisos: ${grupos.length}` }).catch(() => {})
}
