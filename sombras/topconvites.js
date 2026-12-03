import fs from 'fs'
import { fileURLToPath } from 'url'
import { buscarJogador } from './banco.js'
import { ITENS } from './loja.js'

ITENS.espada_recrutador = {
  nome: 'Espada do Recrutador', emoji: '🗡️', tipo: 'arma',
  bonus: 80, preco: 50000, nivel: 10, raridade: 'lendario'
}

const ARQ = fileURLToPath(new URL('./convites.json', import.meta.url))

export async function cmdTopConvites() {
  let d = { total: {} }
  try { d = { ...d, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch {}
  const lista = Object.entries(d.total || {})
    .map(([id, n]) => ({ id, n: Number(n) || 0 }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 10)
  if (!lista.length) return '📨 Ninguém convidou ninguém ainda.'
  const med = ['🥇', '🥈', '🥉']
  const linhas = lista.map((x, i) => {
    const j = buscarJogador(x.id)
    return `${med[i] || (i + 1) + 'º'} *${j ? j.nome : x.id}* - ${x.n} convite(s)`
  })
  return `📨 *TOP CONVITES*\n---------------\n${linhas.join('\n')}`
}
