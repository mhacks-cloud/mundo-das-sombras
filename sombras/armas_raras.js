// ARMAS RARAS: bonus de 50 a 400. Mago e necromante somam INT nos itens.
const CLASSES = {
  guerreiro: ['espada', 'Espada', '⚔️', 'Guerreiro'],
  mago: ['cajado', 'Cajado', '🔮', 'Mago'],
  assassino: ['adaga', 'Adaga', '🗡️', 'Assassino'],
  arqueiro: ['arco', 'Arco', '🏹', 'Arqueiro'],
  paladino: ['martelo', 'Martelo', '🔨', 'Paladino'],
  ceifador: ['foice', 'Foice', '🪓', 'Ceifador'],
  gladiador: ['tridente', 'Tridente', '🔱', 'Gladiador'],
  estigio: ['lamina', 'Lâmina', '🌑', 'Estígio'],
  laminasgemeas: ['katana', 'Katana', '⚔️', 'Lâminas Gêmeas'],
  sanguinario: ['lamina', 'Lâmina', '🩸', 'Sanguinário'],
  necromante: ['varinha', 'Varinha', '🦴', 'Necromante'],
  bardo: ['lira', 'Lira', '🎻', 'Bardo']
}

// chance = por arma de cada classe, por vitoria
const TIERS = [
  { n: 1, suf: 'do Andarilho', tag: '[Raro]', bonus: 50, nivel: 20, preco: 6000, chance: 0.01 },
  { n: 2, suf: 'do Cavaleiro Negro', tag: '[Raro]', bonus: 78, nivel: 30, preco: 15000, chance: 0.007 },
  { n: 3, suf: 'da Tempestade Eterna', tag: '[Épico]', bonus: 120, nivel: 40, preco: 40000, chance: 0.004 },
  { n: 4, suf: 'do Rei Caído', tag: '[Épico]', bonus: 160, nivel: 45, preco: 90000, chance: 0.0025 },
  { n: 5, suf: 'do Fim dos Tempos', tag: '[Lendário]', bonus: 220, nivel: 50, preco: 250000, chance: 0.001 },
  { n: 6, suf: 'do Deus Esquecido', tag: '[Mítico]', bonus: 400, nivel: 70, preco: 1000000, chance: 0.0003 }
]

// de quais monstros cada faixa cai
export const ONDE = {
  1: ['Lich Menor', 'Quimera'],
  2: ['Titã de Gelo', 'Sombra Faminta [ELITE]'],
  3: ['Cavaleiro da Morte [ELITE]', 'Verme Colossal [ELITE]'],
  4: ['Verme Colossal [ELITE]', '__chefe_torre'],
  5: ['__chefe_torre', 'Nyx, Rainha das Sombras [LENDÁRIO]'],
  6: ['Nyx, Rainha das Sombras [LENDÁRIO]']
}

function soltar(TABELA, k, t) {
  for (const mon of ONDE[t.n]) {
    TABELA[mon] ??= []
    if (!TABELA[mon].some((d) => d[0] === k)) TABELA[mon].push([k, 1, t.chance])
  }
}

export function registrarArmasRaras(ITENS, TABELA) {
  for (const [classe, [palavra, nome, emoji, classeNome]] of Object.entries(CLASSES)) {
    const magico = classe === 'mago' || classe === 'necromante'
    for (const t of TIERS) {
      const k = palavra + '_' + classe + '_r' + t.n
      if (!ITENS[k]) {
        ITENS[k] = {
          nome: nome + ' ' + t.suf + ' ' + t.tag,
          emoji, tipo: 'arma',
          bonus: magico ? Math.round(t.bonus * 0.6) : t.bonus,
          preco: t.preco, nivel: t.nivel, exclusivo: true,
          classe, classeNome
        }
        if (magico) ITENS[k].int = Math.round(t.bonus * 0.4)
      }
      soltar(TABELA, k, t)

      if (magico) {
        const ka = 'manto_' + classe + '_r' + t.n
        if (!ITENS[ka]) {
          ITENS[ka] = {
            nome: 'Manto ' + t.suf + ' ' + t.tag,
            emoji: '🧥', tipo: 'armadura',
            bonus: Math.round(t.bonus * 0.3),
            int: Math.round(t.bonus * 0.2),
            preco: Math.round(t.preco * 0.6), nivel: t.nivel, exclusivo: true,
            classe, classeNome
          }
        }
        soltar(TABELA, ka, t)
      }
    }
  }
}
