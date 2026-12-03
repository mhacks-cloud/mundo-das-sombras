// SETS DE SQUAD (4 peças: elmo, colar, botas, anel). Caem só nas dungeons s1 a s8.
// Teste: DROP_TESTE=1 node index.js  (chances x50)
import { buscarJogador } from './banco.js'

const MULT = process.env.DROP_TESTE === '1' ? 50 : 1
const L = '---------------'
const CHANCE = 0.15 // chance de cada peça, por membro, por dungeon vencida
const PECAS = {
  elmo: ['Elmo', '🪖'],
  colar: ['Colar', '📿'],
  botas: ['Botas', '🥾'],
  anel: ['Anel', '💍'],
}
const SLOTS = Object.keys(PECAS)

// Números de equilíbrio (palpites): BASE = bônus do elmo e do colar
const BASE = [30, 38, 48, 60, 74, 90, 108, 128]
const NIVEIS = [20, 25, 30, 35, 40, 45, 50, 55]
const TEMAS = [
  ['Set do Pântano', 'do Pântano Peçonhento'],
  ['Set das Minas', 'das Minas Esquecidas'],
  ['Set do Vulcão', 'do Vulcão Ardente'],
  ['Set da Catedral', 'da Catedral Profana'],
  ['Set do Mar Sombrio', 'do Mar Sombrio'],
  ['Set da Cidadela', 'da Cidadela de Gelo'],
  ['Set Celestial', 'do Reino Celestial'],
  ['Set do Vazio', 'do Trono do Vazio'],
]

const SETS = {}
TEMAS.forEach(([nome, suf], i) => {
  const b = BASE[i]
  SETS['s' + (i + 1)] = {
    nome,
    suf,
    nivel: NIVEIS[i],
    b: { elmo: b, colar: b, botas: b * 9, anel: Math.round(b * 0.4) },
    b2: Math.round(b * 0.35),
    b3: b,
    b4: Math.round(b * 1.9),
  }
})

const chave = (k, slot) => 'setsq_' + k + '_' + slot

export function registrarSetsSquad(ITENS) {
  for (const [k, s] of Object.entries(SETS)) {
    for (const slot of SLOTS) {
      const c = chave(k, slot)
      if (!ITENS[c]) {
        ITENS[c] = {
          nome: PECAS[slot][0] + ' ' + s.suf,
          emoji: PECAS[slot][1],
          tipo: slot,
          bonus: s.b[slot],
          preco: s.nivel * 150,
          nivel: s.nivel,
          exclusivo: true,
          setSquad: k,
        }
      }
    }
  }
}

// bônus de conjunto (ataque e defesa) somado ao dos sets de dungeon
export function bonusSetSquad(j) {
  const e = (j && j.equip) || {}
  let atk = 0
  let def = 0
  for (const [k, s] of Object.entries(SETS)) {
    const n = SLOTS.filter((slot) => e[slot] === chave(k, slot)).length
    let v = 0
    if (n >= 4) v = s.b4
    else if (n === 3) v = s.b3
    else if (n === 2) v = s.b2
    atk += v
    def += v
  }
  return { atk, def }
}

// chamado no fim da dungeon de squad; devolve a lista de peças ganhas
export function sortearPecasSquad(j, k) {
  const s = SETS[k]
  if (!s) return []
  j.inventario ??= {}
  j.equip ??= {}
  const ganhos = []
  for (const slot of SLOTS) {
    const c = chave(k, slot)
    const tem = (j.inventario[c] || 0) > 0 || Object.values(j.equip).includes(c)
    if (tem) continue
    if (Math.random() < Math.min(1, CHANCE * MULT)) {
      j.inventario[c] = (j.inventario[c] || 0) + 1
      ganhos.push(`${PECAS[slot][1]} ${PECAS[slot][0]} ${s.suf}`)
    }
  }
  return ganhos
}

export async function cmdSetsSquad({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem.'
  j.inventario ??= {}
  j.equip ??= {}
  const tem = (c) => (j.inventario[c] || 0) > 0 || Object.values(j.equip).includes(c)
  const blocos = Object.entries(SETS).map(([k, s]) => {
    const pecas = SLOTS.map((slot) => PECAS[slot][1] + (tem(chave(k, slot)) ? '✅' : '⬜')).join(' ')
    return (
      `*${s.nome}* (Nv ${s.nivel}) | *!dungeonsquad ${k}*\n${pecas}\n` +
      `2: +${s.b2} | 3: +${s.b3} | 4: +${s.b4} (ATQ e DEF)`
    )
  })
  const b = bonusSetSquad(j)
  return (
    '🛡️ *SETS DE SQUAD*\n' + L + '\n' + blocos.join('\n\n') + '\n' + L +
    `\n🧩 Bônus ativo agora: +${b.atk} ATQ / +${b.def} DEF\nAs peças caem só nas dungeons de squad.`
  )
}
