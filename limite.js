import { readFileSync, writeFileSync } from 'node:fs'
import { grupoPermitido } from './grupos.js'

const ARQUIVO = 'limite.json'
const JANELA_HORAS = 3
const MAX_JOGADAS = 40
const PAUSA_MIN = 30
const JOGOS = ['!slot', '!dado', '!cf', '!roleta', '!bj', '!raspa']

let dados = { historico: {}, pausas: {} }
try {
  dados = JSON.parse(readFileSync(ARQUIVO, 'utf8'))
  if (!dados.historico) dados.historico = {}
  if (!dados.pausas) dados.pausas = {}
} catch {
  dados = { historico: {}, pausas: {} }
}

const avisou = new Map()

function salvar() {
  try {
    writeFileSync(ARQUIVO, JSON.stringify(dados))
  } catch (erro) {
    console.log('Não consegui salvar o limite:', erro)
  }
}

function tempo(ms) {
  return Math.ceil(ms / 60000) + ' min'
}

export async function limite(sock, msg, texto, jid) {
  if (!jid.endsWith('@g.us')) return false
  const cmd = texto.split(/\s+/)[0]
  if (!JOGOS.includes(cmd)) return false
  if (!grupoPermitido(jid)) return false

  const quem = msg.key.participant || 'dono'
  const chave = jid + ':' + quem
  const agora = Date.now()

  const ate = dados.pausas[chave] || 0
  if (ate > agora) {
    if (agora - (avisou.get(chave) || 0) > 60000) {
      avisou.set(chave, agora)
      await sock.sendMessage(jid, {
        text: '😴 Você jogou demais! Pausa de descanso, volte em *' + tempo(ate - agora) + '*.'
      }, { quoted: msg })
    }
    return true
  }

  const lista = (dados.historico[chave] || []).filter(
    (t) => agora - t < JANELA_HORAS * 3600000
  )

  if (lista.length >= MAX_JOGADAS) {
    dados.pausas[chave] = agora + PAUSA_MIN * 60000
    delete dados.historico[chave]
    salvar()
    avisou.set(chave, agora)
    await sock.sendMessage(jid, {
      text: '🛑 Você fez ' + MAX_JOGADAS + ' jogadas em ' + JANELA_HORAS + 'h. Pausa de *' + PAUSA_MIN + ' min* pra respirar!'
    }, { quoted: msg })
    return true
  }

  lista.push(agora)
  dados.historico[chave] = lista
  salvar()
  return false
}
