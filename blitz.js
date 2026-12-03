import { readFileSync, writeFileSync } from 'node:fs'

const DURACAO_MIN = 20
const CHANCE_POR_MIN = 1 / 180

let ate = 0
try { ate = JSON.parse(readFileSync('blitz.json', 'utf8')).ate || 0 } catch {}
let fimAvisado = ate <= Date.now()

function salvarBlitz() {
  try { writeFileSync('blitz.json', JSON.stringify({ ate })) } catch {}
}

export function blitzAtiva() {
  return ate > Date.now()
}

function listaGrupos() {
  return [(process.env.MDS_GRUPO_1 || 'GRUPO_NAO_CONFIGURADO')]
}

async function avisar(sock, texto) {
  for (const g of listaGrupos()) {
    try { await sock.sendMessage(g, { text: texto }) } catch (e) { console.log(e) }
  }
}

async function iniciar(sock) {
  ate = Date.now() + DURACAO_MIN * 60000
  fimAvisado = false
  salvarBlitz()
  await avisar(sock,
    '🚨🚔 *BLITZ POLICIAL!* 🚔🚨\n' +
    'A polícia tomou conta da cidade por *' + DURACAO_MIN + ' min*.\n' +
    'Todo !roubar está bem mais arriscado. Quem se atrever, que se prepare pra multa!')
}

export function registrarBlitz(sock) {
  setInterval(async () => {
    if (blitzAtiva()) return
    if (!fimAvisado) {
      fimAvisado = true
      await avisar(sock, '✅ A blitz acabou. A polícia foi embora, pode roubar à vontade (com moderação).')
      return
    }
    if (Math.random() < CHANCE_POR_MIN) await iniciar(sock)
  }, 60000)
}

export async function blitz(sock, msg, m, texto, jid) {
  if (jid !== (process.env.MDS_GRUPO_1 || 'GRUPO_NAO_CONFIGURADO')) return false
  const p = texto.split(/\s+/)
  if (p[0] !== '!blitz') return false

  if (p[1] === 'on' && msg.key.fromMe) {
    await iniciar(sock)
    return true
  }
  const falta = Math.ceil((ate - Date.now()) / 60000)
  await sock.sendMessage(jid, {
    text: blitzAtiva()
      ? '🚨 Blitz ativa! Acaba em *' + falta + ' min*. !roubar está arriscado.'
      : '✅ Sem blitz agora. Pode rolar uma a qualquer momento...'
  }, { quoted: msg })
  return true
}
