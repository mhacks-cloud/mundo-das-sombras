import { ITENS } from './loja.js'
import './itensextra.js'

const RARIDADES = {
  raro:     { rotulo: 'Raro',     emoji: '🔷', mult: 1.5, preco: 3 },
  epico:    { rotulo: 'Épico',    emoji: '🟣', mult: 2,   preco: 6 },
  lendario: { rotulo: 'Lendário', emoji: '🟡', mult: 3,   preco: 12 },
}

if (!ITENS.raro_espada_ferro) {
  for (const [k, it] of Object.entries({ ...ITENS })) {
    if (it.tipo === 'consumivel') continue
    for (const [r, d] of Object.entries(RARIDADES)) {
      ITENS[`${r}_${k}`] = {
        ...it,
        nome: `${it.nome} [${d.rotulo}]`,
        emoji: d.emoji,
        bonus: Math.round(it.bonus * d.mult),
        preco: it.preco * d.preco,
        raridade: r,
      }
    }
  }
}

// sorteia um item raro. chanceExtra aumenta as chances (ex: chefes)
export function sortearRaridade(j, bases, chanceExtra = 0) {
  const r = Math.random() - chanceExtra
  const tier = r < 0.03 ? 'lendario' : r < 0.13 ? 'epico' : r < 0.38 ? 'raro' : null
  if (!tier) return null
  const lista = bases.filter((k) => ITENS[k] && ITENS[k].tipo !== 'consumivel')
  if (!lista.length) return null
  const base = lista[Math.floor(Math.random() * lista.length)]
  const chave = `${tier}_${base}`
  const it = ITENS[chave]
  if (!it) return null
  j.inventario ??= {}
  j.equip ??= { arma: null, armadura: null }
  if ((j.inventario[chave] || 0) > 0 || Object.values(j.equip).includes(chave)) return null
  j.inventario[chave] = 1
  return `${it.emoji} ${it.nome}`
}
