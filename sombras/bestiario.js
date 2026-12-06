// MUNDO DAS SOMBRAS - BESTIÁRIO
// Cada monstro derrotado no !cacar entra aqui. A 1ª vez que você derrota uma espécie dá bônus (veja BAL em batalha.js).
import { buscarJogador } from './banco.js'
import { NOME_JOGO } from './config.js'

const L = '━━━━━━━━━━━━━━━━━━'
const POR_PAGINA = 12
let CATALOGO = []

export function definirCatalogo(lista) {
  CATALOGO = [...lista].sort((a, b) => a.minNivel - b.minNivel)
}

// chamado a cada vitória; devolve { novo, kills }
export function registrarBestiario(j, mon) {
  try {
    j.bestiario ??= {}
    const e = (j.bestiario[mon.nome] ??= { kills: 0, emoji: mon.emoji, primeira: Date.now() })
    e.kills += 1
    e.emoji = mon.emoji
    return { novo: e.kills === 1, kills: e.kills }
  } catch (err) {
    console.log('[bestiario] erro', err.message)
    return { novo: false, kills: 0 }
  }
}

export async function cmdBestiario({ id, args }) {
  const j = buscarJogador(id)
  if (!j) return `⚠️ Você ainda não tem personagem no *${NOME_JOGO}*.\nCrie o seu com: *!criar SeuNome*`
  const b = j.bestiario || {}
  const total = CATALOGO.length
  const achados = CATALOGO.filter((m) => b[m.nome]).length
  const raros = Object.entries(b).filter(([n]) => !CATALOGO.some((m) => m.nome === n))
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA))
  let p = Number(args?.[0]) || 1
  p = Math.min(paginas, Math.max(1, p))
  const fatia = CATALOGO.slice((p - 1) * POR_PAGINA, p * POR_PAGINA)
  const linhas = fatia.map((m) => {
    const e = b[m.nome]
    return e ? `${m.emoji} ${m.nome} — ${e.kills}x` : `❔ ??? (Nv ${m.minNivel}+)`
  })
  const pct = total ? Math.round((achados / total) * 100) : 0
  let r = `📖 *BESTIÁRIO*\n${L}\n🔎 Descobertos: *${achados}/${total}* (${pct}%)\n${L}\n${linhas.join('\n')}\n${L}\nPágina ${p}/${paginas}` +
    (p < paginas ? ` — próxima: *!bestiario ${p + 1}*` : '')
  if (p === paginas && raros.length) {
    r += `\n\n👑 *Raros derrotados*\n` + raros.map(([n, e]) => `${e.emoji || '👾'} ${n} — ${e.kills}x`).join('\n')
  }
  r += `\n💡 A 1ª vitória contra cada monstro dá ouro e XP extra.`
  return r
}
