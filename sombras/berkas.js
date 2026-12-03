// BERKAS - chefe de fim de semana (sábado e domingo, horário de Brasília)
import { ITENS } from './loja.js'

export const BERKAS = { nome: 'Berkas', emoji: '🌋', hp: 15000, atk: 110, def: 45 }

// ===== AJUSTES (mexa só aqui) =====
const MIN_NIVEL = 10   // nível mínimo pra concorrer aos drops
const MIN_SHARE = 0.02 // precisa causar pelo menos 2% da vida do chefe
// chance em % por jogador elegível, quando o Berkas MORRE (só 1 prêmio por pessoa)
const CHANCES = { especial: 0.3, colar: 0.5, mitico: 1, lendario: 6, arma: 12 }
const BONUS_SET = { len: { atk: 15, def: 20 }, mit: { atk: 30, def: 40 }, esp: { atk: 50, def: 60 } }
const TIERS = {
  len: { rotulo: 'Lendário', nivel: 15, armadura: 115, elmo: 60, botas: 300, preco: 8000 },
  mit: { rotulo: 'Mítico', nivel: 18, armadura: 150, elmo: 85, botas: 450, preco: 20000 },
  esp: { rotulo: 'Especial', nivel: 20, armadura: 190, elmo: 110, botas: 600, preco: 40000 },
}
const PECAS = { elmo: ['🪖', 'Elmo'], armadura: ['🥋', 'Armadura'], botas: ['🥾', 'Botas'] }
const ARMAS = {
  guerreiro: ['⚔️', 'Espada', 'Guerreiro'],
  mago: ['🪄', 'Cajado Arcano', 'Mago'],
  assassino: ['🗡️', 'Adaga', 'Assassino'],
  arqueiro: ['🏹', 'Arco', 'Arqueiro'],
  paladino: ['🔨', 'Martelo', 'Paladino'],
  ceifador: ['🌑', 'Foice', 'Ceifador'],
  gladiador: ['🪓', 'Montante', 'Gladiador'],
  estigio: ['🔥', 'Garras', 'Estígio'],
  laminasgemeas: ['🌀', 'Lâminas Gêmeas', 'Lâminas Gêmeas'],
  sanguinario: ['🔪', 'Katana', 'Sanguinário'],
  necromante: ['💀', 'Cetro', 'Necromante'],
  bardo: ['🎻', 'Alaúde', 'Bardo'],
}

// ===== TEMPO (Brasília = UTC-3) =====
const BR = 3 * 60 * 60 * 1000
const agoraBR = () => new Date(Date.now() - BR)
export const hojeBR = () => agoraBR().toISOString().slice(0, 10)
export const ehFimDeSemanaBR = () => {
  if (process.env.BERKAS_FORCAR === '1') return true
  const d = agoraBR().getUTCDay()
  return d === 0 || d === 6
}
export const fimDoDiaBR = () => {
  const a = agoraBR()
  return Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate() + 1, 3, 0, 0)
}

// ===== ITENS =====
const NOVOS = {}
for (const [t, d] of Object.entries(TIERS)) {
  for (const [slot, [emoji, nome]] of Object.entries(PECAS)) {
    NOVOS['berkas_' + t + '_' + slot] = {
      nome: nome + ' de Berkas [' + d.rotulo + ']', emoji, tipo: slot,
      bonus: d[slot], preco: d.preco, nivel: d.nivel, raridade: 'lendario',
    }
  }
}
NOVOS.berkas_colar = { nome: 'Colar de Berkas [Mítico]', emoji: '📿', tipo: 'colar', bonus: 150, preco: 60000, nivel: 20, raridade: 'lendario' }
for (const [classe, [emoji, nome, classeNome]] of Object.entries(ARMAS)) {
  NOVOS['berkas_arma_' + classe] = {
    nome: nome + ' de Berkas [Lendário]', emoji, tipo: 'arma',
    bonus: 150, preco: 15000, nivel: 20, raridade: 'lendario', classe, classeNome,
  }
}
for (const [k, v] of Object.entries(NOVOS)) {
  if (!ITENS[k]) ITENS[k] = v
}

// ===== BÔNUS DO SET COMPLETO (3 peças do mesmo nível) =====
export function bonusSetBerkas(j) {
  const e = j.equip || {}
  for (const t of ['esp', 'mit', 'len']) {
    if (['elmo', 'armadura', 'botas'].every((s) => e[s] === 'berkas_' + t + '_' + s)) return BONUS_SET[t]
  }
  return { atk: 0, def: 0 }
}

// ===== DROP (só é chamado quando o Berkas morre) =====
const setKeys = (t) => ['elmo', 'armadura', 'botas'].map((s) => 'berkas_' + t + '_' + s)
const tem = (p, k) => (p.inventario[k] || 0) > 0 || Object.values(p.equip || {}).includes(k)

export function sortearDropBerkas(p, share) {
  if ((p.nivel || 1) < MIN_NIVEL || share < MIN_SHARE) return null
  p.inventario ??= {}
  const tabela = [
    { c: CHANCES.especial, nome: '🌌 Set Berkas Especial', itens: setKeys('esp') },
    { c: CHANCES.colar, nome: '📿 Colar de Berkas', itens: ['berkas_colar'] },
    { c: CHANCES.mitico, nome: '🔴 Set Berkas Mítico', itens: setKeys('mit') },
    { c: CHANCES.lendario, nome: '🟡 Set Berkas Lendário', itens: setKeys('len') },
    { c: CHANCES.arma, nome: '⚔️ Arma de Berkas', itens: ['berkas_arma_' + p.classe] },
  ]
  let r = Math.random() * 100
  for (const t of tabela) {
    if (r < t.c) {
      const novos = t.itens.filter((k) => ITENS[k] && !tem(p, k))
      if (!novos.length) return null
      for (const k of novos) p.inventario[k] = 1
      return novos.length === 1 ? ITENS[novos[0]].emoji + ' ' + ITENS[novos[0]].nome : t.nome + ' (' + novos.length + ' peças)'
    }
    r -= t.c
  }
  return null
}
