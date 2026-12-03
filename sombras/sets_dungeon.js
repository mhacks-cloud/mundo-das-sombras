// SETS DE DUNGEON (3 peças: elmo, botas, colar). Mexa só nos números.
// Teste: DROP_TESTE=1 node index.js  (chances x50)
import { buscarJogador } from './banco.js'
import { bonusSetSquad } from './sets_squad.js'

const MULT = process.env.DROP_TESTE === '1' ? 50 : 1
const L = '---------------'
const PECAS = { elmo: ['Elmo', '🪖'], botas: ['Botas', '🥾'], colar: ['Colar', '📿'] }

const SETS = {
  lobo: {
    nome: 'Set do Lobo Sombrio', suf: 'do Lobo Sombrio', nivel: 5,
    b: { elmo: 5, botas: 35, colar: 5 }, b2: { atk: 2, def: 2 }, b3: { atk: 6, def: 6 },
    mons: { 'Slime Sombrio': 0.03, 'Lobo das Trevas': 0.04, 'Goblin Ladrão': 0.04, 'Aranha Venenosa': 0.04, 'Zumbi Podre': 0.04 },
  },
  osso: {
    nome: 'Set do Osso Antigo', suf: 'de Osso Antigo', nivel: 10,
    b: { elmo: 11, botas: 80, colar: 11 }, b2: { atk: 3, def: 3 }, b3: { atk: 10, def: 10 },
    mons: { 'Esqueleto Guerreiro': 0.025, 'Espectro': 0.025, 'Orc Saqueador': 0.025, 'Harpia das Ruínas': 0.025, 'Minotauro Cego': 0.025, 'Bruxa do Pântano': 0.025 },
  },
  obsidiana: {
    nome: 'Set da Obsidiana Negra', suf: 'de Obsidiana Negra', nivel: 15,
    b: { elmo: 18, botas: 140, colar: 18 }, b2: { atk: 5, def: 5 }, b3: { atk: 16, def: 16 },
    mons: { 'Golem de Obsidiana': 0.02, 'Cavaleiro Sem Cabeça': 0.02, 'Ogro Esmagador': 0.02, 'Demônio Menor': 0.02 },
  },
  torre: {
    nome: 'Set da Torre Maldita', suf: 'da Torre Maldita', nivel: 20,
    b: { elmo: 28, botas: 230, colar: 28 }, b2: { atk: 8, def: 8 }, b3: { atk: 26, def: 26 },
    mons: { 'Lich Menor': 0.015, 'Quimera': 0.015, 'Titã de Gelo': 0.015, '__chefe_torre': 0.04 },
  },
  abismo: {
    nome: 'Set do Abismo', suf: 'do Abismo', nivel: 25,
    b: { elmo: 40, botas: 340, colar: 40 }, b2: { atk: 12, def: 12 }, b3: { atk: 40, def: 40 },
    mons: {
      'Ogro Sanguinário [ELITE]': 0.03, 'Cavaleiro da Morte [ELITE]': 0.03, 'Besta das Cinzas [ELITE]': 0.03,
      'Ceifeiro Errante [ELITE]': 0.03, 'Sombra Faminta [ELITE]': 0.03, 'Verme Colossal [ELITE]': 0.03,
    },
  },
}

const chave = (k, slot) => 'set_' + k + '_' + slot

export function registrarSetsDungeon(ITENS, TABELA) {
  for (const [k, s] of Object.entries(SETS)) {
    for (const [slot, [nome, emoji]] of Object.entries(PECAS)) {
      const c = chave(k, slot)
      if (!ITENS[c]) {
        ITENS[c] = { nome: nome + ' ' + s.suf, emoji, tipo: slot, bonus: s.b[slot], preco: s.nivel * 150, nivel: s.nivel, exclusivo: true, set: k }
      }
    }
    for (const [mon, ch] of Object.entries(s.mons)) {
      TABELA[mon] ??= []
      for (const slot of Object.keys(PECAS)) {
        const c = chave(k, slot)
        if (!TABELA[mon].some((d) => d[0] === c)) TABELA[mon].push([c, 1, Math.min(1, ch * MULT)])
      }
    }
  }
}

export function bonusSetAtual(j) {
  const e = j.equip || {}
  let atk = 0, def = 0
  for (const [k, s] of Object.entries(SETS)) {
    const n = Object.keys(PECAS).filter((slot) => e[slot] === chave(k, slot)).length
    if (n >= 3) { atk += s.b3.atk; def += s.b3.def }
    else if (n === 2) { atk += s.b2.atk; def += s.b2.def }
  }
  const sq = bonusSetSquad(j)
  return { atk: atk + sq.atk, def: def + sq.def }
}

// aplica/retira o bônus nos atributos da ficha (chamado após !equipar e !desequipar)
export function sincronizarSets(j) {
  const novo = bonusSetAtual(j)
  const velho = j.bonusSet || { atk: 0, def: 0 }
  if (novo.atk === velho.atk && novo.def === velho.def) return false
  j.ataque = (j.ataque || 0) + novo.atk - velho.atk
  j.defesa = (j.defesa || 0) + novo.def - velho.def
  j.bonusSet = novo
  return true
}

export async function cmdSets({ id }) {
  const j = buscarJogador(id)
  if (!j) return '⚠️ Você ainda não tem personagem. Crie com: *!criar SeuNome*'
  j.inventario ??= {}
  j.equip ??= {}
  const tem = (c) => (j.inventario[c] || 0) > 0 || Object.values(j.equip).includes(c)
  const blocos = Object.entries(SETS).map(([k, s]) => {
    const pecas = Object.entries(PECAS).map(([slot, [, emoji]]) => emoji + (tem(chave(k, slot)) ? '✅' : '⬜')).join(' ')
    return '*' + s.nome + '* (Nv ' + s.nivel + ')\n' + pecas +
      '\n2 peças: +' + s.b2.atk + ' ATQ / +' + s.b2.def + ' DEF | 3 peças: +' + s.b3.atk + ' ATQ / +' + s.b3.def + ' DEF'
  })
  const b = bonusSetAtual(j)
  return '🧩 *SETS DE DUNGEON*\n' + L + '\n' + blocos.join('\n\n') + '\n' + L +
    '\nBônus ativo agora: +' + b.atk + ' ATQ / +' + b.def + ' DEF\nDropam dos monstros e têm que estar *equipados*.'
}
