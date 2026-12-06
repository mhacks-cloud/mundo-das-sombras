import { gravarJSON } from './gravar_seguro.js'
import fs from 'fs'
import { fileURLToPath } from 'url'
import * as banco from './banco.js'

const ARQ = fileURLToPath(new URL('./semanal.json', import.meta.url))
let S = { chave: '', base: {} }
try { S = { ...S, ...JSON.parse(fs.readFileSync(ARQ, 'utf8')) } } catch {}
const gravar = () => { try { gravarJSON(ARQ, S) } catch {} }

const PREMIOS = [5000, 3000, 1500]
const MEDALHAS = ['🥇', '🥈', '🥉']
const LINHA = '------------------'

// chave = último domingo às 20h (horário de Brasília)
function chaveAtual() {
  const brt = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }))
  const u = new Date(brt)
  u.setHours(20, 0, 0, 0)
  u.setDate(u.getDate() - u.getDay())
  if (u > brt) u.setDate(u.getDate() - 7)
  return u.toLocaleDateString('sv-SE')
}

export async function verificarSemanal() {
  try {
    const todos = banco.todosJogadores?.()
    if (!todos) return []
    const chave = chaveAtual()
    if (S.chave === chave) return []
    const msgs = []
    if (S.chave) {
      const rank = todos
        .map(j => {
          const [bn, bx] = S.base[j.id] || [1, 0]
          return { j, niv: (j.nivel || 1) - bn, xp: (j.xp || 0) - bx, g: ((j.nivel || 1) - bn) * 1e6 + ((j.xp || 0) - bx) }
        })
        .filter(x => x.g > 0)
        .sort((a, b) => b.g - a.g)
        .slice(0, 3)
      if (rank.length) {
        const linhas = rank.map((x, i) => {
          x.j.ouro = (x.j.ouro || 0) + PREMIOS[i]
          const feito = x.niv > 0 ? `subiu ${x.niv} nível(is)` : `+${x.xp} XP`
          return `${MEDALHAS[i]} *${x.j.nome}* - ${feito}\n     💰 +${PREMIOS[i]} ouro`
        })
        await banco.salvar()
        msgs.push(`🏆 *RANKING DA SEMANA*\n${LINHA}\nQuem mais evoluiu:\n\n${linhas.join('\n\n')}\n${LINHA}\nUma nova semana começou. Bora subir! Use *!daily* e *!convidar*.`)
      }
    }
    S.base = {}
    for (const j of todos) S.base[j.id] = [j.nivel || 1, j.xp || 0]
    S.chave = chave
    gravar()
    return msgs
  } catch { return [] }
}
