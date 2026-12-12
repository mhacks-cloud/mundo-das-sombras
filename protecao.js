// MDS - PROTEÇÃO DO BOT
//  1) erros soltos (promessas sem catch, falhas de rede) não derrubam mais o bot
//  2) cada jogador tem sua fila: comandos dele rodam um de cada vez (evita bagunça nos dados)
//  3) anti-flood: passou de 6 comandos em 10s, o excesso é ignorado por uns segundos
//  4) limite de comandos rodando ao mesmo tempo (o resto espera na fila)
//  5) um comando travado/lento é registrado no log, sem travar os outros jogadores
const MAX_CMDS_JANELA = 6, JANELA_MS = 10000, PUNICAO_MS = 8000
const MAX_FILA_USUARIO = 4, MAX_SIMULTANEOS = 6, AVISO_LENTO_MS = 30000

let instalado = false
export function instalarProtecaoGlobal() {
  if (instalado) return
  instalado = true
  const ocorrencias = []
  const registrar = (tipo, e) => {
    const agora = Date.now()
    ocorrencias.push(agora)
    while (ocorrencias.length && agora - ocorrencias[0] > 60000) ocorrencias.shift()
    console.log(`[PROTEÇÃO] ${tipo} (ignorado, bot continua):`, e?.message || e)
    // se estiver entrando em loop de erros, sai para o reiniciador subir limpo
    if (ocorrencias.length > 40) { console.log('[PROTEÇÃO] erros demais em 1 minuto, reiniciando...'); process.exit(1) }
  }
  process.on('uncaughtException', (e) => registrar('erro não tratado', e))
  process.on('unhandledRejection', (e) => registrar('promessa rejeitada', e))
}

const filas = new Map()      // jogador -> { cadeia, tamanho }
const janelas = new Map()    // jogador -> [timestamps]
const bloqueados = new Map() // jogador -> até quando
let ativos = 0
const espera = []

const textoDe = (msg) => {
  const m = msg?.message?.ephemeralMessage?.message || msg?.message || {}
  return String(m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || '').trim()
}
const donoDe = (msg) => msg?.key?.participant || msg?.key?.participantAlt || msg?.key?.remoteJid || 'desconhecido'

async function vaga() {
  if (ativos < MAX_SIMULTANEOS) { ativos += 1; return }
  await new Promise((r) => espera.push(r))
  ativos += 1
}
function liberar() { ativos -= 1; espera.shift()?.() }

function floodExcedido(dono) {
  const agora = Date.now()
  if ((bloqueados.get(dono) || 0) > agora) return true
  const j = (janelas.get(dono) || []).filter((t) => agora - t < JANELA_MS)
  j.push(agora)
  janelas.set(dono, j)
  if (j.length > MAX_CMDS_JANELA) { bloqueados.set(dono, agora + PUNICAO_MS); return true }
  return false
}

export function protegerSock(sock) {
  const original = sock.ev.on.bind(sock.ev)
  sock.ev.on = (evento, fn) => {
    if (evento !== 'messages.upsert') return original(evento, fn)
    return original(evento, (upsert) => {
      for (const msg of upsert?.messages || []) agendar(fn, upsert, msg)
    })
  }
}

function agendar(fn, upsert, msg) {
  const dono = donoDe(msg)
  const ehComando = textoDe(msg).startsWith('!')
  if (ehComando && floodExcedido(dono)) return
  const f = filas.get(dono) || { cadeia: Promise.resolve(), tamanho: 0 }
  if (f.tamanho >= MAX_FILA_USUARIO) return // fila do jogador cheia: descarta o excesso
  f.tamanho += 1
  filas.set(dono, f)
  f.cadeia = f.cadeia.then(async () => {
    await vaga()
    const aviso = setTimeout(() => console.log(`[PROTEÇÃO] comando lento (>${AVISO_LENTO_MS / 1000}s) de ${dono}:`, textoDe(msg).slice(0, 40)), AVISO_LENTO_MS)
    try { await fn({ ...upsert, messages: [msg] }) } catch (e) { console.log('[PROTEÇÃO] erro ao tratar mensagem:', e?.message || e) }
    finally { clearTimeout(aviso); liberar() }
  }).finally(() => {
    f.tamanho -= 1
    if (f.tamanho <= 0) filas.delete(dono)
  })
}
