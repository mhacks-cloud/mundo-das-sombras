import { readFileSync, writeFileSync, renameSync } from 'node:fs'

const ARQUIVO = 'rpg_dados.json'
const VERSAO = 1

let db = { versao: VERSAO, jogadores: {} }
try {
  const lido = JSON.parse(readFileSync(ARQUIVO, 'utf8'))
  if (lido && lido.jogadores) db = lido
} catch {}

function migrar() {
  // v1 é a versão inicial. Mudanças futuras no formato entram aqui.
  db.versao = VERSAO
}
migrar()

let timer = null
let sujo = false

function gravar() {
  timer = null
  if (!sujo) return
  sujo = false
  try {
    writeFileSync(ARQUIVO + '.tmp', JSON.stringify(db))
    renameSync(ARQUIVO + '.tmp', ARQUIVO)
  } catch (e) {
    console.log('Erro ao salvar RPG:', e)
  }
}

export function marcar() {
  sujo = true
  if (!timer) timer = setTimeout(gravar, 1000)
}

export function gravarAgora() {
  clearTimeout(timer)
  gravar()
}

export function pegar(jid, chave) {
  return db.jogadores[jid + ':' + chave] || null
}

export function definir(jid, chave, f) {
  db.jogadores[jid + ':' + chave] = f
  marcar()
}

export function listar(jid) {
  const pre = jid + ':'
  return Object.entries(db.jogadores)
    .filter(([k]) => k.startsWith(pre))
    .map(([k, f]) => ({ chave: k.slice(pre.length), f }))
}

process.on('exit', gravarAgora)
for (const s of ['SIGINT', 'SIGTERM']) {
  process.on(s, () => { gravarAgora(); process.exit(0) })
}
