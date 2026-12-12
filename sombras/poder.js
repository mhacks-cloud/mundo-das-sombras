import { aplicarPassivaAtributos } from './passivas.js'
// PODER / FC (Força de Combate) e ATRIBUTOS ESPECIAIS DE ARMA
// - FC = fórmula dos atributos + bônus de raridade dos equipamentos usados.
// - Arma Lendária, Mítica ou Divina ganha um atributo próprio que vale em TODOS os combates
//   (calculado na hora a partir da arma equipada: não grava nada no personagem, então não "vaza" ao trocar de arma).
import { ITENS } from './loja.js'

// quanto do bônus do item vira FC extra, por raridade
const MULT_FC = { raro: 0.25, epico: 0.5, lendario: 1, mitico: 1.5, divino: 2 }
// % que o atributo especial da arma soma (só armas lendária+)
const PCT_ATRIBUTO = { lendario: 6, mitico: 10, divino: 15 }
const ATRIBUTOS = [
  { nome: 'Fúria', emoji: '🔥', campo: 'atk', rotulo: 'Ataque' },
  { nome: 'Égide', emoji: '🛡️', campo: 'def', rotulo: 'Defesa' },
  { nome: 'Ligeireza', emoji: '💨', campo: 'agi', rotulo: 'Agilidade' },
]
const ROTULO_RARIDADE = { raro: 'Raro', epico: 'Épico', lendario: 'Lendário', mitico: 'Mítico', divino: 'Divino' }

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function raridadeDe(it) {
  if (!it) return null
  const r = semAcento(it.raridade)
  if (MULT_FC[r]) return r
  const m = /\[(raro|epico|lendario|mitico|divino)\]/.exec(semAcento(it.nome))
  return m ? m[1] : null
}

export function fcItem(chave) {
  const it = ITENS[chave]
  if (!it) return 0
  return Math.round((Number(it.bonus) || 0) * (MULT_FC[raridadeDe(it)] || 0))
}

export function fcEquipamentos(j) {
  let total = 0
  for (const chave of Object.values(j.equip || {})) if (typeof chave === 'string') total += fcItem(chave)
  return total
}

export function calcularPoder(j) {
  try { const f = globalThis.__poderNovo; if (f) { const v = f(j); if (Number.isFinite(v)) return v } } catch {}
  return calcularPoderAntigo(j)
}
function calcularPoderAntigo(j) {
  const base={atk:j.ataque||0,def:j.defesa||0,agi:j.agilidade||0}
  const a=j.classe==='necromante'?aplicarPassivaAtributos(j,base):base
  return Math.round(a.atk*2+a.def*1.5+a.agi+(j.hpMax||0)/5+(j.mpMax||0)/10)+fcEquipamentos(j)
}

// atributo especial de uma arma (ou null). Cada arma tem sempre o mesmo atributo.
export function atributoDaArma(chave) {
  const it = ITENS[chave]
  if (!it || it.tipo !== 'arma') return null
  const rar = raridadeDe(it)
  const pct = PCT_ATRIBUTO[rar]
  if (!pct) return null
  let h = 0
  for (const ch of chave) h = (h * 31 + ch.charCodeAt(0)) % 997
  return { ...ATRIBUTOS[h % ATRIBUTOS.length], pct, raridade: ROTULO_RARIDADE[rar] }
}

// informações da arma equipada para mostrar ao jogador
export function infoArma(j) {
  const chave = j.equip && j.equip.arma
  const a = chave ? atributoDaArma(chave) : null
  if (!a) return null
  // item = nome da arma | nome = nome do atributo especial (Fúria, Égide, Ligeireza)
  return { chave, item: ITENS[chave].nome, ...a, fc: fcItem(chave) }
}

// bônus de combate do atributo especial (usado em skills.js -> bonusSkill)
export function bonusArma(j, base) {
  const out = { atk: 0, def: 0, agi: 0 }
  const a = j.equip && j.equip.arma ? atributoDaArma(j.equip.arma) : null
  if (a) out[a.campo] = Math.round((base[a.campo] || 0) * a.pct / 100)
  return out
}

// 1234567 -> "1.234.567"
export const fmt = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

// posição do jogador no ranking de poder: { pos, total }
export function posicaoPoder(j, todos) {
  const meu = calcularPoder(j)
  const acima = todos.filter((x) => calcularPoder(x) > meu).length
  return { pos: acima + 1, total: todos.length }
}
