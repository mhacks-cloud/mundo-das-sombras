// MUNDO DAS SOMBRAS - BANCO DE DADOS (JSON local)
// Arquivo salvo em: dados/sombras.json (criado sozinho)
import { readFile, writeFile, rename, mkdir, copyFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'dados')
const arquivo = join(pasta, 'sombras.json')

let dados = { versao: 1, jogadores: {} }
let carregado = false
let fila = Promise.resolve()

async function gravarAgora() {
  const n = Object.keys(dados.jogadores || {}).length
  if (n === 0) {
    try {
      const atual = JSON.parse(await readFile(arquivo, 'utf8'))
      if (Object.keys(atual.jogadores || {}).length > 0) {
        console.log('[sombras] ⚠️ bloqueei uma gravação vazia para não apagar os personagens')
        return
      }
    } catch {}
  }
  const temporario = arquivo + '.tmp'
  await writeFile(temporario, JSON.stringify(dados, null, 2), 'utf8')
  await rename(temporario, arquivo)
  if (n > 0) await copyFile(arquivo, arquivo + '.seguro').catch(() => {})
}

export async function carregar() {
  if (carregado) return
  await mkdir(pasta, { recursive: true })
  try {
    const texto = await readFile(arquivo, 'utf8')
    const lido = JSON.parse(texto)
    if (!lido || typeof lido.jogadores !== 'object') {
      throw new Error('formato inválido')
    }
    dados = lido
  } catch (erro) {
    if (erro.code !== 'ENOENT') {
      console.log('[sombras] arquivo de dados com problema:', erro.message)
      try {
        await rename(arquivo, arquivo + '.corrompido-' + Date.now())
      } catch {}
    }
    try {
      const s = JSON.parse(await readFile(arquivo + '.seguro', 'utf8'))
      if (s && s.jogadores && Object.keys(s.jogadores).length) {
        dados = s
        console.log('[sombras] ✅ restaurei os personagens da cópia .seguro')
      }
    } catch {}
    await gravarAgora()
  }
  carregado = true
}

export function salvar() {
  fila = fila
    .then(gravarAgora)
    .catch((erro) => console.log('[sombras] erro ao salvar:', erro.message))
  return fila
}

export function buscarJogador(id) {
  return dados.jogadores[id] || null
}

export function todosJogadores() {
  return Object.values(dados.jogadores).filter((j) => !j.oculto) // MDS-DEUS
}
export const ehOculto = (id) => !!(dados.jogadores[id] && dados.jogadores[id].oculto)
export const bancoPronto = () => carregado
globalThis.__ehOculto = ehOculto

export function criarJogador(jogador) {
  if (dados.jogadores[jogador.id]) return false
  dados.jogadores[jogador.id] = jogador
  return true
}


export function removerJogador(id) {
  if (!dados.jogadores[id]) return false
  delete dados.jogadores[id]
  return true
}
