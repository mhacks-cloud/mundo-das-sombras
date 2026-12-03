import { readFileSync } from 'node:fs'

export function grupoPermitido(jid) {
  try {
    const lista = readFileSync('grupos.txt', 'utf8')
      .split('\n')
      .map((linha) => linha.trim())
      .filter(Boolean)
    return lista.includes(jid)
  } catch {
    return false
  }
}
