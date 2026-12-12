// MDS SAZONAL - calendário (sem dependências; usado também pelo bônus de XP)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const ARQ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dados', 'sazonal.json')
const FUSO = 'America/Sao_Paulo'

export const TEMPORADAS = {
  natal: { nome: 'Natal das Sombras', emoji: '🎄', xp: 0.25 },
  halloween: { nome: 'Noite das Abóboras', emoji: '🎃', xp: 0.25 },
  junina: { nome: 'Arraiá Sombrio', emoji: '🔥', xp: 0.2 },
  pascoa: { nome: 'Caça aos Ovos Dourados', emoji: '🐰', xp: 0.2 },
  carnaval: { nome: 'Carnaval das Sombras', emoji: '🎭', xp: 0.25 }
}

export function hojeBRT(t = Date.now()) {
  const [y, m, d] = new Date(t).toLocaleDateString('sv-SE', { timeZone: FUSO }).split('-').map(Number)
  return { y, m, d, n: Math.floor(Date.UTC(y, m - 1, d) / 86400000) }
}
const dn = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000)
function pascoa(y) { // algoritmo gregoriano
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1
  return dn(y, mes, dia)
}
// janelas [início, fim] em número de dia
function janelas(y) {
  const p = pascoa(y)
  return {
    natal: [dn(y, 12, 1), dn(y + 1, 1, 6)],
    halloween: [dn(y, 10, 20), dn(y, 11, 2)],
    junina: [dn(y, 6, 10), dn(y, 6, 30)],
    pascoa: [p - 10, p + 1],
    carnaval: [p - 51, p - 46]
  }
}
export function lerEstado() { try { return JSON.parse(fs.readFileSync(ARQ, 'utf8')) } catch { return {} } }
export function gravarEstado(e) { try { fs.mkdirSync(path.dirname(ARQ), { recursive: true }); fs.writeFileSync(ARQ, JSON.stringify(e)) } catch {} }

// { chave, fim (nº do dia), diasRestantes, forcada } ou null
export function temporadaAtiva(t = Date.now()) {
  const f = lerEstado().forcada
  if (f && TEMPORADAS[f]) return { chave: f, forcada: true, diasRestantes: null, ...TEMPORADAS[f] }
  if (f === 'off') return null
  const h = hojeBRT(t)
  for (const y of [h.y - 1, h.y]) for (const [k, [a, b]] of Object.entries(janelas(y))) {
    if (h.n >= a && h.n <= b) return { chave: k, forcada: false, diasRestantes: b - h.n, ...TEMPORADAS[k] }
  }
  return null
}
export function proximas(t = Date.now()) {
  const h = hojeBRT(t), r = []
  for (const y of [h.y, h.y + 1]) for (const [k, [a]] of Object.entries(janelas(y))) if (a > h.n) r.push({ chave: k, em: a - h.n, ...TEMPORADAS[k] })
  return r.sort((x, y) => x.em - y.em)
}
export function bonusSazonalXp() { try { const s = temporadaAtiva(); return s ? s.xp : 0 } catch { return 0 } }
